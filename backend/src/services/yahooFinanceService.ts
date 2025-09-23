import yahooFinance from 'yahoo-finance2';
import { logger } from '../utils/logger.js';

export interface PriceData {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  adjClose?: number;
}

export interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
}

class YahooFinanceService {
  private rateLimitDelay: number;
  private maxConcurrentRequests: number;
  private requestQueue: Array<() => Promise<any>> = [];
  private activeRequests: number = 0;

  constructor() {
    this.rateLimitDelay = parseInt(process.env.YAHOO_RATE_LIMIT_DELAY || '100');
    this.maxConcurrentRequests = parseInt(process.env.YAHOO_CONCURRENT_REQUESTS || '10');
  }

  private async processQueue(): Promise<void> {
    if (this.requestQueue.length === 0 || this.activeRequests >= this.maxConcurrentRequests) {
      return;
    }

    const request = this.requestQueue.shift();
    if (request) {
      this.activeRequests++;
      try {
        await request();
      } finally {
        this.activeRequests--;
        // Add delay between requests to respect rate limits
        setTimeout(() => this.processQueue(), this.rateLimitDelay);
      }
    }
  }

  private async queueRequest<T>(request: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          const result = await request();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this.processQueue();
    });
  }

  async getHistoricalData(symbol: string, period: string = '1mo', interval: string = '1d'): Promise<PriceData[]> {
    return this.queueRequest(async () => {
      try {
        logger.info(`Fetching historical data for ${symbol}`);
        
        const result = await yahooFinance.historical(symbol, {
          period1: this.getPeriodDate(period),
          interval: interval as any
        });

        if (!result || !Array.isArray(result)) {
          logger.warn(`No historical data found for ${symbol}`);
          return [];
        }

        return result.map((item: any) => ({
          date: item.date,
          open: item.open,
          high: item.high,
          low: item.low,
          close: item.close,
          volume: item.volume,
          adjClose: item.adjClose
        }));
      } catch (error) {
        logger.error(`Error fetching historical data for ${symbol}:`, error);
        throw error;
      }
    });
  }

  async getQuote(symbol: string): Promise<StockQuote> {
    return this.queueRequest(async () => {
      try {
        logger.info(`Fetching quote for ${symbol}`);
        
        const quote = await yahooFinance.quote(symbol);
        
        if (!quote || !quote.symbol) {
          logger.warn(`No quote data found for ${symbol}`);
          throw new Error(`No quote data found for ${symbol}`);
        }
        
        return {
          symbol: quote.symbol,
          price: quote.regularMarketPrice || 0,
          change: quote.regularMarketChange || 0,
          changePercent: quote.regularMarketChangePercent || 0,
          volume: quote.regularMarketVolume || 0,
          marketCap: quote.marketCap
        };
      } catch (error) {
        logger.error(`Error fetching quote for ${symbol}:`, error);
        // Return default values if data can't be fetched
        return {
          symbol: symbol,
          price: 0,
          change: 0,
          changePercent: 0,
          volume: 0
        };
      }
    });
  }

  async getBatchQuotes(symbols: string[]): Promise<StockQuote[]> {
    const promises = symbols.map(symbol => this.getQuote(symbol));
    const results = await Promise.allSettled(promises);
    
    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        logger.error(`Failed to fetch quote for ${symbols[index]}:`, result.reason);
        // Return placeholder data with "-" values for failed requests
        return {
          symbol: symbols[index],
          price: 0,
          change: 0,
          changePercent: 0,
          volume: 0
        };
      }
    });
  }

  async getBatchHistoricalData(symbols: string[], period: string = '1mo', interval: string = '1d'): Promise<Map<string, PriceData[]>> {
    const results = new Map<string, PriceData[]>();
    
    const promises = symbols.map(async (symbol) => {
      try {
        const data = await this.getHistoricalData(symbol, period, interval);
        results.set(symbol, data);
      } catch (error) {
        logger.error(`Failed to fetch historical data for ${symbol}:`, error);
        results.set(symbol, []); // Empty array for failed requests
      }
    });

    await Promise.allSettled(promises);
    return results;
  }

  private getPeriodDate(period: string): Date {
    const now = new Date();
    switch (period) {
      case '1d':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
      case '5d':
        return new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);
      case '1mo':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      case '3mo':
        return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      case '6mo':
        return new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
      case '1y':
        return new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      case '2y':
        return new Date(now.getTime() - 2 * 365 * 24 * 60 * 60 * 1000);
      default:
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
  }
}

export const yahooFinanceService = new YahooFinanceService();