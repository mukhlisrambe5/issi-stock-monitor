import React, { useState, useEffect } from 'react';
import { SignalCard } from '../components/SignalCard';
import { 
  RefreshCw, 
  Filter, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Calendar,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Settings
} from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = '/api';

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

export const Signals: React.FC = () => {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearingSignals, setClearingSignals] = useState(false);
  const [scanningRealtime, setScanningRealtime] = useState(false);
  const [autoScanEnabled, setAutoScanEnabled] = useState(false);
  const [autoScanInterval, setAutoScanInterval] = useState(30); // Default 30 menit
  const [onlyBestSignal, setOnlyBestSignal] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [filterProfile, setFilterProfile] = useState<string>('STANDAR');
  const [sortBy, setSortBy] = useState<'timestamp' | 'score' | 'ticker'>('timestamp');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalSignals, setTotalSignals] = useState(0);
  const [lastScanResult, setLastScanResult] = useState<any>(null);
  const [lastUpdateTime, setLastUpdateTime] = useState<Date | null>(null);

  const itemsPerPage = 20;

  // Auto scan interval options
  const intervalOptions = [
    { value: 5, label: '5 menit' },
    { value: 15, label: '15 menit' },
    { value: 30, label: '30 menit' },
    { value: 60, label: '1 jam' },
    { value: 240, label: '4 jam' }
  ];

  useEffect(() => {
    fetchSignals();
  }, [currentPage, sortBy]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (autoScanEnabled) {
      // Auto scan every configured interval (in minutes)
      interval = setInterval(() => {
        if (!scanningRealtime) {
          scanRealtimeSignals();
        }
      }, autoScanInterval * 60 * 1000); // Convert minutes to milliseconds
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [autoScanEnabled, autoScanInterval, scanningRealtime]);

  const fetchSignals = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/signals`, {
        params: {
          page: currentPage,
          limit: itemsPerPage
        }
      });

      setSignals(response.data.signals);
      setTotalPages(response.data.pagination.totalPages);
      setTotalSignals(response.data.pagination.total);
      setLastUpdateTime(new Date());
    } catch (error) {
      console.error('Error fetching signals:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearAllSignals = async () => {
    if (!window.confirm('Are you sure you want to clear all signals? This action cannot be undone.')) {
      return;
    }
    
    try {
      setClearingSignals(true);
      await axios.delete(`${API_BASE_URL}/signals`);
      console.log('All signals cleared');
      await fetchSignals(); // Refresh after clearing
    } catch (error) {
      console.error('Error clearing signals:', error);
    } finally {
      setClearingSignals(false);
    }
  };

  const scanRealtimeSignals = async () => {
    try {
      setScanningRealtime(true);
      const response = await axios.post(`${API_BASE_URL}/scan-realtime-signals`, {
        limit: 30, // Scan first 30 tickers for real-time signals
        onlyBestSignal: onlyBestSignal
      });
      
      console.log('Real-time scan completed:', response.data);
      setLastScanResult(response.data);
      
      // Refresh signals after scanning
      await fetchSignals();
    } catch (error) {
      console.error('Error scanning real-time signals:', error);
    } finally {
      setScanningRealtime(false);
    }
  };

  const filteredSignals = signals.filter(signal => {
    const matchesSearch = signal.ticker.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         signal.pattern.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'ALL' || signal.signalType === filterType;
    const matchesProfile = filterProfile === 'ALL' || signal.riskProfile === filterProfile;
    
    return matchesSearch && matchesType && matchesProfile;
  });

  const sortedSignals = [...filteredSignals].sort((a, b) => {
    switch (sortBy) {
      case 'score':
        return b.score - a.score;
      case 'ticker':
        return a.ticker.localeCompare(b.ticker);
      case 'timestamp':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const riskProfiles = ['ALL', 'KETAT', 'STANDAR', 'AGRESIF'];
  const buySignalsCount = filteredSignals.filter(s => s.signalType === 'BUY').length;
  const sellSignalsCount = filteredSignals.filter(s => s.signalType === 'SELL').length;

  if (loading && signals.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading signals...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Real-time Trading Signals</h1>
          <p className="mt-1 text-sm text-gray-500">
            {totalSignals} real-time signals • {buySignalsCount} BUY • {sellSignalsCount} SELL
            {autoScanEnabled && <span className="ml-2 text-green-600">• Auto-scan active (every {intervalOptions.find(opt => opt.value === autoScanInterval)?.label})</span>}
            {lastUpdateTime && <span className="ml-2 text-gray-400">• Updated {lastUpdateTime.toLocaleTimeString()}</span>}
          </p>
        </div>
        
        <div className="mt-4 sm:mt-0 flex flex-wrap items-center gap-3">
          {/* Auto Scan Interval Selector */}
          <div className="flex items-center space-x-2">
            <Settings className="h-4 w-4 text-gray-500" />
            <select
              value={autoScanInterval}
              onChange={(e) => setAutoScanInterval(Number(e.target.value))}
              className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={autoScanEnabled}
            >
              {intervalOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => fetchSignals()}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          
          <button
            onClick={clearAllSignals}
            disabled={clearingSignals}
            className="inline-flex items-center px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:bg-red-400 transition-colors duration-200"
          >
            <AlertCircle className={`h-4 w-4 mr-2 ${clearingSignals ? 'animate-spin' : ''}`} />
            {clearingSignals ? 'Clearing...' : 'Clear All Signals'}
          </button>

          <button
            onClick={scanRealtimeSignals}
            disabled={scanningRealtime}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
          >
            <TrendingUp className={`h-4 w-4 mr-2 ${scanningRealtime ? 'animate-spin' : ''}`} />
            {scanningRealtime ? 'Scanning...' : 'Scan Real-time'}
          </button>

          <button
            onClick={() => setAutoScanEnabled(!autoScanEnabled)}
            className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
              autoScanEnabled 
                ? 'bg-green-600 text-white hover:bg-green-700' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${autoScanEnabled ? 'animate-spin' : ''}`} />
            Auto-Scan {autoScanEnabled ? `ON (${intervalOptions.find(opt => opt.value === autoScanInterval)?.label})` : 'OFF'}
          </button>

          <button
            onClick={() => setOnlyBestSignal(!onlyBestSignal)}
            className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
              onlyBestSignal 
                ? 'bg-blue-600 text-white hover:bg-blue-700' 
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            <Filter className={`h-4 w-4 mr-2`} />
            {onlyBestSignal ? 'Best Signal Only' : 'All Signals'}
          </button>
        </div>
      </div>

      {/* Data Source Information */}
      <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
        <div className="flex items-center space-x-2 mb-2">
          <TrendingUp className="h-5 w-5 text-blue-600" />
          <span className="text-sm font-medium text-blue-900">Real-time Market Data</span>
        </div>
        <p className="text-sm text-blue-800">
          All signals are generated from live market data sourced from Yahoo Finance, analyzed using technical indicators 
          including Moving Averages, ATR, CMF, and OBV. Mode: <strong>{onlyBestSignal ? 'Best signal only per ticker' : 'All matching patterns per ticker'}</strong>.
        </p>
      </div>

      {/* Last Scan Results */}
      {lastScanResult && (
        <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
          <div className="flex items-center space-x-2 mb-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium text-blue-900">Last Real-time Scan Results</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-blue-600 font-medium">Scanned:</span>
              <span className="ml-1 text-blue-900">{lastScanResult.scannedTickers} tickers</span>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Found:</span>
              <span className="ml-1 text-blue-900">{lastScanResult.signalsFound} signals</span>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Errors:</span>
              <span className="ml-1 text-blue-900">{lastScanResult.errors}</span>
            </div>
            <div>
              <span className="text-blue-600 font-medium">Success Rate:</span>
              <span className="ml-1 text-blue-900">
                {((lastScanResult.scannedTickers - lastScanResult.errors) / lastScanResult.scannedTickers * 100).toFixed(1)}%
              </span>
            </div>
          </div>
          {lastScanResult.signalsFound > 0 && (
            <div className="mt-3">
              <span className="text-sm text-blue-600 font-medium">New signals: </span>
              <span className="text-sm text-blue-900">
                {lastScanResult.signals.map((s: any) => `${s.ticker}(${s.signalType})`).join(', ')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-4 mb-4">
          <Filter className="h-5 w-5 text-gray-400" />
          <span className="text-sm font-medium text-gray-700">Filters & Search</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search ticker or pattern..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Signal Type Filter */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="ALL">All Types</option>
            <option value="BUY">BUY Signals</option>
            <option value="SELL">SELL Signals</option>
          </select>

          {/* Risk Profile Filter */}
          <select
            value={filterProfile}
            onChange={(e) => setFilterProfile(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {riskProfiles.map(profile => (
              <option key={profile} value={profile}>
                {profile === 'ALL' ? 'All Profiles' : profile}
              </option>
            ))}
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="timestamp">Sort by Time</option>
            <option value="score">Sort by Score</option>
            <option value="ticker">Sort by Ticker</option>
          </select>

          {/* Stats */}
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-1">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <span className="text-green-600 font-medium">{buySignalsCount}</span>
            </div>
            <div className="flex items-center space-x-1">
              <TrendingDown className="h-4 w-4 text-red-500" />
              <span className="text-red-600 font-medium">{sellSignalsCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Signals List */}
      <div className="space-y-6">
        {sortedSignals.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <AlertCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No real-time signals found</h3>
            <p className="text-gray-500 mb-4">
              {searchTerm || filterType !== 'ALL' || filterProfile !== 'STANDAR'
                ? 'Try adjusting your filters or search terms'
                : 'Start a real-time scan to detect trading opportunities from live market data'
              }</p>
            {!searchTerm && filterType === 'ALL' && filterProfile === 'STANDAR' && (
              <div className="flex justify-center space-x-3">
                <button
                  onClick={() => fetchSignals()}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Signals
                </button>
                <button
                  onClick={scanRealtimeSignals}
                  disabled={scanningRealtime}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
                >
                  <TrendingUp className={`h-4 w-4 mr-2 ${scanningRealtime ? 'animate-spin' : ''}`} />
                  {scanningRealtime ? 'Scanning...' : 'Start Real-time Scan'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-6">
              {sortedSignals.map((signal) => (
                <SignalCard key={signal.id} signal={signal} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between bg-white rounded-lg shadow-sm border border-gray-200 px-6 py-4">
                <div className="flex items-center space-x-2 text-sm text-gray-700">
                  <span>Page {currentPage} of {totalPages}</span>
                  <span className="text-gray-400">•</span>
                  <span>{totalSignals} total signals</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="p-2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};