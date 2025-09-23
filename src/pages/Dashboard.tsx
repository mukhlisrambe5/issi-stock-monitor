import React, { useState, useEffect } from 'react';
import { StockCard } from '../components/StockCard';
import { SignalCard } from '../components/SignalCard';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  RefreshCw, 
  Play,
  AlertCircle,
  Bell,
  Shield,
  Eye,
  Search
} from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = '/api';

interface StockQuote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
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
  timestamp: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface QuotesResponse {
  data: StockQuote[];
  pagination: PaginationInfo;
}

export const Dashboard: React.FC = () => {
  const [quotes, setQuotes] = useState<StockQuote[]>([]);
  const [filteredQuotes, setFilteredQuotes] = useState<StockQuote[]>([]);
  const [signals, setSignals] = useState<Signal[]>([]);
  const [systemStatus, setSystemStatus] = useState<any>(null);
  const [activeProfile, setActiveProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 50, // Increased from 10 to 50
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [pagination.page, pagination.limit]);

  // Filter quotes based on search term
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredQuotes(quotes);
    } else {
      const filtered = quotes.filter(quote => 
        quote.symbol.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredQuotes(filtered);
    }
  }, [quotes, searchTerm]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [quotesRes, signalsRes, statusRes, profileRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/quotes?page=${pagination.page}&limit=${pagination.limit}`),
        axios.get(`${API_BASE_URL}/signals?limit=10`),
        axios.get(`${API_BASE_URL}/status`),
        axios.get(`${API_BASE_URL}/risk-profiles/active`)
      ]);

      const quotesData: QuotesResponse = quotesRes.data;
      setQuotes(quotesData.data);
      setFilteredQuotes(quotesData.data); // Set both quotes and filtered quotes
      setPagination(quotesData.pagination);
      
      // Add timestamp to signals for compatibility
      const signalsWithTimestamp = signalsRes.data.signals.map((signal: any) => ({
        ...signal,
        timestamp: signal.createdAt || signal.timestamp || new Date().toISOString()
      }));
      setSignals(signalsWithTimestamp);
      setSystemStatus(statusRes.data);
      setActiveProfile(profileRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const runManualScan = async () => {
    try {
      setScanning(true);
      await axios.post(`${API_BASE_URL}/scan`);
      // Refresh data after a short delay
      setTimeout(() => {
        fetchDashboardData();
      }, 2000);
    } catch (error) {
      console.error('Error running manual scan:', error);
    } finally {
      setScanning(false);
    }
  };

  const getMarketStats = () => {
    const buySignals = signals.filter(s => s.signalType === 'BUY').length;
    const sellSignals = signals.filter(s => s.signalType === 'SELL').length;
    const avgScore = signals.length > 0 ? 
      Math.round(signals.reduce((sum, s) => sum + s.score, 0) / signals.length) : 0;
    
    return { buySignals, sellSignals, avgScore };
  };

  const { buySignals, sellSignals, avgScore } = getMarketStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISSI Stock Monitor</h1>
          <p className="mt-1 text-sm text-gray-500">
            Real-time monitoring of Sharia-compliant stocks with bandarmology signals
          </p>
        </div>
        
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <button
            onClick={runManualScan}
            disabled={scanning}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
          >
            {scanning ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            {scanning ? 'Scanning...' : 'Run Scan'}
          </button>
          
          <button
            onClick={() => fetchDashboardData()}
            className="inline-flex items-center px-3 py-2 border border-gray-300 bg-white text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Buy Signals</p>
              <p className="text-2xl font-bold text-gray-900">{buySignals}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingDown className="h-8 w-8 text-red-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Sell Signals</p>
              <p className="text-2xl font-bold text-gray-900">{sellSignals}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Activity className="h-8 w-8 text-blue-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Avg Score</p>
              <p className="text-2xl font-bold text-gray-900">{avgScore}/100</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Shield className="h-8 w-8 text-purple-500" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Risk Profile</p>
              <p className="text-lg font-bold text-gray-900">{activeProfile?.name || 'KETAT'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* System Status */}
      {systemStatus && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Bell className="h-5 w-5 mr-2" />
            System Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className={`h-2 w-2 rounded-full ${
                systemStatus.server === 'running' ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              <span>Server: {systemStatus.server}</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`h-2 w-2 rounded-full ${
                systemStatus.scheduler?.enabled ? 'bg-green-500' : 'bg-gray-400'
              }`}></div>
              <span>Scheduler: {systemStatus.scheduler?.enabled ? 'Enabled' : 'Disabled'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`h-2 w-2 rounded-full ${
                systemStatus.scheduler?.isRunning ? 'bg-blue-500 animate-pulse' : 'bg-gray-400'
              }`}></div>
              <span>Status: {systemStatus.scheduler?.isRunning ? 'Running' : 'Idle'}</span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Stocks */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h2 className="text-lg font-medium text-gray-900">ISSI Stocks</h2>
                {/* Search Input */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Cari saham..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      <span className="text-gray-400 hover:text-gray-600 text-sm">✕</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {/* Items per page selector */}
                <select
                  value={pagination.limit}
                  onChange={(e) => setPagination(prev => ({ ...prev, limit: parseInt(e.target.value), page: 1 }))}
                  className="text-sm border border-gray-300 rounded px-2 py-1"
                >
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                  <option value={200}>200 per page</option>
                  <option value={500}>All stocks</option>
                </select>
                <button
                  onClick={() => navigate('/signals')}
                  className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View All
                </button>
              </div>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredQuotes.length === 0 ? (
                <div className="col-span-2 text-center py-8">
                  <Search className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">
                    {searchTerm ? `Tidak ditemukan saham dengan kata kunci "${searchTerm}"` : 'Tidak ada data saham'}
                  </p>
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="text-sm text-blue-600 hover:text-blue-700 mt-2"
                    >
                      Reset pencarian
                    </button>
                  )}
                </div>
              ) : (
                filteredQuotes.map((quote) => (
                  <StockCard
                    key={quote.symbol}
                    ticker={quote.symbol}
                    price={quote.price}
                    change={quote.change}
                    changePercent={quote.changePercent}
                    volume={quote.volume}
                    onClick={() => navigate(`/stock/${quote.symbol}`)}
                  />
                ))
              )}
            </div>
            
            {/* Search Results Info or Pagination Controls */}
            {searchTerm ? (
              filteredQuotes.length > 0 && (
                <div className="mt-6 border-t border-gray-200 pt-4">
                  <div className="text-sm text-gray-500">
                    Menampilkan {filteredQuotes.length} hasil dari pencarian "{searchTerm}"
                  </div>
                </div>
              )
            ) : (
              pagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                  <div className="text-sm text-gray-500">
                    Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} stocks
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                      disabled={!pagination.hasPrev}
                      className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                        let pageNum;
                        if (pagination.totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (pagination.page <= 3) {
                          pageNum = i + 1;
                        } else if (pagination.page >= pagination.totalPages - 2) {
                          pageNum = pagination.totalPages - 4 + i;
                        } else {
                          pageNum = pagination.page - 2 + i;
                        }
                        
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setPagination(prev => ({ ...prev, page: pageNum }))}
                            className={`px-3 py-1 text-sm border rounded ${
                              pagination.page === pageNum 
                                ? 'bg-blue-600 text-white border-blue-600' 
                                : 'border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>
                    
                    <button
                      onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                      disabled={!pagination.hasNext}
                      className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {/* Recent Signals */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Recent Signals</h2>
              <button
                onClick={() => navigate('/signals')}
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
              >
                <Eye className="h-4 w-4 mr-1" />
                View All
              </button>
            </div>
          </div>
          <div className="p-6">
            {signals.length === 0 ? (
              <div className="text-center py-8">
                <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No recent signals</p>
                <p className="text-sm text-gray-400 mt-1">Run a scan to generate new signals</p>
              </div>
            ) : (
              <div className="space-y-4">
                {signals.slice(0, 3).map((signal) => (
                  <SignalCard key={signal.id} signal={signal} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};