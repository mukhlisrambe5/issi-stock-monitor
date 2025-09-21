import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DATABASE_PATH || './data/issi_monitor.db';
const dbDir = path.dirname(dbPath);

// Ensure database directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new sqlite3.Database(dbPath);

// Initialize database schema
export const initializeDatabase = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Risk profiles table
      db.run(`
        CREATE TABLE IF NOT EXISTS risk_profiles (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT UNIQUE NOT NULL,
          parameters TEXT NOT NULL,
          is_active INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Stocks table
      db.run(`
        CREATE TABLE IF NOT EXISTS stocks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ticker TEXT UNIQUE NOT NULL,
          name TEXT,
          sector TEXT,
          is_active INTEGER DEFAULT 1,
          last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Signals table
      db.run(`
        CREATE TABLE IF NOT EXISTS signals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ticker TEXT NOT NULL,
          signal_type TEXT NOT NULL,
          pattern TEXT NOT NULL,
          recommendation TEXT NOT NULL,
          entry_price REAL,
          stop_loss REAL,
          take_profit_min REAL,
          take_profit_max REAL,
          score INTEGER,
          atr_pct REAL,
          cmf REAL,
          obv_slope REAL,
          risk_profile TEXT NOT NULL,
          is_sent INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (ticker) REFERENCES stocks (ticker)
        )
      `);

      // Signal states table (for anti-spam)
      db.run(`
        CREATE TABLE IF NOT EXISTS signal_states (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ticker TEXT UNIQUE NOT NULL,
          last_signal TEXT,
          last_signal_time DATETIME,
          cooldown_until DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (ticker) REFERENCES stocks (ticker)
        )
      `);

      // Price data cache table
      db.run(`
        CREATE TABLE IF NOT EXISTS price_data (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          ticker TEXT NOT NULL,
          date DATE NOT NULL,
          open_price REAL,
          high_price REAL,
          low_price REAL,
          close_price REAL,
          volume INTEGER,
          adj_close REAL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(ticker, date)
        )
      `);

      // Stock quotes table (for real-time data)
      db.run(`
        CREATE TABLE IF NOT EXISTS stock_quotes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          symbol TEXT UNIQUE NOT NULL,
          price REAL,
          change_amount REAL,
          change_percent REAL,
          volume INTEGER,
          market_cap REAL,
          technical_analysis TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Notification logs table
      db.run(`
        CREATE TABLE IF NOT EXISTS notification_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          signal_id INTEGER NOT NULL,
          platform TEXT NOT NULL,
          status TEXT NOT NULL,
          response_data TEXT,
          error_message TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (signal_id) REFERENCES signals (id)
        )
      `, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('Database initialized successfully');
          resolve();
        }
      });
    });
  });
};