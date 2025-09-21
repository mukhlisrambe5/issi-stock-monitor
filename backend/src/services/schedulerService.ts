import cron from 'node-cron';
import moment from 'moment-timezone';
import { yahooFinanceService } from './yahooFinanceService.js';
import { signalDetectionService } from './signalDetectionService.js';
import { notificationService } from './notificationService.js';
import { getActiveStockTickers } from '../config/issiTickers.js';
import { db } from '../config/database.js';
import { logger } from '../utils/logger.js';

class SchedulerService {
  private isRunning: boolean = false;
  private schedulerEnabled: boolean;

  constructor() {
    this.schedulerEnabled = process.env.ENABLE_SCHEDULER === 'true';
  }

  start(): void {
    if (!this.schedulerEnabled) {
      logger.info('Scheduler is disabled');
      return;
    }

    const intervalMinutes = parseInt(process.env.SCHEDULER_INTERVAL_MINUTES || '15');
    const cronExpression = `*/${intervalMinutes} * * * *`; // Every N minutes

    logger.info(`Starting scheduler with ${intervalMinutes}-minute intervals`);

    cron.schedule(cronExpression, async () => {
      if (this.isRunning) {
        logger.warn('Previous scan still running, skipping this interval');
        return;
      }

      if (this.isTradingHours()) {
        await this.runStockScan();
      } else {
        logger.info('Outside trading hours, skipping scan');
      }
    }, {
      scheduled: true,
      timezone: 'Asia/Jakarta'
    });

    logger.info('Scheduler started successfully');
  }

  private isTradingHours(): boolean {
    const now = moment().tz('Asia/Jakarta');
    const currentTime = now.format('HH:mm');
    const dayOfWeek = now.day(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

    // Check if it's a weekday (Monday to Friday)
    if (dayOfWeek < 1 || dayOfWeek > 5) {
      return false;
    }

    const morningStart = process.env.TRADING_HOURS_START_MORNING || '09:00';
    const morningEnd = process.env.TRADING_HOURS_END_MORNING || '12:00';
    const afternoonStart = process.env.TRADING_HOURS_START_AFTERNOON || '13:30';
    const afternoonEnd = process.env.TRADING_HOURS_END_AFTERNOON || '15:00';

    // Check if current time is within trading hours
    const isMorningSession = currentTime >= morningStart && currentTime <= morningEnd;
    const isAfternoonSession = currentTime >= afternoonStart && currentTime <= afternoonEnd;

    return isMorningSession || isAfternoonSession;
  }

  async runStockScan(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Stock scan already running');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();
    
    try {
      logger.info('Starting stock scan...');
      
      const tickers = getActiveStockTickers();
      logger.info(`Scanning ${tickers.length} ISSI stocks`);

      // Get historical data for all tickers
      const historicalDataMap = await yahooFinanceService.getBatchHistoricalData(tickers, '3mo', '1d');
      
      let totalSignals = 0;
      let notificationsSent = 0;

      for (const ticker of tickers) {
        try {
          const priceData = historicalDataMap.get(ticker) || [];
          
          if (priceData.length === 0) {
            logger.warn(`No data available for ${ticker}`);
            continue;
          }

          // Detect signals
          const signals = await signalDetectionService.detectSignals(ticker, priceData);
          
          for (const signal of signals) {
            // Check if we should send notification (anti-spam logic)
            const shouldSend = await this.shouldSendNotification(ticker, signal.signalType, signal.pattern);
            
            if (shouldSend) {
              // Save signal to database
              await this.saveSignal(signal);
              
              // Send notifications
              const notificationResults = await notificationService.sendNotification(signal);
              
              // Log notification results
              await this.logNotificationResults(signal.ticker, notificationResults);
              
              notificationsSent++;
              totalSignals++;
              
              // Update signal state for anti-spam
              await this.updateSignalState(ticker, signal.signalType, signal.pattern);
            } else {
              logger.info(`Skipping notification for ${ticker} (anti-spam)`);
            }
          }
        } catch (error) {
          logger.error(`Error processing ${ticker}:`, error);
        }
      }

      const duration = Date.now() - startTime;
      logger.info(`Stock scan completed in ${duration}ms. Signals: ${totalSignals}, Notifications: ${notificationsSent}`);
      
    } catch (error) {
      logger.error('Error during stock scan:', error);
    } finally {
      this.isRunning = false;
    }
  }

  private async shouldSendNotification(ticker: string, signalType: string, pattern: string): Promise<boolean> {
    return new Promise((resolve) => {
      db.get(
        'SELECT * FROM signal_states WHERE ticker = ?',
        [ticker],
        (err, row: any) => {
          if (err) {
            logger.error('Error checking signal state:', err);
            resolve(true); // Default to sending if error
            return;
          }

          if (!row) {
            resolve(true); // No previous state, send notification
            return;
          }

          const now = new Date();
          const cooldownUntil = row.cooldown_until ? new Date(row.cooldown_until) : null;
          
          // Check cooldown period
          if (cooldownUntil && now < cooldownUntil) {
            resolve(false);
            return;
          }

          // Check if signal has changed
          const lastSignal = `${signalType}:${pattern}`;
          if (row.last_signal !== lastSignal) {
            resolve(true);
            return;
          }

          resolve(false); // Same signal, don't send
        }
      );
    });
  }

  private async saveSignal(signal: any): Promise<void> {
    return new Promise((resolve, reject) => {
      const query = `
        INSERT INTO signals (
          ticker, signal_type, pattern, recommendation, entry_price,
          stop_loss, take_profit_min, take_profit_max, score,
          atr_pct, cmf, obv_slope, risk_profile, is_sent, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `;

      db.run(query, [
        signal.ticker,
        signal.signalType,
        signal.pattern,
        signal.recommendation,
        signal.entryPrice,
        signal.stopLoss,
        signal.takeProfitMin,
        signal.takeProfitMax,
        signal.score,
        signal.atrPct,
        signal.cmf,
        signal.obvSlope,
        signal.riskProfile,
        signal.timestamp.toISOString()
      ], function(err) {
        if (err) {
          logger.error('Error saving signal:', err);
          reject(err);
        } else {
          logger.info(`Signal saved for ${signal.ticker} with ID: ${this.lastID}`);
          resolve();
        }
      });
    });
  }

  private async updateSignalState(ticker: string, signalType: string, pattern: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const now = new Date();
      const cooldownMinutes = 30; // Default cooldown
      const cooldownUntil = new Date(now.getTime() + cooldownMinutes * 60 * 1000);
      const lastSignal = `${signalType}:${pattern}`;

      const query = `
        INSERT OR REPLACE INTO signal_states (
          ticker, last_signal, last_signal_time, cooldown_until, updated_at
        ) VALUES (?, ?, ?, ?, ?)
      `;

      db.run(query, [
        ticker,
        lastSignal,
        now.toISOString(),
        cooldownUntil.toISOString(),
        now.toISOString()
      ], (err) => {
        if (err) {
          logger.error('Error updating signal state:', err);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  private async logNotificationResults(ticker: string, results: any[]): Promise<void> {
    for (const result of results) {
      db.run(
        `INSERT INTO notification_logs (signal_id, platform, status, response_data, error_message, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          0, // We'll need to get the actual signal ID if needed
          result.platform,
          result.success ? 'success' : 'error',
          result.response ? JSON.stringify(result.response) : null,
          result.error || null,
          new Date().toISOString()
        ],
        (err) => {
          if (err) {
            logger.error('Error logging notification result:', err);
          }
        }
      );
    }
  }

  async runManualScan(): Promise<void> {
    logger.info('Running manual stock scan...');
    await this.runStockScan();
  }

  getStatus(): { isRunning: boolean; enabled: boolean; nextRun?: string } {
    return {
      isRunning: this.isRunning,
      enabled: this.schedulerEnabled,
      nextRun: this.isTradingHours() ? 'Within trading hours' : 'Outside trading hours'
    };
  }
}

export const schedulerService = new SchedulerService();