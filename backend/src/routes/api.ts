import { Router } from 'express';
import { schedulerService } from '../services/schedulerService.js';
import { notificationService } from '../services/notificationService.js';
import { yahooFinanceService } from '../services/yahooFinanceService.js';
import { signalDetectionService } from '../services/signalDetectionService.js';
import { getActiveStockTickers } from '../config/issiTickers.js';
import { RISK_PROFILES } from '../config/riskProfiles.js';
import { db } from '../config/database.js';
import { logger } from '../utils/logger.js';

const router = Router();

// Get system status
router.get('/status', (req, res) => {
  const schedulerStatus = schedulerService.getStatus();
  res.json({
    server: 'running',
    scheduler: schedulerStatus,
    timestamp: new Date().toISOString()
  });
});

// Get all signals
router.get('/signals', (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = (page - 1) * limit;

  db.all(
    'SELECT * FROM signals ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset],
    (err, rows) => {
      if (err) {
        logger.error('Error fetching signals:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      db.get(
        'SELECT COUNT(*) as total FROM signals',
        (countErr, countRow: any) => {
          if (countErr) {
            logger.error('Error counting signals:', countErr);
            res.status(500).json({ error: 'Database error' });
            return;
          }

          // Map snake_case to camelCase for frontend
          const mappedSignals = (rows as any[]).map(row => ({
            id: row.id,
            ticker: row.ticker,
            signalType: row.signal_type,
            pattern: row.pattern,
            recommendation: row.recommendation,
            entryPrice: row.entry_price,
            stopLoss: row.stop_loss,
            takeProfitMin: row.take_profit_min,
            takeProfitMax: row.take_profit_max,
            score: row.score,
            atrPct: row.atr_pct,
            cmf: row.cmf,
            obvSlope: row.obv_slope,
            riskProfile: row.risk_profile,
            notes: row.notes,
            timestamp: row.created_at,
            createdAt: row.created_at
          }));

          res.json({
            signals: mappedSignals,
            pagination: {
              page,
              limit,
              total: countRow.total,
              totalPages: Math.ceil(countRow.total / limit)
            }
          });
        }
      );
    }
  );
});

// Get signals by ticker
router.get('/signals/:ticker', (req, res) => {
  const { ticker } = req.params;
  const limit = parseInt(req.query.limit as string) || 10;

  db.all(
    'SELECT * FROM signals WHERE ticker = ? ORDER BY created_at DESC LIMIT ?',
    [ticker, limit],
    (err, rows) => {
      if (err) {
        logger.error('Error fetching signals for ticker:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      res.json(rows);
    }
  );
});

// Get stock quotes with pagination
router.get('/quotes', async (req, res) => {
  try {
    const tickers = getActiveStockTickers();
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    
    // Calculate pagination
    const total = tickers.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTickers = tickers.slice(startIndex, endIndex);
    
    const quotes = await yahooFinanceService.getBatchQuotes(paginatedTickers);
    
    // Count successful quotes (price > 0)
    const successfulQuotes = quotes.filter(quote => quote.price > 0);
    const failedCount = quotes.length - successfulQuotes.length;
    
    res.json({
      data: quotes,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      stats: {
        totalTickers: tickers.length,
        requestedTickers: paginatedTickers.length,
        successfulFetches: successfulQuotes.length,
        failedFetches: failedCount
      }
    });
  } catch (error) {
    logger.error('Error fetching quotes:', error);
    res.status(500).json({ error: 'Error fetching stock quotes' });
  }
});

// Get stock quote by ticker
router.get('/quotes/:ticker', async (req, res) => {
  try {
    const { ticker } = req.params;
    const quote = await yahooFinanceService.getQuote(ticker);
    res.json(quote);
  } catch (error) {
    logger.error('Error fetching quote:', error);
    res.status(500).json({ error: 'Error fetching stock quote' });
  }
});

// Get historical data
router.get('/historical/:ticker', async (req, res) => {
  try {
    const { ticker } = req.params;
    const period = req.query.period as string || '1mo';
    const interval = req.query.interval as string || '1d';
    
    const data = await yahooFinanceService.getHistoricalData(ticker, period, interval);
    res.json(data);
  } catch (error) {
    logger.error('Error fetching historical data:', error);
    res.status(500).json({ error: 'Error fetching historical data' });
  }
});

// Get technical analysis for ticker
router.get('/analysis/:ticker', async (req, res) => {
  try {
    const { ticker } = req.params;
    const period = req.query.period as string || '3mo';
    
    // Get historical data for analysis
    const historicalData = await yahooFinanceService.getHistoricalData(ticker, period, '1d');
    
    if (historicalData.length < 50) {
      res.status(400).json({ error: 'Insufficient data for analysis' });
      return;
    }

    // Import technical indicators service
    const { TechnicalIndicators } = await import('../services/technicalIndicators.js');

    // Extract price arrays
    const open = historicalData.map(d => d.open);
    const high = historicalData.map(d => d.high);
    const low = historicalData.map(d => d.low);
    const close = historicalData.map(d => d.close);
    const volume = historicalData.map(d => d.volume);

    // Calculate all technical indicators
    const indicators = TechnicalIndicators.calculateAll(
      open, high, low, close, volume,
      {
        ma20Period: 20,
        ma50Period: 50,
        atrPeriod: 14,
        cmfPeriod: 20,
        obvSlopePeriod: 5,
        volumeMedianPeriod: 20,
        spikeThresholdPct: 0.5
      }
    );

    // Get current (latest) values
    const currentPrice = close[close.length - 1];
    const currentValues = {
      price: currentPrice,
      ma20: indicators.ma20[indicators.ma20.length - 1] || 0,
      ma50: indicators.ma50[indicators.ma50.length - 1] || 0,
      atr: indicators.atr[indicators.atr.length - 1] || 0,
      atrPct: indicators.atrPct[indicators.atrPct.length - 1] || 0,
      cmf: indicators.cmf[indicators.cmf.length - 1] || 0,
      obv: indicators.obv[indicators.obv.length - 1] || 0,
      obvSlope: indicators.obvSlope[indicators.obvSlope.length - 1] || 0,
      volumeMedian: indicators.volumeMedian[indicators.volumeMedian.length - 1] || 0,
      isVolumeSpike: indicators.volumeSpikes[indicators.volumeSpikes.length - 1] || false
    };

    // Calculate indicator scores
    const scores = {
      trendScore: calculateTrendScore(currentValues.price, currentValues.ma20, currentValues.ma50),
      volatilityScore: calculateVolatilityScore(currentValues.atrPct),
      volumeScore: calculateVolumeScore(currentValues.cmf, currentValues.obvSlope),
      momentumScore: calculateMomentumScore(currentValues.obvSlope, currentValues.isVolumeSpike)
    };

    // Overall technical score
    const overallScore = Math.round(
      (scores.trendScore + scores.volatilityScore + scores.volumeScore + scores.momentumScore) / 4
    );

    // Market phase analysis
    const marketPhase = determineMarketPhase(indicators, close, volume);

    res.json({
      ticker,
      analysis: {
        currentValues,
        indicators: {
          movingAverages: {
            ma20: currentValues.ma20,
            ma50: currentValues.ma50,
            trend: currentValues.price > currentValues.ma20 ? 'BULLISH' : 'BEARISH',
            signal: currentValues.ma20 > currentValues.ma50 ? 'GOLDEN_CROSS' : 'DEATH_CROSS'
          },
          volatility: {
            atr: currentValues.atr,
            atrPercent: currentValues.atrPct,
            level: currentValues.atrPct > 3 ? 'HIGH' : currentValues.atrPct > 1.5 ? 'MEDIUM' : 'LOW'
          },
          volume: {
            cmf: currentValues.cmf,
            obvSlope: currentValues.obvSlope,
            isSpike: currentValues.isVolumeSpike,
            strength: currentValues.cmf > 0.1 ? 'STRONG_BUY' : currentValues.cmf > 0 ? 'BUY' : 
                     currentValues.cmf < -0.1 ? 'STRONG_SELL' : 'SELL'
          },
          momentum: {
            obvSlope: currentValues.obvSlope,
            direction: currentValues.obvSlope > 1000000 ? 'STRONG_UP' : 
                      currentValues.obvSlope > 0 ? 'UP' : 
                      currentValues.obvSlope < -1000000 ? 'STRONG_DOWN' : 'DOWN'
          }
        },
        scores,
        overallScore,
        marketPhase,
        recommendation: getRecommendation(overallScore, marketPhase),
        lastUpdated: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Error generating technical analysis:', error);
    res.status(500).json({ error: 'Error generating technical analysis' });
  }
});

// Helper functions for scoring
function calculateTrendScore(price: number, ma20: number, ma50: number): number {
  let score = 50; // Base score
  
  // Price vs MA20
  if (price > ma20) score += 20;
  else score -= 20;
  
  // MA20 vs MA50 (Golden/Death Cross)
  if (ma20 > ma50) score += 20;
  else score -= 20;
  
  // Strength of trend
  const ma20Diff = ((price - ma20) / ma20) * 100;
  if (Math.abs(ma20Diff) > 5) score += 10;
  
  return Math.max(0, Math.min(100, score));
}

function calculateVolatilityScore(atrPct: number): number {
  // Lower volatility gets higher score for stability
  if (atrPct < 1) return 90;
  if (atrPct < 2) return 70;
  if (atrPct < 3) return 50;
  if (atrPct < 5) return 30;
  return 10;
}

function calculateVolumeScore(cmf: number, obvSlope: number): number {
  let score = 50;
  
  // CMF scoring
  if (cmf > 0.2) score += 25;
  else if (cmf > 0.1) score += 15;
  else if (cmf > 0) score += 5;
  else if (cmf > -0.1) score -= 5;
  else if (cmf > -0.2) score -= 15;
  else score -= 25;
  
  // OBV slope scoring
  if (obvSlope > 1000000) score += 25;
  else if (obvSlope > 0) score += 10;
  else if (obvSlope > -1000000) score -= 10;
  else score -= 25;
  
  return Math.max(0, Math.min(100, score));
}

function calculateMomentumScore(obvSlope: number, isVolumeSpike: boolean): number {
  let score = 50;
  
  // OBV momentum
  if (obvSlope > 2000000) score += 30;
  else if (obvSlope > 500000) score += 20;
  else if (obvSlope > 0) score += 10;
  else if (obvSlope > -500000) score -= 10;
  else if (obvSlope > -2000000) score -= 20;
  else score -= 30;
  
  // Volume spike bonus
  if (isVolumeSpike) score += 20;
  
  return Math.max(0, Math.min(100, score));
}

function determineMarketPhase(indicators: any, close: number[], volume: number[]): string {
  const currentPrice = close[close.length - 1];
  const ma20 = indicators.ma20[indicators.ma20.length - 1];
  const ma50 = indicators.ma50[indicators.ma50.length - 1];
  const cmf = indicators.cmf[indicators.cmf.length - 1];
  
  if (currentPrice > ma20 && ma20 > ma50 && cmf > 0.1) return 'AKUMULASI';
  if (currentPrice < ma20 && ma20 < ma50 && cmf < -0.1) return 'DISTRIBUSI';
  if (Math.abs(cmf) < 0.05) return 'SIDEWAYS';
  if (currentPrice < ma20 && cmf < -0.2) return 'BREAKDOWN';
  return 'REAKUMULASI';
}

function getRecommendation(score: number, phase: string): string {
  if (score >= 80 && (phase === 'AKUMULASI' || phase === 'REAKUMULASI')) return 'STRONG BUY';
  if (score >= 70) return 'BUY';
  if (score >= 60) return 'WEAK BUY';
  if (score >= 40) return 'HOLD';
  if (score >= 30) return 'WEAK SELL';
  if (score >= 20) return 'SELL';
  return 'STRONG SELL';
}

// Run manual scan
router.post('/scan', async (req, res) => {
  try {
    schedulerService.runManualScan(); // Don't await, run in background
    res.json({ message: 'Manual scan started' });
  } catch (error) {
    logger.error('Error starting manual scan:', error);
    res.status(500).json({ error: 'Error starting scan' });
  }
});

// Test notifications
router.post('/test-notifications', async (req, res) => {
  try {
    const results = await notificationService.testNotifications();
    res.json({ results });
  } catch (error) {
    logger.error('Error testing notifications:', error);
    res.status(500).json({ error: 'Error testing notifications' });
  }
});

// Get risk profiles
router.get('/risk-profiles', (req, res) => {
  res.json(RISK_PROFILES);
});

// Get active risk profile
router.get('/risk-profiles/active', (req, res) => {
  db.get(
    'SELECT name, parameters FROM risk_profiles WHERE is_active = 1',
    (err, row: any) => {
      if (err) {
        logger.error('Error fetching active risk profile:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      if (row) {
        res.json({
          name: row.name,
          params: JSON.parse(row.parameters)
        });
      } else {
        // Return default profile
        const defaultProfile = process.env.DEFAULT_RISK_PROFILE || 'KETAT';
        res.json({
          name: defaultProfile,
          params: RISK_PROFILES[defaultProfile]
        });
      }
    }
  );
});

// Set active risk profile
router.post('/risk-profiles/:name/activate', (req, res) => {
  const { name } = req.params;
  
  if (!RISK_PROFILES[name]) {
    res.status(400).json({ error: 'Invalid risk profile' });
    return;
  }

  // First, deactivate all profiles
  db.run('UPDATE risk_profiles SET is_active = 0', (err) => {
    if (err) {
      logger.error('Error deactivating risk profiles:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }

    // Insert or update the selected profile as active
    db.run(
      `INSERT OR REPLACE INTO risk_profiles (name, parameters, is_active, updated_at) 
       VALUES (?, ?, 1, ?)`,
      [name, JSON.stringify(RISK_PROFILES[name]), new Date().toISOString()],
      (insertErr) => {
        if (insertErr) {
          logger.error('Error activating risk profile:', insertErr);
          res.status(500).json({ error: 'Database error' });
          return;
        }

        logger.info(`Risk profile changed to: ${name}`);
        res.json({ 
          message: `Risk profile set to ${name}`,
          profile: {
            name,
            params: RISK_PROFILES[name]
          }
        });
      }
    );
  });
});

// Get ISSI tickers
router.get('/tickers', (req, res) => {
  const tickers = getActiveStockTickers();
  res.json(tickers);
});

// Get notification logs
router.get('/notifications/logs', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 50;
  
  db.all(
    'SELECT * FROM notification_logs ORDER BY created_at DESC LIMIT ?',
    [limit],
    (err, rows) => {
      if (err) {
        logger.error('Error fetching notification logs:', err);
        res.status(500).json({ error: 'Database error' });
        return;
      }

      res.json(rows);
    }
  );
});

// Stock screener endpoint
router.get('/screener', async (req, res) => {
  try {
    const scoreType = req.query.scoreType as string || 'high';
    const minScore = parseInt(req.query.minScore as string) || (scoreType === 'high' ? 70 : 0);
    const maxScore = parseInt(req.query.maxScore as string) || (scoreType === 'high' ? 100 : 40);
    
    // Get some sample tickers  
    const tickers = getActiveStockTickers(); // Use all tickers instead of slice(0, 50)
    
    // Try to get quotes from Yahoo Finance - limit to first 100 for performance
    const quotes = await yahooFinanceService.getBatchQuotes(tickers.slice(0, 100));
    
    // Filter based on mock technical analysis scores
    const mockScreenedStocks = quotes
      .map((quote, index) => {
        // Generate mock technical analysis
        const mockScore = Math.floor(Math.random() * 100);
        const shouldInclude = scoreType === 'high' 
          ? mockScore >= minScore 
          : mockScore <= maxScore;
          
        if (!shouldInclude) return null;
        
        return {
          id: index + 1,
          symbol: quote.symbol,
          price: quote.price || 0,
          change: quote.change || 0,
          changePercent: quote.changePercent || 0,
          volume: quote.volume || 0,
          marketCap: quote.marketCap || 0,
          technicalAnalysis: {
            trendScore: Math.floor(Math.random() * 100),
            volatilityScore: Math.floor(Math.random() * 100),
            volumeScore: Math.floor(Math.random() * 100),
            momentumScore: Math.floor(Math.random() * 100),
            overallScore: mockScore,
            signal: mockScore > 60 ? 'BUY' : mockScore < 40 ? 'SELL' : 'HOLD',
            indicators: {
              ma20: (quote.price || 0) * 0.95,
              ma50: (quote.price || 0) * 0.90,
              rsi: Math.floor(Math.random() * 100),
              macd: Math.random() * 2 - 1,
              cmf: Math.random() * 0.3 - 0.15,
              atr: (quote.price || 0) * 0.05,
              obvSlope: Math.random() * 1000000,
              volumeSpike: Math.random() > 0.7
            }
          },
          updatedAt: new Date().toISOString()
        };
      })
      .filter(stock => stock !== null);

    res.json(mockScreenedStocks);
    
  } catch (error) {
    logger.error('Error in screener endpoint:', error);
    res.status(500).json({ error: 'Failed to fetch screener data' });
  }
});

// Add sample signals for testing
router.post('/add-sample-signals', async (req, res) => {
  try {
    const sampleSignals = [
      {
        ticker: 'BBCA.JK',
        signal_type: 'BUY',
        pattern: 'Akumulasi + Sideways',
        recommendation: 'BUY',
        entry_price: 10200,
        stop_loss: 9690,
        take_profit_min: 10710,
        take_profit_max: 11220,
        score: 85,
        atr_pct: 2.3,
        cmf: 0.15,
        obv_slope: 12.5,
        risk_profile: 'KETAT',
        is_sent: 1,
        created_at: new Date().toISOString()
      },
      {
        ticker: 'BMRI.JK',
        signal_type: 'BUY',
        pattern: 'Shakeout',
        recommendation: 'BUY',
        entry_price: 5275,
        stop_loss: 5012,
        take_profit_min: 5538,
        take_profit_max: 5801,
        score: 78,
        atr_pct: 3.1,
        cmf: 0.08,
        obv_slope: 8.2,
        risk_profile: 'STANDAR',
        is_sent: 1,
        created_at: new Date(Date.now() - 3600000).toISOString()
      },
      {
        ticker: 'ASII.JK',
        signal_type: 'SELL',
        pattern: 'Distribusi Panjang + Stagnan',
        recommendation: 'SELL',
        entry_price: 4580,
        stop_loss: 4807,
        take_profit_min: 4353,
        take_profit_max: 4126,
        score: 32,
        atr_pct: 4.2,
        cmf: -0.12,
        obv_slope: -15.8,
        risk_profile: 'AGRESIF',
        is_sent: 1,
        created_at: new Date(Date.now() - 7200000).toISOString()
      },
      {
        ticker: 'TLKM.JK',
        signal_type: 'BUY',
        pattern: 'Akumulasi + Sideways',
        recommendation: 'BUY',
        entry_price: 3540,
        stop_loss: 3363,
        take_profit_min: 3717,
        take_profit_max: 3894,
        score: 82,
        atr_pct: 2.8,
        cmf: 0.22,
        obv_slope: 18.7,
        risk_profile: 'KETAT',
        is_sent: 1,
        created_at: new Date(Date.now() - 1800000).toISOString()
      },
      {
        ticker: 'UNVR.JK',
        signal_type: 'SELL',
        pattern: 'Breakdown + Tekanan Jual',
        recommendation: 'SELL',
        entry_price: 2630,
        stop_loss: 2762,
        take_profit_min: 2498,
        take_profit_max: 2366,
        score: 28,
        atr_pct: 3.5,
        cmf: -0.18,
        obv_slope: -22.3,
        risk_profile: 'STANDAR',
        is_sent: 1,
        created_at: new Date(Date.now() - 5400000).toISOString()
      }
    ];

    // Clear existing signals first
    await new Promise<void>((resolve, reject) => {
      db.run('DELETE FROM signals', (err) => {
        if (err) {
          logger.error('Error clearing signals:', err);
          reject(err);
        } else {
          logger.info('Cleared existing signals');
          resolve();
        }
      });
    });

    // Insert sample signals
    const insertPromises = sampleSignals.map(signal => {
      return new Promise<number>((resolve, reject) => {
        const query = `
          INSERT INTO signals (
            ticker, signal_type, pattern, recommendation, entry_price,
            stop_loss, take_profit_min, take_profit_max, score,
            atr_pct, cmf, obv_slope, risk_profile, is_sent, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        db.run(query, [
          signal.ticker,
          signal.signal_type,
          signal.pattern,
          signal.recommendation,
          signal.entry_price,
          signal.stop_loss,
          signal.take_profit_min,
          signal.take_profit_max,
          signal.score,
          signal.atr_pct,
          signal.cmf,
          signal.obv_slope,
          signal.risk_profile,
          signal.is_sent,
          signal.created_at
        ], function(err) {
          if (err) {
            logger.error('Error inserting signal:', err);
            reject(err);
          } else {
            logger.info(`Added signal for ${signal.ticker} (${signal.signal_type}) with ID: ${this.lastID}`);
            resolve(this.lastID);
          }
        });
      });
    });

    await Promise.all(insertPromises);

    res.json({ 
      message: 'Sample signals added successfully',
      count: sampleSignals.length
    });
    
  } catch (error) {
    logger.error('Error adding sample signals:', error);
    res.status(500).json({ error: 'Failed to add sample signals' });
  }
});

// Real-time signal scanning endpoint
router.post('/scan-realtime-signals', async (req, res) => {
  try {
    const { tickers: requestedTickers, limit, replaceExisting = true, onlyBestSignal = true } = req.body;
    
    // Use provided tickers or get a subset of all tickers
    const allTickers = getActiveStockTickers();
    const tickersToScan = requestedTickers && requestedTickers.length > 0 
      ? requestedTickers 
      : allTickers.slice(0, limit || 20); // Default to first 20 tickers

    logger.info(`Starting real-time signal scan for ${tickersToScan.length} tickers`);

    const realTimeSignals: any[] = [];
    const errors: string[] = [];

    // Process tickers in parallel with limit
    const batchSize = 5; // Process 5 tickers at a time to avoid overwhelming API
    for (let i = 0; i < tickersToScan.length; i += batchSize) {
      const batch = tickersToScan.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (ticker) => {
        try {
          // Get historical data for technical analysis
          const historicalData = await yahooFinanceService.getHistoricalData(ticker, '6mo', '1d');
          
          if (historicalData.length < 50) {
            errors.push(`Insufficient data for ${ticker}: ${historicalData.length} periods`);
            return null;
          }

          // Detect signals using the signal detection service
          const signals = await signalDetectionService.detectSignals(ticker, historicalData, onlyBestSignal);
          
          return signals.length > 0 ? signals : null;
        } catch (error) {
          logger.error(`Error processing ${ticker}:`, error);
          errors.push(`Failed to process ${ticker}: ${error}`);
          return null;
        }
      });

      const batchResults = await Promise.allSettled(batchPromises);
      
      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          realTimeSignals.push(...result.value);
        }
      });

      // Add small delay between batches to respect rate limits
      if (i + batchSize < tickersToScan.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    // Save real-time signals to database
    if (realTimeSignals.length > 0) {
      // Get unique tickers from new signals
      const scannedTickers = [...new Set(realTimeSignals.map(signal => signal.ticker))];
      
      // Remove existing signals for these tickers to avoid duplicates
      if (scannedTickers.length > 0 && replaceExisting) {
        const placeholders = scannedTickers.map(() => '?').join(',');
        await new Promise<void>((resolve, reject) => {
          db.run(
            `DELETE FROM signals WHERE ticker IN (${placeholders})`,
            scannedTickers,
            (err) => {
              if (err) {
                logger.error('Error removing existing signals for scanned tickers:', err);
                reject(err);
              } else {
                logger.info(`Removed existing signals for ${scannedTickers.length} tickers to prevent duplicates`);
                resolve();
              }
            }
          );
        });
      }

      const insertPromises = realTimeSignals.map(signal => {
        return new Promise<number>((resolve, reject) => {
          const query = `
            INSERT INTO signals (
              ticker, signal_type, pattern, recommendation, entry_price,
              stop_loss, take_profit_min, take_profit_max, score,
              atr_pct, cmf, obv_slope, risk_profile, is_sent, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
            0, // is_sent = false for real-time signals
            signal.timestamp.toISOString()
          ], function(err) {
            if (err) {
              logger.error('Error inserting real-time signal:', err);
              reject(err);
            } else {
              logger.info(`Added real-time signal for ${signal.ticker} (${signal.signalType}) with ID: ${this.lastID}`);
              
              // Send WhatsApp notification for new signal
              notificationService.sendNotification(signal)
                .then(results => {
                  const successCount = results.filter(r => r.success).length;
                  if (successCount > 0) {
                    logger.info(`Notification sent successfully for ${signal.ticker} via ${successCount} platform(s)`);
                  }
                })
                .catch(notificationError => {
                  logger.error(`Notification failed for ${signal.ticker}:`, notificationError);
                });
              
              resolve(this.lastID);
            }
          });
        });
      });

      await Promise.all(insertPromises);
    }

    res.json({
      message: 'Real-time signal scan completed',
      scannedTickers: tickersToScan.length,
      signalsFound: realTimeSignals.length,
      errors: errors.length,
      errorDetails: errors.slice(0, 5), // Only show first 5 errors
      signals: realTimeSignals.map(signal => ({
        ticker: signal.ticker,
        signalType: signal.signalType,
        pattern: signal.pattern,
        score: signal.score,
        entryPrice: signal.entryPrice
      }))
    });

  } catch (error) {
    logger.error('Error in real-time signal scanning:', error);
    res.status(500).json({ error: 'Failed to scan real-time signals' });
  }
});

// Clear all signals endpoint
router.delete('/signals', async (req, res) => {
  try {
    await new Promise<void>((resolve, reject) => {
      db.run('DELETE FROM signals', (err) => {
        if (err) {
          logger.error('Error clearing all signals:', err);
          reject(err);
        } else {
          logger.info('All signals cleared successfully');
          resolve();
        }
      });
    });

    res.json({ 
      message: 'All signals cleared successfully' 
    });
    
  } catch (error) {
    logger.error('Error clearing signals:', error);
    res.status(500).json({ error: 'Failed to clear signals' });
  }
});

// Remove duplicate signals endpoint
router.post('/signals/remove-duplicates', async (req, res) => {
  try {
    // Remove duplicates by keeping only the latest signal per ticker
    await new Promise<void>((resolve, reject) => {
      const query = `
        DELETE FROM signals 
        WHERE id NOT IN (
          SELECT id FROM (
            SELECT id, ticker, MAX(created_at) as latest_time
            FROM signals 
            GROUP BY ticker
          ) as unique_signals
        )
      `;
      
      db.run(query, (err) => {
        if (err) {
          logger.error('Error removing duplicate signals:', err);
          reject(err);
        } else {
          logger.info('Duplicate signals removed successfully');
          resolve();
        }
      });
    });

    // Get count of remaining signals
    const count = await new Promise<number>((resolve, reject) => {
      db.get('SELECT COUNT(*) as count FROM signals', (err, row: any) => {
        if (err) reject(err);
        else resolve(row.count);
      });
    });

    res.json({ 
      message: 'Duplicate signals removed successfully',
      remainingSignals: count
    });
    
  } catch (error) {
    logger.error('Error removing duplicates:', error);
    res.status(500).json({ error: 'Failed to remove duplicates' });
  }
});

// Test notification endpoint
router.post('/test-notifications', async (req, res) => {
  try {
    logger.info('Testing notifications...');
    const results = await notificationService.testNotifications();
    
    const response = {
      message: 'Notification test completed',
      results: results,
      telegram: results.find(r => r.platform === 'telegram'),
      whatsapp: results.find(r => r.platform === 'whatsapp')
    };
    
    res.json(response);
  } catch (error) {
    logger.error('Error testing notifications:', error);
    res.status(500).json({ error: 'Failed to test notifications' });
  }
});

export default router;