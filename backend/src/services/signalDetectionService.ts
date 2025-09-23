import { TechnicalIndicators, TechnicalIndicatorResult } from './technicalIndicators.js';
import { PriceData } from './yahooFinanceService.js';
import { RiskProfileParams, getActiveRiskProfile, RISK_PROFILES } from '../config/riskProfiles.js';
import { logger } from '../utils/logger.js';

export interface Signal {
  ticker: string;
  signalType: 'BUY' | 'SELL';
  pattern: string;
  recommendation: 'BUY' | 'SELL';
  entryPrice: number;
  stopLoss: number;
  takeProfitMin: number;
  takeProfitMax: number;
  score: number;
  atrPct: number;
  cmf: number;
  obvSlope: number;
  riskProfile: string;
  notes?: string;
  timestamp: Date;
}

export interface MarketStatus {
  phase: 'AKUMULASI' | 'DISTRIBUSI' | 'SIDEWAYS' | 'BREAKDOWN' | 'REAKUMULASI';
  strength: number; // 0-100
}

class SignalDetectionService {
  private riskProfile: RiskProfileParams;
  private riskProfileName: string;

  constructor() {
    this.riskProfile = {} as RiskProfileParams;
    this.riskProfileName = '';
  }

  async initialize(): Promise<void> {
    try {
      const activeProfile = await getActiveRiskProfile();
      this.riskProfile = activeProfile.params;
      this.riskProfileName = activeProfile.name;
      logger.info(`Signal detection initialized with risk profile: ${this.riskProfileName}`);
    } catch (error) {
      logger.error('Error initializing signal detection service:', error);
      throw error;
    }
  }

  async detectSignals(ticker: string, priceData: PriceData[], onlyBestSignal: boolean = true): Promise<Signal[]> {
    if (priceData.length < 50) { // Need sufficient data for analysis
      logger.warn(`Insufficient data for ${ticker}: ${priceData.length} periods`);
      return [];
    }

    await this.initialize(); // Refresh risk profile

    const signals: Signal[] = [];
    
    try {
      // Extract price and volume arrays
      const open = priceData.map(d => d.open);
      const high = priceData.map(d => d.high);
      const low = priceData.map(d => d.low);
      const close = priceData.map(d => d.close);
      const volume = priceData.map(d => d.volume);

      // Calculate technical indicators
      const indicators = TechnicalIndicators.calculateAll(
        open, high, low, close, volume,
        {
          ma20Period: 20,
          ma50Period: 50,
          atrPeriod: 14,
          cmfPeriod: 20,
          obvSlopePeriod: 5,
          volumeMedianPeriod: 20,
          spikeThresholdPct: this.riskProfile.SPIKE_PCT
        }
      );

      // Get current values (latest indicators)
      const currentPrice = close[close.length - 1];
      const currentATRPct = indicators.atrPct[indicators.atrPct.length - 1] || 0;
      const currentCMF = indicators.cmf[indicators.cmf.length - 1] || 0;
      const currentOBVSlope = indicators.obvSlope[indicators.obvSlope.length - 1] || 0;
      const currentMA20 = indicators.ma20[indicators.ma20.length - 1] || 0;
      const currentMA50 = indicators.ma50[indicators.ma50.length - 1] || 0;

      // Determine market status
      const marketStatus = this.determineMarketStatus(indicators, close, volume);

      // Check BUY signals
      const buySignalA = this.checkBuyPatternA(indicators, close, volume, marketStatus);
      if (buySignalA) {
        signals.push(this.createSignal(
          ticker,
          'BUY',
          'Akumulasi + Sideways',
          currentPrice,
          currentATRPct,
          currentCMF,
          currentOBVSlope,
          buySignalA.score,
          currentMA20
        ));
      }

      const buySignalB = this.checkBuyPatternB(indicators, close, volume, marketStatus);
      if (buySignalB) {
        signals.push(this.createSignal(
          ticker,
          'BUY',
          'Shakeout',
          currentPrice,
          currentATRPct,
          currentCMF,
          currentOBVSlope,
          buySignalB.score,
          currentMA20
        ));
      }

      // Check SELL signals
      const sellSignalDistribution = this.checkSellPatternDistribution(indicators, close, volume, marketStatus);
      if (sellSignalDistribution) {
        signals.push(this.createSignal(
          ticker,
          'SELL',
          'Distribusi Panjang + Stagnan',
          currentPrice,
          currentATRPct,
          currentCMF,
          currentOBVSlope,
          sellSignalDistribution.score,
          currentMA20,
          'Prioritas Exit'
        ));
      }

      const sellSignalBreakdown = this.checkSellPatternBreakdown(indicators, close, volume, marketStatus);
      if (sellSignalBreakdown) {
        signals.push(this.createSignal(
          ticker,
          'SELL',
          'Breakdown + Tekanan Jual',
          currentPrice,
          currentATRPct,
          currentCMF,
          currentOBVSlope,
          sellSignalBreakdown.score,
          currentMA20,
          'Prioritas'
        ));
      }

      logger.info(`Generated ${signals.length} signals for ${ticker}`);
      
      // Return only the best signal per ticker if requested (highest score)
      if (onlyBestSignal && signals.length > 1) {
        const bestSignal = signals.reduce((best, current) => 
          current.score > best.score ? current : best
        );
        logger.info(`Filtered to best signal for ${ticker}: ${bestSignal.pattern} (score: ${bestSignal.score})`);
        return [bestSignal];
      }
      
      return signals;

    } catch (error) {
      logger.error(`Error detecting signals for ${ticker}:`, error);
      return [];
    }
  }

  private determineMarketStatus(indicators: TechnicalIndicatorResult, close: number[], volume: number[]): MarketStatus {
    const recentCMF = indicators.cmf.slice(-5);
    const recentOBVSlope = indicators.obvSlope.slice(-3);
    const recentVolumeSpikes = indicators.volumeSpikes.slice(-5);
    
    const avgCMF = recentCMF.reduce((a, b) => a + b, 0) / recentCMF.length;
    const avgOBVSlope = recentOBVSlope.reduce((a, b) => a + b, 0) / recentOBVSlope.length;
    const spikeCount = recentVolumeSpikes.filter(Boolean).length;

    // Determine phase based on indicators
    let phase: MarketStatus['phase'] = 'SIDEWAYS';
    let strength = 50;

    if (avgCMF > this.riskProfile.CMF_MIN && avgOBVSlope > 0) {
      phase = 'AKUMULASI';
      strength = Math.min(90, 60 + (avgCMF * 100) + (avgOBVSlope * 10));
    } else if (avgCMF < this.riskProfile.CMF_MIN_NEG && avgOBVSlope < 0) {
      phase = 'DISTRIBUSI';
      strength = Math.max(10, 40 + (avgCMF * 100) + (avgOBVSlope * 10));
    } else if (spikeCount >= 2 && avgCMF > 0) {
      phase = 'REAKUMULASI';
      strength = Math.min(80, 55 + spikeCount * 5);
    } else if (avgCMF < this.riskProfile.CMF_MIN_NEG && spikeCount >= 2) {
      phase = 'BREAKDOWN';
      strength = Math.max(20, 45 + (avgCMF * 100));
    }

    return { phase, strength };
  }

  private checkBuyPatternA(indicators: TechnicalIndicatorResult, close: number[], volume: number[], marketStatus: MarketStatus): { score: number } | null {
    const currentPrice = close[close.length - 1];
    const currentMA20 = indicators.ma20[indicators.ma20.length - 1];
    const currentMA50 = indicators.ma50[indicators.ma50.length - 1];
    const currentATRPct = indicators.atrPct[indicators.atrPct.length - 1];
    const currentCMF = indicators.cmf[indicators.cmf.length - 1];

    // Check conditions for Buy Pattern A
    const conditions = [
      marketStatus.phase === 'AKUMULASI' || marketStatus.phase === 'SIDEWAYS',
      currentCMF > this.riskProfile.CMF_MIN,
      currentATRPct <= this.riskProfile.ATR_PCT_MAX,
      Math.abs(currentPrice - currentMA20) / currentMA20 <= this.riskProfile.NEAR_MA20_PCT / 100,
      !this.riskProfile.REQUIRE_CLOSE_GE_MA50_ON_BUY_B || currentPrice >= currentMA50
    ];

    const conditionsMet = conditions.filter(Boolean).length;
    const score = Math.round((conditionsMet / conditions.length) * marketStatus.strength);

    return conditionsMet >= 4 ? { score } : null;
  }

  private checkBuyPatternB(indicators: TechnicalIndicatorResult, close: number[], volume: number[], marketStatus: MarketStatus): { score: number } | null {
    const recentOBVSlope = indicators.obvSlope.slice(-this.riskProfile.OBV_SLOPE_POS_BARS);
    const currentATRPct = indicators.atrPct[indicators.atrPct.length - 1];
    const currentCMF = indicators.cmf[indicators.cmf.length - 1];
    const currentPrice = close[close.length - 1];
    const currentMA50 = indicators.ma50[indicators.ma50.length - 1];

    const positiveOBVSlope = recentOBVSlope.every(slope => slope > 0);
    
    // Check conditions for Buy Pattern B (Shakeout)
    const conditions = [
      marketStatus.phase === 'REAKUMULASI' || marketStatus.phase === 'AKUMULASI',
      positiveOBVSlope,
      currentCMF > this.riskProfile.CMF_MIN,
      currentATRPct <= this.riskProfile.ATR_PCT_MAX,
      !this.riskProfile.REQUIRE_CLOSE_GE_MA50_ON_BUY_B || currentPrice >= currentMA50
    ];

    const conditionsMet = conditions.filter(Boolean).length;
    const score = Math.round((conditionsMet / conditions.length) * marketStatus.strength);

    return conditionsMet >= 4 ? { score } : null;
  }

  private checkSellPatternDistribution(indicators: TechnicalIndicatorResult, close: number[], volume: number[], marketStatus: MarketStatus): { score: number } | null {
    const recentOBVSlope = indicators.obvSlope.slice(-this.riskProfile.OBV_SLOPE_NEG_BARS);
    const currentCMF = indicators.cmf[indicators.cmf.length - 1];
    const recentVolume = volume.slice(-5);
    const avgRecentVolume = recentVolume.reduce((a, b) => a + b, 0) / recentVolume.length;
    const medianVolume = indicators.volumeMedian[indicators.volumeMedian.length - 1];

    const negativeOBVSlope = recentOBVSlope.every(slope => slope < 0);
    const highVolume = avgRecentVolume > medianVolume * this.riskProfile.SELL_VOL_MULT;

    // Check conditions for Sell Pattern (Distribution)
    const conditions = [
      marketStatus.phase === 'DISTRIBUSI',
      negativeOBVSlope,
      currentCMF < this.riskProfile.CMF_MIN_NEG,
      highVolume,
      marketStatus.strength < 40
    ];

    const conditionsMet = conditions.filter(Boolean).length;
    const score = Math.round(((conditions.length - conditionsMet) / conditions.length) * (100 - marketStatus.strength));

    return conditionsMet >= 3 ? { score } : null;
  }

  private checkSellPatternBreakdown(indicators: TechnicalIndicatorResult, close: number[], volume: number[], marketStatus: MarketStatus): { score: number } | null {
    const currentPrice = close[close.length - 1];
    const currentMA20 = indicators.ma20[indicators.ma20.length - 1];
    const currentMA50 = indicators.ma50[indicators.ma50.length - 1];
    const currentCMF = indicators.cmf[indicators.cmf.length - 1];
    const recentVolumeSpikes = indicators.volumeSpikes.slice(-3);

    const belowMA20 = currentPrice < currentMA20;
    const belowMA50 = currentPrice < currentMA50;
    const hasVolumeSpikes = recentVolumeSpikes.some(Boolean);

    // Check conditions for Sell Pattern (Breakdown)
    const conditions = [
      marketStatus.phase === 'BREAKDOWN' || marketStatus.phase === 'DISTRIBUSI',
      belowMA20,
      belowMA50,
      currentCMF < this.riskProfile.CMF_MIN_NEG,
      hasVolumeSpikes
    ];

    const conditionsMet = conditions.filter(Boolean).length;
    const score = Math.round(((conditions.length - conditionsMet) / conditions.length) * (100 - marketStatus.strength));

    return conditionsMet >= 4 ? { score } : null;
  }

  private createSignal(
    ticker: string,
    signalType: 'BUY' | 'SELL',
    pattern: string,
    currentPrice: number,
    atrPct: number,
    cmf: number,
    obvSlope: number,
    score: number,
    ma20: number,
    notes?: string
  ): Signal {
    const stopLossPercent = signalType === 'BUY' ? this.riskProfile.SL_PCT : -this.riskProfile.SL_PCT;
    const stopLoss = currentPrice * (1 - stopLossPercent / 100);
    
    const takeProfitMinPercent = this.riskProfile.TP_PCT_MIN;
    const takeProfitMaxPercent = this.riskProfile.TP_PCT_MAX;
    
    const takeProfitMin = signalType === 'BUY' 
      ? currentPrice * (1 + takeProfitMinPercent / 100)
      : currentPrice * (1 - takeProfitMinPercent / 100);
    
    const takeProfitMax = signalType === 'BUY'
      ? currentPrice * (1 + takeProfitMaxPercent / 100)
      : currentPrice * (1 - takeProfitMaxPercent / 100);

    return {
      ticker,
      signalType,
      pattern,
      recommendation: signalType,
      entryPrice: currentPrice,
      stopLoss,
      takeProfitMin,
      takeProfitMax,
      score: Math.max(0, Math.min(100, score)),
      atrPct: Number(atrPct.toFixed(2)),
      cmf: Number(cmf.toFixed(3)),
      obvSlope: Number(obvSlope.toFixed(2)),
      riskProfile: this.determineRiskProfile(atrPct, cmf, obvSlope, currentPrice, ma20),
      notes,
      timestamp: new Date()
    };
  }

  // Determine risk profile based on signal characteristics
  private determineRiskProfile(atrPct: number, cmf: number, obvSlope: number, currentPrice: number, ma20: number): string {
    const priceDistanceFromMA20 = Math.abs(currentPrice - ma20) / ma20 * 100;
    
    // Check KETAT criteria (most restrictive)
    const ketakCriteria = RISK_PROFILES.KETAT;
    if (
      atrPct <= ketakCriteria.ATR_PCT_MAX &&
      Math.abs(cmf) >= Math.abs(cmf > 0 ? ketakCriteria.CMF_MIN : ketakCriteria.CMF_MIN_NEG) &&
      priceDistanceFromMA20 <= ketakCriteria.NEAR_MA20_PCT
    ) {
      return 'KETAT';
    }
    
    // Check STANDAR criteria (moderate)
    const standarCriteria = RISK_PROFILES.STANDAR;
    if (
      atrPct <= standarCriteria.ATR_PCT_MAX &&
      Math.abs(cmf) >= Math.abs(cmf > 0 ? standarCriteria.CMF_MIN : standarCriteria.CMF_MIN_NEG) &&
      priceDistanceFromMA20 <= standarCriteria.NEAR_MA20_PCT
    ) {
      return 'STANDAR';
    }
    
    // Default to AGRESIF (most permissive)
    return 'AGRESIF';
  }
}

export const signalDetectionService = new SignalDetectionService();