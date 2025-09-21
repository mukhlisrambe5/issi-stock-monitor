import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingDown, BarChart3, Filter, AlertTriangle, DollarSign } from 'lucide-react';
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

const LowScoreScreener: React.FC = () => {
  const navigate = useNavigate();
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [maxScore, setMaxScore] = useState(40);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    fetchLowScoreStocks();
  }, [maxScore]);

  const handleStockClick = (symbol: string) => {
    navigate(`/stock/${symbol}`);
  };

  const fetchLowScoreStocks = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/quotes?limit=200');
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

      // Filter stocks with low scores (below maxScore threshold)
      const lowScoreStocks = stocksWithAnalysis.filter((stock: any) => {
        const score = stock.technicalAnalysis?.overallScore || 0;
        return score <= maxScore && score > 0; // Exclude stocks with 0 score (no data)
      });

      // Sort by score ascending (lowest first)
      lowScoreStocks.sort((a, b) => {
        const scoreA = a.technicalAnalysis?.overallScore || 0;
        const scoreB = b.technicalAnalysis?.overallScore || 0;
        return scoreA - scoreB;
      });

      setStocks(lowScoreStocks);
      setCurrentPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Filter stocks based on search term
  const filteredStocks = stocks.filter(stock =>
    stock.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentStocks = filteredStocks.slice(startIndex, startIndex + itemsPerPage);

  // Calculate statistics
  const averageScore = filteredStocks.length > 0 
    ? Math.round(filteredStocks.reduce((sum, stock) => 
        sum + (stock.technicalAnalysis?.overallScore || 0), 0) / filteredStocks.length)
    : 0;

  const lowestScore = filteredStocks.length > 0
    ? Math.min(...filteredStocks.map(stock => stock.technicalAnalysis?.overallScore || 0))
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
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
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center">
                <TrendingDown className="w-8 h-8 text-red-600 mr-3" />
                Value Opportunities
              </h1>
              <p className="text-gray-600">
                Discover undervalued stocks with technical scores ≤{maxScore} - potential buying opportunities
              </p>
            </div>
            
            {/* Score Threshold Control */}
            <div className="mt-4 md:mt-0">
              <div className="bg-white p-4 rounded-lg border border-gray-300 shadow-sm">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Score Threshold
                </label>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min="10"
                    max="50"
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="flex-1"
                  />
                  <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                    ≤{maxScore}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search undervalued stocks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center px-4 py-3 bg-white border border-gray-300 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
              <span className="text-sm font-medium text-gray-700">
                Low Score Alert: ≤{maxScore}
              </span>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center">
                <Filter className="w-5 h-5 text-red-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Total Opportunities</p>
                  <p className="text-2xl font-bold text-gray-900">{filteredStocks.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center">
                <BarChart3 className="w-5 h-5 text-orange-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Average Score</p>
                  <p className="text-2xl font-bold text-gray-900">{averageScore}/100</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center">
                <TrendingDown className="w-5 h-5 text-red-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Lowest Score</p>
                  <p className="text-2xl font-bold text-gray-900">{lowestScore}/100</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center">
                <DollarSign className="w-5 h-5 text-green-500 mr-2" />
                <div>
                  <p className="text-sm text-gray-600">Page</p>
                  <p className="text-2xl font-bold text-gray-900">{currentPage} / {totalPages || 1}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Info Banner */}
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
            <div className="flex">
              <AlertTriangle className="w-5 h-5 text-yellow-400 mr-2" />
              <div>
                <p className="text-sm text-yellow-800">
                  <strong>Investment Notice:</strong> Low technical scores may indicate oversold conditions or fundamental issues. 
                  Always conduct thorough research before investing. Consider these as potential opportunities, not recommendations.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Stock Grid */}
        {currentStocks.length === 0 ? (
          <div className="text-center py-12">
            <TrendingDown className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No undervalued stocks found</h3>
            <p className="text-gray-600">
              {searchTerm 
                ? `No stocks match your search "${searchTerm}" with score ≤${maxScore}`
                : `No stocks found with score ≤${maxScore}. Try increasing the threshold.`
              }
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {currentStocks.map((stock) => (
                <div key={stock.id} className="relative">
                  {/* Score Badge */}
                  <div className="absolute -top-2 -right-2 z-10">
                    <span className="bg-red-100 text-red-800 text-xs font-bold px-2 py-1 rounded-full border border-red-200">
                      {stock.technicalAnalysis?.overallScore || 0}
                    </span>
                  </div>
                  
                  <StockCard 
                    ticker={stock.symbol}
                    price={stock.price}
                    change={stock.change}
                    changePercent={stock.changePercent}
                    volume={stock.volume}
                    latestSignal={stock.technicalAnalysis ? {
                      type: stock.technicalAnalysis.signal === 'BUY' ? 'BUY' : 'SELL',
                      pattern: 'UNDERVALUED',
                      score: stock.technicalAnalysis.overallScore,
                      timestamp: stock.updatedAt
                    } : undefined}
                    onClick={() => handleStockClick(stock.symbol)}
                  />
                </div>
              ))}
            </div>

            {/* Pagination */}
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
                          ? 'bg-red-600 text-white'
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

export default LowScoreScreener;