import React from 'react';
import { TrendingUp, TrendingDown, Clock, Target, AlertCircle } from 'lucide-react';
import moment from 'moment';

interface SignalCardProps {
  signal: {
    id?: number;
    ticker: string;
    signalType: 'BUY' | 'SELL';
    pattern: string;
    recommendation: 'BUY' | 'SELL';
    entryPrice: number;
    stopLoss: number;
    takeProfitMin: number;
    takeProfitMax: number;
    score: number;
    atrPct?: number;
    cmf?: number;
    obvSlope?: number;
    riskProfile?: string;
    notes?: string;
    timestamp?: string;
    createdAt?: string;
  };
}

export const SignalCard: React.FC<SignalCardProps> = ({ signal }) => {
  const isBuySignal = signal.signalType === 'BUY';
  const cleanTicker = signal.ticker.replace('.JK', '');
  
  const cardBgColor = isBuySignal ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200';
  const iconColor = isBuySignal ? 'text-green-600' : 'text-red-600';
  const badgeColor = isBuySignal ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID').format(price);
  };

  const calculateSLPercent = () => {
    const diff = Math.abs(signal.entryPrice - signal.stopLoss);
    return ((diff / signal.entryPrice) * 100).toFixed(1);
  };

  const calculateTPPercent = (tp: number) => {
    const diff = Math.abs(tp - signal.entryPrice);
    return ((diff / signal.entryPrice) * 100).toFixed(1);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getRiskProfileColor = (profile: string | undefined) => {
    if (!profile) return 'bg-gray-100 text-gray-800';
    switch (profile.toLowerCase()) {
      case 'ketat': return 'bg-blue-100 text-blue-800';
      case 'standar': return 'bg-purple-100 text-purple-800';
      case 'agresif': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp: string | undefined) => {
    if (!timestamp) return 'Unknown time';
    const momentDate = moment(timestamp);
    return momentDate.isValid() ? momentDate.format('DD/MM/YYYY HH:mm') : 'Invalid date';
  };

  return (
    <div className={`rounded-lg border p-6 ${cardBgColor} hover:shadow-md transition-shadow duration-200`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          {isBuySignal ? (
            <TrendingUp className={`h-6 w-6 ${iconColor}`} />
          ) : (
            <TrendingDown className={`h-6 w-6 ${iconColor}`} />
          )}
          <div>
            <h3 className="text-lg font-bold text-gray-900">{cleanTicker}</h3>
            <p className="text-sm text-gray-600">{signal.ticker}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${badgeColor}`}>
            {signal.recommendation}
          </span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${getRiskProfileColor(signal.riskProfile)}`}>
            {signal.riskProfile || 'Unknown'}
          </span>
        </div>
      </div>

      {/* Signal Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Pattern:</span>
            <span className="text-sm font-medium text-gray-900">{signal.pattern}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Entry Price:</span>
            <span className="text-sm font-bold text-gray-900">{formatPrice(signal.entryPrice)}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Stop Loss:</span>
            <span className="text-sm font-medium text-red-600">
              {formatPrice(signal.stopLoss)} ({calculateSLPercent()}%)
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Take Profit:</span>
            <span className="text-sm font-medium text-green-600">
              {calculateTPPercent(signal.takeProfitMin)}% - {calculateTPPercent(signal.takeProfitMax)}%
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Score:</span>
            <span className={`px-2 py-1 rounded text-xs font-bold ${getScoreColor(signal.score)}`}>
              {signal.score}/100
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-1">
              <Clock className="h-4 w-4 text-gray-400" />
              <span className="text-xs text-gray-500">Time:</span>
            </div>
            <span className="text-xs text-gray-700">
              {formatTimestamp(signal.timestamp || signal.createdAt || '')}
            </span>
          </div>
        </div>
      </div>

      {/* Technical Indicators */}
      <div className="bg-white bg-opacity-60 rounded-lg p-3 mb-4">
        <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
          <Target className="h-4 w-4 mr-1" />
          Technical Indicators
        </h4>
        <div className="grid grid-cols-3 gap-4 text-xs">
          <div className="text-center">
            <p className="text-gray-500">ATR%</p>
            <p className="font-mono font-medium">{signal.atrPct ? `${signal.atrPct}%` : 'N/A'}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-500">CMF</p>
            <p className="font-mono font-medium">{signal.cmf !== undefined ? signal.cmf.toFixed(3) : 'N/A'}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-500">OBV Slope</p>
            <p className="font-mono font-medium">{signal.obvSlope !== undefined ? signal.obvSlope.toFixed(2) : 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Notes */}
      {signal.notes && (
        <div className="flex items-start space-x-2 bg-white bg-opacity-60 rounded-lg p-3">
          <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-gray-900">Note:</p>
            <p className="text-sm text-gray-700">{signal.notes}</p>
          </div>
        </div>
      )}
    </div>
  );
};