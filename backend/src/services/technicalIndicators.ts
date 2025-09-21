export interface TechnicalIndicatorResult {
  ma20: number[];
  ma50: number[];
  atr: number[];
  atrPct: number[];
  cmf: number[];
  obv: number[];
  obvSlope: number[];
  volumeMedian: number[];
  volumeSpikes: boolean[];
}

export class TechnicalIndicators {
  // Simple Moving Average
  static calculateSMA(prices: number[], period: number): number[] {
    if (prices.length < period) return [];
    
    const sma: number[] = [];
    for (let i = period - 1; i < prices.length; i++) {
      const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }
    return sma;
  }

  // Average True Range (ATR)
  static calculateATR(high: number[], low: number[], close: number[], period: number): number[] {
    if (high.length < period + 1) return [];

    const trueRanges: number[] = [];
    
    // Calculate True Range for each period
    for (let i = 1; i < high.length; i++) {
      const highLow = high[i] - low[i];
      const highClose = Math.abs(high[i] - close[i - 1]);
      const lowClose = Math.abs(low[i] - close[i - 1]);
      const trueRange = Math.max(highLow, highClose, lowClose);
      trueRanges.push(trueRange);
    }

    // Calculate ATR using SMA of True Ranges
    return this.calculateSMA(trueRanges, period);
  }

  // ATR Percentage
  static calculateATRPercent(atr: number[], close: number[]): number[] {
    const atrPct: number[] = [];
    const startIndex = close.length - atr.length;
    
    for (let i = 0; i < atr.length; i++) {
      const closePrice = close[startIndex + i];
      if (closePrice > 0) {
        atrPct.push((atr[i] / closePrice) * 100);
      } else {
        atrPct.push(0);
      }
    }
    return atrPct;
  }

  // Chaikin Money Flow (CMF)
  static calculateCMF(high: number[], low: number[], close: number[], volume: number[], period: number): number[] {
    if (high.length < period) return [];

    const cmf: number[] = [];
    
    for (let i = period - 1; i < high.length; i++) {
      let moneyFlowVolume = 0;
      let totalVolume = 0;
      
      for (let j = i - period + 1; j <= i; j++) {
        const hlc = (high[j] + low[j] + close[j]) / 3;
        const moneyFlowMultiplier = high[j] === low[j] ? 0 : 
          ((close[j] - low[j]) - (high[j] - close[j])) / (high[j] - low[j]);
        
        moneyFlowVolume += moneyFlowMultiplier * volume[j];
        totalVolume += volume[j];
      }
      
      const cmfValue = totalVolume > 0 ? moneyFlowVolume / totalVolume : 0;
      cmf.push(cmfValue);
    }
    
    return cmf;
  }

  // On-Balance Volume (OBV)
  static calculateOBV(close: number[], volume: number[]): number[] {
    if (close.length < 2) return [];

    const obv: number[] = [volume[0]]; // Start with first volume
    
    for (let i = 1; i < close.length; i++) {
      let obvValue = obv[obv.length - 1];
      
      if (close[i] > close[i - 1]) {
        obvValue += volume[i];
      } else if (close[i] < close[i - 1]) {
        obvValue -= volume[i];
      }
      // If close[i] === close[i-1], OBV remains the same
      
      obv.push(obvValue);
    }
    
    return obv;
  }

  // OBV Slope (linear regression slope over specified period)
  static calculateOBVSlope(obv: number[], period: number): number[] {
    if (obv.length < period) return [];

    const slopes: number[] = [];
    
    for (let i = period - 1; i < obv.length; i++) {
      const yValues = obv.slice(i - period + 1, i + 1);
      const xValues = Array.from({ length: period }, (_, idx) => idx);
      
      const slope = this.linearRegressionSlope(xValues, yValues);
      slopes.push(slope);
    }
    
    return slopes;
  }

  // Volume Median
  static calculateVolumeMedian(volume: number[], period: number): number[] {
    if (volume.length < period) return [];

    const medians: number[] = [];
    
    for (let i = period - 1; i < volume.length; i++) {
      const windowVolumes = volume.slice(i - period + 1, i + 1);
      const sorted = [...windowVolumes].sort((a, b) => a - b);
      const median = sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];
      medians.push(median);
    }
    
    return medians;
  }

  // Detect Volume Spikes
  static detectVolumeSpikes(volume: number[], volumeMedian: number[], spikeThresholdPct: number): boolean[] {
    const spikes: boolean[] = [];
    const startIndex = volume.length - volumeMedian.length;
    
    for (let i = 0; i < volumeMedian.length; i++) {
      const currentVolume = volume[startIndex + i];
      const medianVolume = volumeMedian[i];
      const spikeThreshold = medianVolume * (1 + spikeThresholdPct / 100);
      spikes.push(currentVolume > spikeThreshold);
    }
    
    return spikes;
  }

  // Helper: Linear Regression Slope
  private static linearRegressionSlope(x: number[], y: number[]): number {
    const n = x.length;
    if (n === 0) return 0;

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0);
    const sumXX = x.reduce((acc, xi) => acc + xi * xi, 0);

    const denominator = n * sumXX - sumX * sumX;
    if (denominator === 0) return 0;

    return (n * sumXY - sumX * sumY) / denominator;
  }

  // Main calculation method
  static calculateAll(
    open: number[],
    high: number[],
    low: number[],
    close: number[],
    volume: number[],
    config: {
      ma20Period: number;
      ma50Period: number;
      atrPeriod: number;
      cmfPeriod: number;
      obvSlopePeriod: number;
      volumeMedianPeriod: number;
      spikeThresholdPct: number;
    }
  ): TechnicalIndicatorResult {
    const ma20 = this.calculateSMA(close, config.ma20Period);
    const ma50 = this.calculateSMA(close, config.ma50Period);
    const atr = this.calculateATR(high, low, close, config.atrPeriod);
    const atrPct = this.calculateATRPercent(atr, close);
    const cmf = this.calculateCMF(high, low, close, volume, config.cmfPeriod);
    const obv = this.calculateOBV(close, volume);
    const obvSlope = this.calculateOBVSlope(obv, config.obvSlopePeriod);
    const volumeMedian = this.calculateVolumeMedian(volume, config.volumeMedianPeriod);
    const volumeSpikes = this.detectVolumeSpikes(volume, volumeMedian, config.spikeThresholdPct);

    return {
      ma20,
      ma50,
      atr,
      atrPct,
      cmf,
      obv,
      obvSlope,
      volumeMedian,
      volumeSpikes
    };
  }
}