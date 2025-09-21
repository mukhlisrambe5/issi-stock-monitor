import React from 'react';
import { TrendingUp, TrendingDown, Minus, Activity } from 'lucide-react';

interface StockCardProps {
  ticker: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  latestSignal?: {
    type: 'BUY' | 'SELL';
    pattern: string;
    score: number;
    timestamp: string;
  };
  onClick?: () => void;
}

export const StockCard: React.FC<StockCardProps> = ({
  ticker,
  price,
  change,
  changePercent,
  volume,
  latestSignal,
  onClick
}) => {
  const isPositive = change > 0;
  const isNegative = change < 0;
  const cleanTicker = ticker.replace('.JK', '');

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

  const getSignalColor = (type: 'BUY' | 'SELL') => {
    return type === 'BUY' ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50';
  };

  return (
    <div 
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow duration-200 cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900 text-lg">{cleanTicker}</h3>
          <p className="text-sm text-gray-500">{ticker}</p>
        </div>
        
        {latestSignal && (
          <div className={`px-2 py-1 rounded-full text-xs font-medium ${getSignalColor(latestSignal.type)}`}>
            {latestSignal.type}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-gray-900">
            {price === 0 ? '-' : formatNumber(price)}
          </span>
          
          <div className="flex items-center space-x-1">
            {isPositive && <TrendingUp className="h-4 w-4 text-green-500" />}
            {isNegative && <TrendingDown className="h-4 w-4 text-red-500" />}
            {!isPositive && !isNegative && <Minus className="h-4 w-4 text-gray-400" />}
            
            <span className={`text-sm font-medium ${
              isPositive ? 'text-green-600' : 
              isNegative ? 'text-red-600' : 'text-gray-500'
            }`}>
              {change === 0 ? '-' : (change > 0 ? '+' : '')}{formatNumber(change)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>
            {changePercent === 0 ? '-' : `${changePercent > 0 ? '+' : ''}${changePercent.toFixed(2)}%`}
          </span>
          <div className="flex items-center space-x-1">
            <Activity className="h-4 w-4" />
            <span>{formatVolume(volume)}</span>
          </div>
        </div>

        {latestSignal && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">{latestSignal.pattern}</span>
              <span className="font-medium text-gray-700">Score: {latestSignal.score}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};