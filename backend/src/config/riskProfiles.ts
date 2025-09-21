export interface RiskProfileParams {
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
}

export const RISK_PROFILES: Record<string, RiskProfileParams> = {
  KETAT: {
    ATR_PCT_MAX: 2.5,
    CMF_MIN: 0.05,
    CMF_MIN_NEG: -0.10,
    SPIKE_PCT: 6,
    DIST_DAYS: 2,
    REACC_WIN: 3,
    OBV_SLOPE_POS_BARS: 3,
    OBV_SLOPE_NEG_BARS: 3,
    NEAR_MA20_PCT: 1.5,
    SELL_VOL_MULT: 1.8,
    SL_PCT: 3,
    TP_PCT_MIN: 5,
    TP_PCT_MAX: 10,
    COOL_DOWN_BARS: 2,
    REQUIRE_CLOSE_GE_MA50_ON_BUY_B: true
  },
  STANDAR: {
    ATR_PCT_MAX: 3.0,
    CMF_MIN: 0.03,
    CMF_MIN_NEG: -0.07,
    SPIKE_PCT: 5,
    DIST_DAYS: 2,
    REACC_WIN: 3,
    OBV_SLOPE_POS_BARS: 2,
    OBV_SLOPE_NEG_BARS: 2,
    NEAR_MA20_PCT: 2.0,
    SELL_VOL_MULT: 1.6,
    SL_PCT: 4,
    TP_PCT_MIN: 5,
    TP_PCT_MAX: 12,
    COOL_DOWN_BARS: 2,
    REQUIRE_CLOSE_GE_MA50_ON_BUY_B: false
  },
  AGRESIF: {
    ATR_PCT_MAX: 6.0,
    CMF_MIN: 0.02,
    CMF_MIN_NEG: -0.05,
    SPIKE_PCT: 4,
    DIST_DAYS: 1,
    REACC_WIN: 4,
    OBV_SLOPE_POS_BARS: 1,
    OBV_SLOPE_NEG_BARS: 1,
    NEAR_MA20_PCT: 2.5,
    SELL_VOL_MULT: 1.4,
    SL_PCT: 5,
    TP_PCT_MIN: 6,
    TP_PCT_MAX: 15,
    COOL_DOWN_BARS: 1,
    REQUIRE_CLOSE_GE_MA50_ON_BUY_B: false
  },
  VOLATIL: {
    ATR_PCT_MAX: 10.0,
    CMF_MIN: 0.005,
    CMF_MIN_NEG: -0.03,
    SPIKE_PCT: 3,
    DIST_DAYS: 1,
    REACC_WIN: 4,
    OBV_SLOPE_POS_BARS: 1,
    OBV_SLOPE_NEG_BARS: 1,
    NEAR_MA20_PCT: 3.0,
    SELL_VOL_MULT: 1.2,
    SL_PCT: 6,
    TP_PCT_MIN: 8,
    TP_PCT_MAX: 20,
    COOL_DOWN_BARS: 1,
    REQUIRE_CLOSE_GE_MA50_ON_BUY_B: false
  }
};

export const getActiveRiskProfile = (): Promise<{ name: string; params: RiskProfileParams }> => {
  return new Promise((resolve, reject) => {
    const { db } = require('./database');
    
    db.get(
      'SELECT name, parameters FROM risk_profiles WHERE is_active = 1',
      (err: Error, row: any) => {
        if (err) {
          reject(err);
          return;
        }
        
        if (row) {
          resolve({
            name: row.name,
            params: JSON.parse(row.parameters)
          });
        } else {
          // Return default profile if none is active
          const defaultProfile = process.env.DEFAULT_RISK_PROFILE || 'KETAT';
          resolve({
            name: defaultProfile,
            params: RISK_PROFILES[defaultProfile]
          });
        }
      }
    );
  });
};