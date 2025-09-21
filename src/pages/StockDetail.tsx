import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  RefreshCw,
  Calendar,
  Target,
  AlertCircle,
  BarChart3
} from 'lucide-react';
import { SignalCard } from '../components/SignalCard';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
}

interface Signal {
  id: number;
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
  createdAt: string;
}

interface PriceData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TechnicalAnalysis {
  ticker: string;
  analysis: {
    currentValues: {
      price: number;
      ma20: number;
      ma50: number;
      atr: number;
      atrPct: number;
      cmf: number;
      obv: number;
      obvSlope: number;
      volumeMedian: number;
      isVolumeSpike: boolean;
    };
    indicators: {
      movingAverages: {
        ma20: number;
        ma50: number;
        trend: string;
        signal: string;
      };
      volatility: {
        atr: number;
        atrPercent: number;
        level: string;
      };
      volume: {
        cmf: number;
        obvSlope: number;
        isSpike: boolean;
        strength: string;
      };
      momentum: {
        obvSlope: number;
        direction: string;
      };
    };
    scores: {
      trendScore: number;
      volatilityScore: number;
      volumeScore: number;
      momentumScore: number;
    };
    overallScore: number;
    marketPhase: string;
    recommendation: string;
    lastUpdated: string;
  };
}

export const StockDetail: React.FC = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [historicalData, setHistoricalData] = useState<PriceData[]>([]);
  const [technicalAnalysis, setTechnicalAnalysis] = useState<TechnicalAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('1mo');

  const cleanTicker = ticker?.replace('.JK', '') || '';

  useEffect(() => {
    if (ticker) {
      fetchStockData();
    }
  }, [ticker, period]);

  const fetchStockData = async () => {
    if (!ticker) return;
    
    try {
      setLoading(true);
      const [quoteRes, signalsRes, historicalRes, analysisRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/quotes/${ticker}`),
        axios.get(`${API_BASE_URL}/signals/${ticker}?limit=20`),
        axios.get(`${API_BASE_URL}/historical/${ticker}?period=${period}`),
        axios.get(`${API_BASE_URL}/analysis/${ticker}?period=3mo`)
      ]);

      setQuote(quoteRes.data);
      setSignals(signalsRes.data);
      setHistoricalData(historicalRes.data);
      setTechnicalAnalysis(analysisRes.data);
    } catch (error) {
      console.error('Error fetching stock data:', error);
      // Set empty analysis if API fails
      setTechnicalAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num === 0) return '-';
    return new Intl.NumberFormat('id-ID').format(num);
  };

  const formatVolume = (vol: number) => {
    if (vol === 0) return '-';
    if (vol >= 1000000000) return `${(vol / 1000000000).toFixed(1)}B`;
    if (vol >= 1000000) return `${(vol / 1000000).toFixed(1)}M`;
    if (vol >= 1000) return `${(vol / 1000).toFixed(1)}K`;
    return formatNumber(vol);
  };

  const formatMarketCap = (marketCap?: number) => {
    if (!marketCap || marketCap === 0) return '-';
    if (marketCap >= 1000000000000) return `${(marketCap / 1000000000000).toFixed(1)}T`;
    if (marketCap >= 1000000000) return `${(marketCap / 1000000000).toFixed(1)}B`;
    if (marketCap >= 1000000) return `${(marketCap / 1000000).toFixed(1)}M`;
    return formatNumber(marketCap);
  };

  const getRecentSignalStats = () => {
    const buySignals = signals.filter(s => s.signalType === 'BUY').length;
    const sellSignals = signals.filter(s => s.signalType === 'SELL').length;
    const avgScore = signals.length > 0 ? 
      Math.round(signals.reduce((sum, s) => sum + s.score, 0) / signals.length) : 0;
    
    return { buySignals, sellSignals, avgScore };
  };

  const { buySignals, sellSignals, avgScore } = getRecentSignalStats();
  const isPositive = quote ? quote.change > 0 : false;
  const isNegative = quote ? quote.change < 0 : false;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading stock data...</span>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Stock not found</h3>
        <p className="text-gray-500 mb-4">Unable to load data for {ticker}</p>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{cleanTicker}</h1>
            <p className="text-sm text-gray-500">{ticker}</p>
          </div>
        </div>
        
        <button
          onClick={fetchStockData}
          disabled={loading}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Stock Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Current Price</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatNumber(quote.price)}
              </p>
            </div>
            <div className="flex items-center space-x-1">
              {isPositive && <TrendingUp className="h-5 w-5 text-green-500" />}
              {isNegative && <TrendingDown className="h-5 w-5 text-red-500" />}
              <span className={`text-sm font-medium ${
                isPositive ? 'text-green-600' : 
                isNegative ? 'text-red-600' : 'text-gray-500'
              }`}>
                {quote.change === 0 ? '-' : (quote.change > 0 ? '+' : '')}{formatNumber(quote.change)}
              </span>
            </div>
          </div>
          <p className={`text-sm mt-2 ${
            isPositive ? 'text-green-600' : 
            isNegative ? 'text-red-600' : 'text-gray-500'
          }`}>
            {quote.changePercent === 0 ? '-' : `${quote.changePercent > 0 ? '+' : ''}${quote.changePercent.toFixed(2)}%`}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Activity className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Volume</p>
              <p className="text-xl font-bold text-gray-900">{formatVolume(quote.volume)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BarChart3 className="h-8 w-8 text-purple-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Market Cap</p>
              <p className="text-xl font-bold text-gray-900">{formatMarketCap(quote.marketCap)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Target className="h-8 w-8 text-orange-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Avg Signal Score</p>
              <p className="text-xl font-bold text-gray-900">{avgScore}/100</p>
            </div>
          </div>
        </div>
      </div>

      {/* Signal Statistics */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Signal Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <span className="text-2xl font-bold text-green-600">{buySignals}</span>
            </div>
            <p className="text-sm text-gray-500">BUY Signals</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <TrendingDown className="h-5 w-5 text-red-500" />
              <span className="text-2xl font-bold text-red-600">{sellSignals}</span>
            </div>
            <p className="text-sm text-gray-500">SELL Signals</p>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-2">
              <Target className="h-5 w-5 text-blue-500" />
              <span className="text-2xl font-bold text-blue-600">{signals.length}</span>
            </div>
            <p className="text-sm text-gray-500">Total Signals</p>
          </div>
        </div>
      </div>

      {/* Historical Data Period Selector */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Historical Data
          </h2>
          <div className="flex items-center space-x-2">
            {['1mo', '3mo', '6mo', '1y'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 text-sm font-medium rounded-lg transition-colors duration-200 ${
                  period === p
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        
        <div className="text-sm text-gray-600">
          <p>Data points: {historicalData.length}</p>
          {historicalData.length > 0 && (
            <p>Date range: {new Date(historicalData[0].date).toLocaleDateString()} - {new Date(historicalData[historicalData.length - 1].date).toLocaleDateString()}</p>
          )}
        </div>
      </div>

      {/* Technical Analysis */}
      {technicalAnalysis && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-6 flex items-center">
            <BarChart3 className="h-5 w-5 mr-2" />
            Technical Analysis
          </h2>
          
          {/* Overall Score */}
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Overall Technical Score</h3>
                <p className="text-sm text-gray-600">
                  Market Phase: <span className="font-medium text-blue-600">{technicalAnalysis.analysis.marketPhase}</span>
                </p>
              </div>
              <div className="text-right">
                <div className={`text-3xl font-bold ${
                  technicalAnalysis.analysis.overallScore >= 70 ? 'text-green-600' :
                  technicalAnalysis.analysis.overallScore >= 50 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {technicalAnalysis.analysis.overallScore}/100
                </div>
                <p className={`text-sm font-medium ${
                  technicalAnalysis.analysis.recommendation.includes('BUY') ? 'text-green-600' :
                  technicalAnalysis.analysis.recommendation.includes('SELL') ? 'text-red-600' : 'text-gray-600'
                }`}>
                  {technicalAnalysis.analysis.recommendation}
                </p>
              </div>
            </div>
          </div>

          {/* Indicator Scores */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Trend Score</span>
                <TrendingUp className="h-4 w-4 text-blue-500" />
              </div>
              <div className={`text-xl font-bold ${
                technicalAnalysis.analysis.scores.trendScore >= 70 ? 'text-green-600' :
                technicalAnalysis.analysis.scores.trendScore >= 50 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {technicalAnalysis.analysis.scores.trendScore}/100
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {technicalAnalysis.analysis.indicators.movingAverages.trend}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Volatility</span>
                <Activity className="h-4 w-4 text-purple-500" />
              </div>
              <div className={`text-xl font-bold ${
                technicalAnalysis.analysis.scores.volatilityScore >= 70 ? 'text-green-600' :
                technicalAnalysis.analysis.scores.volatilityScore >= 50 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {technicalAnalysis.analysis.scores.volatilityScore}/100
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {technicalAnalysis.analysis.indicators.volatility.level} ({technicalAnalysis.analysis.indicators.volatility.atrPercent.toFixed(2)}%)
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Volume</span>
                <BarChart3 className="h-4 w-4 text-orange-500" />
              </div>
              <div className={`text-xl font-bold ${
                technicalAnalysis.analysis.scores.volumeScore >= 70 ? 'text-green-600' :
                technicalAnalysis.analysis.scores.volumeScore >= 50 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {technicalAnalysis.analysis.scores.volumeScore}/100
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {technicalAnalysis.analysis.indicators.volume.strength}
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-600">Momentum</span>
                <Target className="h-4 w-4 text-red-500" />
              </div>
              <div className={`text-xl font-bold ${
                technicalAnalysis.analysis.scores.momentumScore >= 70 ? 'text-green-600' :
                technicalAnalysis.analysis.scores.momentumScore >= 50 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {technicalAnalysis.analysis.scores.momentumScore}/100
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {technicalAnalysis.analysis.indicators.momentum.direction}
              </p>
            </div>
          </div>

          {/* Detailed Indicators */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Moving Averages */}
            <div className="border border-gray-200 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Moving Averages</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Price:</span>
                  <span className="font-medium">{formatNumber(technicalAnalysis.analysis.currentValues.price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">MA20:</span>
                  <span className="font-medium">{formatNumber(technicalAnalysis.analysis.currentValues.ma20)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">MA50:</span>
                  <span className="font-medium">{formatNumber(technicalAnalysis.analysis.currentValues.ma50)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Signal:</span>
                  <span className={`font-medium ${
                    technicalAnalysis.analysis.indicators.movingAverages.signal === 'GOLDEN_CROSS' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {technicalAnalysis.analysis.indicators.movingAverages.signal}
                  </span>
                </div>
              </div>
            </div>

            {/* Volume Analysis */}
            <div className="border border-gray-200 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Volume Analysis</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">CMF:</span>
                  <span className={`font-medium ${
                    technicalAnalysis.analysis.currentValues.cmf > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {technicalAnalysis.analysis.currentValues.cmf.toFixed(3)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">OBV Slope:</span>
                  <span className={`font-medium ${
                    technicalAnalysis.analysis.currentValues.obvSlope > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatVolume(technicalAnalysis.analysis.currentValues.obvSlope)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Volume Spike:</span>
                  <span className={`font-medium ${
                    technicalAnalysis.analysis.currentValues.isVolumeSpike ? 'text-orange-600' : 'text-gray-600'
                  }`}>
                    {technicalAnalysis.analysis.currentValues.isVolumeSpike ? 'YES' : 'NO'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Strength:</span>
                  <span className={`font-medium ${
                    technicalAnalysis.analysis.indicators.volume.strength.includes('BUY') ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {technicalAnalysis.analysis.indicators.volume.strength}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 text-xs text-gray-500 text-center">
            Last updated: {new Date(technicalAnalysis.analysis.lastUpdated).toLocaleString()}
          </div>
        </div>
      )}

      {/* Recent Signals */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Recent Trading Signals</h2>
        </div>
        <div className="p-6">
          {signals.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No signals found for {cleanTicker}</p>
              <p className="text-sm text-gray-400 mt-1">Signals will appear here when conditions are met</p>
            </div>
          ) : (
            <div className="space-y-6">
              {signals.map((signal) => (
                <SignalCard 
                  key={signal.id} 
                  signal={{
                    ...signal,
                    timestamp: signal.createdAt
                  }} 
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};