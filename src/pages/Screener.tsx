import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingUp, TrendingDown, BarChart3, Filter } from 'lucide-react';
import { StockCard } from '../components/StockCard';

interface StockQuote {
  id: number;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  updatedAt: string;
  technicalAnalysis?: {
    trendScore: number;
    volatilityScore: number;
    volumeScore: number;
    momentumScore: number;
    overallScore: number;
    signal: string;
    indicators: {
      ma20: number;
      ma50: number;
      rsi: number;
      macd: number;
      cmf: number;
      atr: number;
      obvSlope: number;
      volumeSpike: boolean;
    };
  };
}

interface ScreenerFilters {
  scoreType: 'high' | 'low';
  minScore: number;
  maxScore: number;
}

const Screener: React.FC = () => {
  const navigate = useNavigate();
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<ScreenerFilters>({
    scoreType: 'high',
    minScore: 70,
    maxScore: 100
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    fetchScreenedStocks();
  }, [filters]);

  const handleStockClick = (symbol: string) => {
    navigate(`/stock/${symbol}`);
  };

  const fetchScreenedStocks = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/quotes?limit=100');
      if (!response.ok) {
        throw new Error(`Failed to fetch quotes: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      const allStocks = data.data || [];

      // Fetch real technical analysis for each stock
      const stocksWithAnalysis = await Promise.all(
        allStocks.map(async (stock: any) => {
          try {
            // Get real technical analysis from API
            const analysisResponse = await fetch(`/api/analysis/${stock.symbol}?period=3mo`);
            let technicalAnalysis = null;
            
            if (analysisResponse.ok) {
              const analysisData = await analysisResponse.json();
              technicalAnalysis = {
                trendScore: analysisData.analysis?.scores?.trendScore || 0,
                volatilityScore: analysisData.analysis?.scores?.volatilityScore || 0,
                volumeScore: analysisData.analysis?.scores?.volumeScore || 0,
                momentumScore: analysisData.analysis?.scores?.momentumScore || 0,
                overallScore: analysisData.analysis?.overallScore || 0,
                signal: analysisData.analysis?.overallScore > 60 ? 'BUY' : 
                        analysisData.analysis?.overallScore < 40 ? 'SELL' : 'HOLD',
                indicators: {
                  ma20: analysisData.analysis?.currentValues?.ma20 || 0,
                  ma50: analysisData.analysis?.currentValues?.ma50 || 0,
                  rsi: 50, // Default RSI if not available
                  macd: 0, // Default MACD if not available
                  cmf: analysisData.analysis?.currentValues?.cmf || 0,
                  atr: analysisData.analysis?.currentValues?.atr || 0,
                  obvSlope: analysisData.analysis?.currentValues?.obvSlope || 0,
                  volumeSpike: analysisData.analysis?.currentValues?.isVolumeSpike || false
                }
              };
            }
            
            return {
              ...stock,
              technicalAnalysis
            };
          } catch (error) {
            console.warn(`Failed to fetch analysis for ${stock.symbol}:`, error);
            // Return stock without technical analysis if API fails
            return {
              ...stock,
              technicalAnalysis: null
            };
          }
        })
      );

      const filteredStocks = stocksWithAnalysis.filter((stock: any) => {
        const score = stock.technicalAnalysis?.overallScore || 0;
        return filters.scoreType === 'high' 
          ? score >= filters.minScore 
          : score <= filters.maxScore;
      });

      setStocks(filteredStocks);
      setCurrentPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const toggleScoreType = () => {
    const newType = filters.scoreType === 'high' ? 'low' : 'high';
    setFilters({
      scoreType: newType,
      minScore: newType === 'high' ? 70 : 0,
      maxScore: newType === 'high' ? 100 : 40
    });
  };

  const filteredStocks = stocks.filter(stock =>
    stock.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentStocks = filteredStocks.slice(startIndex, startIndex + itemsPerPage);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <p className="text-red-800">Error: {error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Stock Screener</h1>
              <p className="text-gray-600">
                Discover stocks with {filters.scoreType === 'high' ? 'high performance' : 'potential opportunities'} 
                {' '}(Score {filters.scoreType === 'high' ? '≥70' : '≤40'})
              </p>
            </div>
            
            <div className="mt-4 md:mt-0">
              <button
                onClick={toggleScoreType}
                className={`inline-flex items-center px-6 py-3 rounded-lg font-medium transition-colors ${
                  filters.scoreType === 'high'
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-red-600 text-white hover:bg-red-700'
                }`}
              >
                {filters.scoreType === 'high' ? (
                  <>
                    <TrendingUp className="w-5 h-5 mr-2" />
                    High Performers
                  </>
                ) : (
                  <>
                    <TrendingDown className="w-5 h-5 mr-2" />
                    Value Opportunities
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search stocks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center px-4 py-3 bg-white border border-gray-300 rounded-lg">
              <BarChart3 className="w-5 h-5 text-gray-500 mr-2" />
              <span className="text-sm font-medium text-gray-700">
                Score: {filters.minScore} - {filters.maxScore}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="flex items-center">
                <Filter className="w-5 h-5 text-blue-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Total Filtered</p>
                  <p className="text-2xl font-bold text-gray-900">{filteredStocks.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="flex items-center">
                <BarChart3 className="w-5 h-5 text-green-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Average Score</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {filteredStocks.length > 0 
                      ? Math.round(filteredStocks.reduce((sum, stock) => 
                          sum + (stock.technicalAnalysis?.overallScore || 0), 0) / filteredStocks.length)
                      : 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="flex items-center">
                <TrendingUp className="w-5 h-5 text-purple-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Page</p>
                  <p className="text-2xl font-bold text-gray-900">{currentPage} / {totalPages}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {currentStocks.length === 0 ? (
          <div className="text-center py-12">
            <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No stocks found</h3>
            <p className="text-gray-600">
              {searchTerm 
                ? `No stocks match your search "${searchTerm}"`
                : `No stocks found with score ${filters.scoreType === 'high' ? '≥70' : '≤40'}`
              }
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {currentStocks.map((stock) => (
                <StockCard 
                  key={stock.id} 
                  ticker={stock.symbol}
                  price={stock.price}
                  change={stock.change}
                  changePercent={stock.changePercent}
                  volume={stock.volume}
                  latestSignal={stock.technicalAnalysis ? {
                    type: stock.technicalAnalysis.signal === 'BUY' ? 'BUY' : 'SELL',
                    pattern: 'TECHNICAL_ANALYSIS',
                    score: stock.technicalAnalysis.overallScore,
                    timestamp: stock.updatedAt
                  } : undefined}
                  onClick={() => handleStockClick(stock.symbol)}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 rounded-md bg-white border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pageNum = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`px-3 py-2 rounded-md text-sm font-medium ${
                        currentPage === pageNum
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 rounded-md bg-white border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Screener;