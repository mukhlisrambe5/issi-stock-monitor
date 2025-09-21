import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Bell, 
  RefreshCw, 
  Save, 
  Check, 
  AlertTriangle,
  Settings,
  MessageSquare,
  Send,
  Clock,
  Activity
} from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

interface RiskProfile {
  name: string;
  params: {
    ATR_PCT_MAX: number;
    CMF_MIN: number;
    CMF_MIN_NEG: number;
    SPIKE_PCT: number;
    DIST_DAYS: number;
    REACC_WIN: number;
    OBV_SLOPE_POS_BARS: number;
    OBV_SLOPE_NEG_BARS: number;
    NEAR_MA20_PCT: number;
    SELL_VOL_MULT: number;
    SL_PCT: number;
    TP_PCT_MIN: number;
    TP_PCT_MAX: number;
    COOL_DOWN_BARS: number;
    REQUIRE_CLOSE_GE_MA50_ON_BUY_B: boolean;
  };
}

export const Configuration: React.FC = () => {
  const [activeProfile, setActiveProfile] = useState<RiskProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<Record<string, any>>({});
  const [systemStatus, setSystemStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingNotifications, setTestingNotifications] = useState(false);
  const [notificationResults, setNotificationResults] = useState<any[]>([]);

  useEffect(() => {
    fetchConfiguration();
  }, []);

  const fetchConfiguration = async () => {
    try {
      setLoading(true);
      const [profileRes, allProfilesRes, statusRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/risk-profiles/active`),
        axios.get(`${API_BASE_URL}/risk-profiles`),
        axios.get(`${API_BASE_URL}/status`)
      ]);

      setActiveProfile(profileRes.data);
      setAllProfiles(allProfilesRes.data);
      setSystemStatus(statusRes.data);
    } catch (error) {
      console.error('Error fetching configuration:', error);
    } finally {
      setLoading(false);
    }
  };

  const changeRiskProfile = async (profileName: string) => {
    try {
      setSaving(true);
      await axios.post(`${API_BASE_URL}/risk-profiles/${profileName}/activate`);
      await fetchConfiguration(); // Refresh data
    } catch (error) {
      console.error('Error changing risk profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const testNotifications = async () => {
    try {
      setTestingNotifications(true);
      const response = await axios.post(`${API_BASE_URL}/test-notifications`);
      setNotificationResults(response.data.results);
    } catch (error) {
      console.error('Error testing notifications:', error);
      setNotificationResults([]);
    } finally {
      setTestingNotifications(false);
    }
  };

  const getRiskProfileDescription = (profileName: string) => {
    switch (profileName.toLowerCase()) {
      case 'ketat':
        return 'Conservative approach with stricter conditions and lower risk tolerance. Requires higher confirmation signals and smaller position sizes.';
      case 'standar':
        return 'Balanced approach with moderate risk tolerance. Good balance between signal frequency and accuracy.';
      case 'agresif':
        return 'Aggressive approach with looser conditions and higher risk tolerance. More frequent signals but potentially higher volatility.';
      default:
        return 'Risk profile description not available.';
    }
  };

  const getProfileColor = (profileName: string) => {
    switch (profileName.toLowerCase()) {
      case 'ketat': return 'border-blue-200 bg-blue-50';
      case 'standar': return 'border-purple-200 bg-purple-50';
      case 'agresif': return 'border-orange-200 bg-orange-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const getProfileBadgeColor = (profileName: string) => {
    switch (profileName.toLowerCase()) {
      case 'ketat': return 'bg-blue-100 text-blue-800';
      case 'standar': return 'bg-purple-100 text-purple-800';
      case 'agresif': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Loading configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configuration</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage risk profiles, notifications, and system settings
          </p>
        </div>
        
        <button
          onClick={fetchConfiguration}
          disabled={loading}
          className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk Profile Selection */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center space-x-2 mb-6">
            <Shield className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-medium text-gray-900">Risk Profile</h2>
            {activeProfile && (
              <span className={`px-2 py-1 rounded text-xs font-medium ${getProfileBadgeColor(activeProfile.name)}`}>
                Active: {activeProfile.name}
              </span>
            )}
          </div>

          <div className="space-y-4">
            {Object.entries(allProfiles).map(([profileName, params]) => (
              <div 
                key={profileName}
                className={`rounded-lg border-2 p-4 transition-colors duration-200 ${
                  activeProfile?.name === profileName 
                    ? `${getProfileColor(profileName)} border-opacity-100` 
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{profileName}</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {getRiskProfileDescription(profileName)}
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {activeProfile?.name === profileName && (
                      <Check className="h-5 w-5 text-green-600" />
                    )}
                    <button
                      onClick={() => changeRiskProfile(profileName)}
                      disabled={saving || activeProfile?.name === profileName}
                      className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                        activeProfile?.name === profileName
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-400'
                      }`}
                    >
                      {saving ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : activeProfile?.name === profileName ? (
                        'Active'
                      ) : (
                        'Activate'
                      )}
                    </button>
                  </div>
                </div>

                {/* Key Parameters */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">ATR Max:</span>
                    <span className="ml-2 font-medium">{params.ATR_PCT_MAX}%</span>
                  </div>
                  <div>
                    <span className="text-gray-500">CMF Min:</span>
                    <span className="ml-2 font-medium">{params.CMF_MIN.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Stop Loss:</span>
                    <span className="ml-2 font-medium">{params.SL_PCT}%</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Take Profit:</span>
                    <span className="ml-2 font-medium">{params.TP_PCT_MIN}-{params.TP_PCT_MAX}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Detailed Parameters */}
          {activeProfile && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-md font-medium text-gray-900 mb-4">Detailed Parameters</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                {Object.entries(activeProfile.params).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 rounded p-3">
                    <span className="text-gray-600 block">{key.replace(/_/g, ' ')}</span>
                    <span className="font-mono font-medium">
                      {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* System Status & Notifications */}
        <div className="space-y-6">
          {/* System Status */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Activity className="h-5 w-5 text-green-600" />
              <h2 className="text-lg font-medium text-gray-900">System Status</h2>
            </div>

            {systemStatus && (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Server:</span>
                  <div className="flex items-center space-x-2">
                    <div className={`h-2 w-2 rounded-full ${
                      systemStatus.server === 'running' ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                    <span className="font-medium capitalize">{systemStatus.server}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Scheduler:</span>
                  <div className="flex items-center space-x-2">
                    <div className={`h-2 w-2 rounded-full ${
                      systemStatus.scheduler?.enabled ? 'bg-green-500' : 'bg-gray-400'
                    }`}></div>
                    <span className="font-medium">
                      {systemStatus.scheduler?.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Status:</span>
                  <div className="flex items-center space-x-2">
                    <div className={`h-2 w-2 rounded-full ${
                      systemStatus.scheduler?.isRunning ? 'bg-blue-500 animate-pulse' : 'bg-gray-400'
                    }`}></div>
                    <span className="font-medium">
                      {systemStatus.scheduler?.isRunning ? 'Running' : 'Idle'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <Clock className="h-4 w-4" />
                    <span>Last updated: {new Date(systemStatus.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center space-x-2 mb-4">
              <Bell className="h-5 w-5 text-orange-600" />
              <h2 className="text-lg font-medium text-gray-900">Notifications</h2>
            </div>

            <div className="space-y-4">
              <div className="text-sm text-gray-600">
                <p className="mb-2">Test notification delivery to configured channels:</p>
                <ul className="space-y-1 text-xs">
                  <li className="flex items-center space-x-2">
                    <MessageSquare className="h-4 w-4 text-blue-500" />
                    <span>Telegram Bot</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <Send className="h-4 w-4 text-green-500" />
                    <span>WhatsApp Cloud API</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={testNotifications}
                disabled={testingNotifications}
                className="w-full inline-flex items-center justify-center px-4 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 disabled:bg-orange-400 transition-colors duration-200"
              >
                {testingNotifications ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                {testingNotifications ? 'Testing...' : 'Test Notifications'}
              </button>

              {/* Notification Results */}
              {notificationResults.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="text-sm font-medium text-gray-900">Test Results:</h4>
                  {notificationResults.map((result, index) => (
                    <div 
                      key={index}
                      className={`flex items-center justify-between p-2 rounded text-xs ${
                        result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      <span className="capitalize font-medium">{result.platform}</span>
                      <div className="flex items-center space-x-1">
                        {result.success ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" />
                        )}
                        <span>{result.success ? 'Success' : 'Failed'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};