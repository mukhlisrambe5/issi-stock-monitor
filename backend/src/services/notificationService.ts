import TelegramBot from 'node-telegram-bot-api';
import axios from 'axios';
import { Signal } from './signalDetectionService.js';
import { logger } from '../utils/logger.js';
import moment from 'moment-timezone';

interface NotificationResult {
  platform: string;
  success: boolean;
  error?: string;
  response?: any;
}

class NotificationService {
  private telegramBot: TelegramBot | null = null;
  private telegramChatId: string;
  private whatsappConfig: {
    phoneNumberId: string;
    recipient: string;
    accessToken: string;
  };

  constructor() {
    this.initializeTelegram();
    this.initializeWhatsApp();
  }

  private initializeTelegram(): void {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    this.telegramChatId = process.env.TELEGRAM_CHAT_ID || '';

    if (token && this.telegramChatId) {
      try {
        this.telegramBot = new TelegramBot(token, { polling: false });
        logger.info('Telegram bot initialized successfully');
      } catch (error) {
        logger.error('Error initializing Telegram bot:', error);
      }
    } else {
      logger.warn('Telegram configuration missing');
    }
  }

  private initializeWhatsApp(): void {
    this.whatsappConfig = {
      phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
      recipient: process.env.WHATSAPP_RECIPIENT || '',
      accessToken: process.env.WHATSAPP_ACCESS_TOKEN || ''
    };

    // Check for alternative gateway configuration
    const gatewayUrl = process.env.WHATSAPP_GATEWAY_URL;
    const gatewayToken = process.env.WHATSAPP_GATEWAY_TOKEN;
    
    if (gatewayUrl && gatewayToken && this.whatsappConfig.recipient) {
      logger.info('WhatsApp gateway service initialized successfully');
    } else if (!this.whatsappConfig.phoneNumberId || !this.whatsappConfig.recipient || !this.whatsappConfig.accessToken) {
      logger.warn('WhatsApp configuration missing');
    } else {
      logger.info('WhatsApp Business API initialized successfully');
    }
  }

  async sendNotification(signal: Signal): Promise<NotificationResult[]> {
    const results: NotificationResult[] = [];
    const message = this.formatMessage(signal);

    // Send Telegram notification
    if (this.telegramBot && this.telegramChatId) {
      try {
        const telegramResult = await this.sendTelegramMessage(message);
        results.push({
          platform: 'telegram',
          success: true,
          response: telegramResult
        });
        logger.info(`Telegram notification sent for ${signal.ticker}`);
      } catch (error) {
        results.push({
          platform: 'telegram',
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        logger.error(`Telegram notification failed for ${signal.ticker}:`, error);
      }
    }

    // Send WhatsApp notification
    if (this.isWhatsAppConfigured()) {
      try {
        const whatsappResult = await this.sendWhatsAppMessage(message);
        results.push({
          platform: 'whatsapp',
          success: true,
          response: whatsappResult.data
        });
        logger.info(`WhatsApp notification sent for ${signal.ticker}`);
      } catch (error) {
        results.push({
          platform: 'whatsapp',
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        logger.error(`WhatsApp notification failed for ${signal.ticker}:`, error);
      }
    }

    return results;
  }

  private formatMessage(signal: Signal): string {
    const timestamp = moment(signal.timestamp).tz('Asia/Jakarta').format('YYYY-MM-DD HH:mm [WIB]');
    const slPercent = ((signal.entryPrice - signal.stopLoss) / signal.entryPrice * 100).toFixed(1);
    const tpMinPercent = Math.abs((signal.takeProfitMin - signal.entryPrice) / signal.entryPrice * 100).toFixed(1);
    const tpMaxPercent = Math.abs((signal.takeProfitMax - signal.entryPrice) / signal.entryPrice * 100).toFixed(1);

    let message = `[ISSI][${signal.riskProfile}] ${signal.ticker} ${timestamp}\n`;
    message += `Sinyal: ${signal.pattern} | Status: ${this.getStatusFromPattern(signal.pattern)} | Rekomendasi: ${signal.recommendation}\n`;
    message += `Entry: ${signal.entryPrice.toLocaleString('id-ID')} | SL: ${signal.stopLoss.toLocaleString('id-ID')}/${slPercent}% | TP: ${tpMinPercent}%-${tpMaxPercent}%\n`;
    message += `Score: ${signal.score}\n`;
    message += `Indikator: ATR%≈${signal.atrPct} | CMF≈${signal.cmf} | OBV slope≈${signal.obvSlope}`;

    if (signal.notes) {
      message += `\nCatatan: ${signal.notes}`;
    }

    return message;
  }

  private getStatusFromPattern(pattern: string): string {
    if (pattern.includes('Akumulasi') || pattern.includes('Shakeout')) {
      return 'Akumulasi';
    } else if (pattern.includes('Distribusi') || pattern.includes('Breakdown')) {
      return 'Distribusi';
    }
    return 'Sideways';
  }

  private async sendTelegramMessage(message: string): Promise<any> {
    if (!this.telegramBot) {
      throw new Error('Telegram bot not initialized');
    }

    return await this.telegramBot.sendMessage(this.telegramChatId, message, {
      parse_mode: 'HTML',
      disable_web_page_preview: true
    });
  }

  private async sendWhatsAppMessage(message: string): Promise<any> {
    // Try WhatsApp Gateway first (easier setup)
    const gatewayUrl = process.env.WHATSAPP_GATEWAY_URL;
    const gatewayToken = process.env.WHATSAPP_GATEWAY_TOKEN;
    
    if (gatewayUrl && gatewayToken) {
      return await this.sendWhatsAppViaGateway(message, gatewayUrl, gatewayToken);
    }
    
    // Fallback to WhatsApp Business API
    return await this.sendWhatsAppViaBusinessAPI(message);
  }

  private async sendWhatsAppViaGateway(message: string, gatewayUrl: string, token: string): Promise<any> {
    const payload = {
      target: this.whatsappConfig.recipient,
      message: message
    };

    return await axios.post(gatewayUrl, payload, {
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json'
      }
    });
  }

  private async sendWhatsAppViaBusinessAPI(message: string): Promise<any> {
    const url = `https://graph.facebook.com/v15.0/${this.whatsappConfig.phoneNumberId}/messages`;
    
    const payload = {
      messaging_product: 'whatsapp',
      to: this.whatsappConfig.recipient,
      type: 'text',
      text: {
        body: message
      }
    };

    const headers = {
      'Authorization': `Bearer ${this.whatsappConfig.accessToken}`,
      'Content-Type': 'application/json'
    };

    return await axios.post(url, payload, { headers });
  }

  private isWhatsAppConfigured(): boolean {
    // Check gateway configuration first
    const gatewayUrl = process.env.WHATSAPP_GATEWAY_URL;
    const gatewayToken = process.env.WHATSAPP_GATEWAY_TOKEN;
    
    if (gatewayUrl && gatewayToken && this.whatsappConfig.recipient) {
      return true;
    }
    
    // Check Business API configuration
    return Boolean(
      this.whatsappConfig.phoneNumberId &&
      this.whatsappConfig.recipient &&
      this.whatsappConfig.accessToken
    );
  }

  async testNotifications(): Promise<NotificationResult[]> {
    const testSignal: Signal = {
      ticker: 'TEST.JK',
      signalType: 'BUY',
      pattern: 'Test Pattern',
      recommendation: 'BUY',
      entryPrice: 1000,
      stopLoss: 950,
      takeProfitMin: 1050,
      takeProfitMax: 1100,
      score: 85,
      atrPct: 2.5,
      cmf: 0.08,
      obvSlope: 1.2,
      riskProfile: 'TEST',
      notes: 'Test notification',
      timestamp: new Date()
    };

    return await this.sendNotification(testSignal);
  }
}

export const notificationService = new NotificationService();