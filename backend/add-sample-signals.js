import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sample signals untuk testing
const sampleSignals = [
  {
    ticker: "BBCA.JK",
    signal_type: "BUY",
    pattern: "Akumulasi + Sideways",
    recommendation: "BUY",
    entry_price: 10200,
    stop_loss: 9690,
    take_profit_min: 10710,
    take_profit_max: 11220,
    score: 85,
    atr_pct: 2.3,
    cmf: 0.15,
    obv_slope: 12.5,
    risk_profile: "KETAT",
    is_sent: 1,
    created_at: new Date().toISOString(),
  },
  {
    ticker: "BMRI.JK",
    signal_type: "BUY",
    pattern: "Shakeout",
    recommendation: "BUY",
    entry_price: 5275,
    stop_loss: 5012,
    take_profit_min: 5538,
    take_profit_max: 5801,
    score: 78,
    atr_pct: 3.1,
    cmf: 0.08,
    obv_slope: 8.2,
    risk_profile: "STANDAR",
    is_sent: 1,
    created_at: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
  },
  {
    ticker: "ASII.JK",
    signal_type: "SELL",
    pattern: "Distribusi Panjang + Stagnan",
    recommendation: "SELL",
    entry_price: 4580,
    stop_loss: 4807,
    take_profit_min: 4353,
    take_profit_max: 4126,
    score: 32,
    atr_pct: 4.2,
    cmf: -0.12,
    obv_slope: -15.8,
    risk_profile: "AGRESIF",
    is_sent: 1,
    created_at: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
  },
  {
    ticker: "TLKM.JK",
    signal_type: "BUY",
    pattern: "Akumulasi + Sideways",
    recommendation: "BUY",
    entry_price: 3540,
    stop_loss: 3363,
    take_profit_min: 3717,
    take_profit_max: 3894,
    score: 82,
    atr_pct: 2.8,
    cmf: 0.22,
    obv_slope: 18.7,
    risk_profile: "KETAT",
    is_sent: 1,
    created_at: new Date(Date.now() - 1800000).toISOString(), // 30 minutes ago
  },
  {
    ticker: "UNVR.JK",
    signal_type: "SELL",
    pattern: "Breakdown + Tekanan Jual",
    recommendation: "SELL",
    entry_price: 2630,
    stop_loss: 2762,
    take_profit_min: 2498,
    take_profit_max: 2366,
    score: 28,
    atr_pct: 3.5,
    cmf: -0.18,
    obv_slope: -22.3,
    risk_profile: "STANDAR",
    is_sent: 1,
    created_at: new Date(Date.now() - 5400000).toISOString(), // 1.5 hours ago
  },
];

const dbPath = path.join(__dirname, "..", "data", "issi_monitor.db");
const db = new sqlite3.verbose().Database(dbPath);

console.log("Adding sample signals to database...");

const insertSignal = (signal) => {
  return new Promise((resolve, reject) => {
    const query = `
      INSERT INTO signals (
        ticker, signal_type, pattern, recommendation, entry_price,
        stop_loss, take_profit_min, take_profit_max, score,
        atr_pct, cmf, obv_slope, risk_profile, is_sent, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      query,
      [
        signal.ticker,
        signal.signal_type,
        signal.pattern,
        signal.recommendation,
        signal.entry_price,
        signal.stop_loss,
        signal.take_profit_min,
        signal.take_profit_max,
        signal.score,
        signal.atr_pct,
        signal.cmf,
        signal.obv_slope,
        signal.risk_profile,
        signal.is_sent,
        signal.created_at,
      ],
      function (err) {
        if (err) {
          console.error("Error inserting signal:", err);
          reject(err);
        } else {
          console.log(
            `✓ Added signal for ${signal.ticker} (${signal.signal_type}) with ID: ${this.lastID}`
          );
          resolve(this.lastID);
        }
      }
    );
  });
};

async function addSampleSignals() {
  try {
    // First, clear existing signals
    await new Promise((resolve, reject) => {
      db.run("DELETE FROM signals", (err) => {
        if (err) {
          console.error("Error clearing signals:", err);
          reject(err);
        } else {
          console.log("Cleared existing signals");
          resolve();
        }
      });
    });

    // Add sample signals
    for (const signal of sampleSignals) {
      await insertSignal(signal);
    }

    // Check total count
    const count = await new Promise((resolve, reject) => {
      db.get("SELECT COUNT(*) as count FROM signals", (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row.count);
        }
      });
    });

    console.log(`\n🎉 Successfully added ${count} sample signals to database!`);
    console.log(
      "\nNow you can view signals in the Signals page of your application."
    );
  } catch (error) {
    console.error("Error adding sample signals:", error);
  } finally {
    db.close();
  }
}

addSampleSignals();
