import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Signals } from './pages/Signals';
import { Configuration } from './pages/Configuration';
import { StockDetail } from './pages/StockDetail';
import Screener from './pages/Screener';
import LowScoreScreener from './pages/LowScoreScreener';

function App() {
  return (
    <Router 
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/signals" element={<Signals />} />
          <Route path="/screener" element={<Screener />} />
          <Route path="/value-opportunities" element={<LowScoreScreener />} />
          <Route path="/configuration" element={<Configuration />} />
          <Route path="/stock/:ticker" element={<StockDetail />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;