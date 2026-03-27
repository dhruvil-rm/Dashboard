import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// --- Page Imports ---
import Dashboard from './pages/Dashboard';
import Strategies from './pages/Strategies';
import Login from './pages/Login';
import Orders from './pages/Orders'; 
import OptionChain from './pages/OptionChain';
import Positions from './pages/Positions'; 
import Brokers from './pages/Brokers'; 
import Backtest from './pages/Backtest';
import Support from './pages/Support';
import Settings from './pages/Settings';
import Pricing from './pages/Pricing'; 
import AdminPanel from './pages/AdminPanel';

// --- Component Imports ---
import MarketTicker from './components/MarketTicker'; 

// --- Layout Component (To show Ticker only on internal pages) ---
const Layout = ({ children }) => {
  const location = useLocation();
  const isLoginPage = location.pathname === '/';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Show Ticker ONLY if NOT on Login Page */}
      {!isLoginPage && <MarketTicker />}
      
      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
};

// --- Protected Route ---
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem('isAuthenticated');
  if (!isAuthenticated) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>; // Wrap protected pages in Layout
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Route (No Ticker) */}
        <Route path="/" element={<Login />} />

        {/* Protected Routes (Has Ticker via Layout) */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/strategies" element={<ProtectedRoute><Strategies /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
        <Route path="/option-chain" element={<ProtectedRoute><OptionChain /></ProtectedRoute>} />
        <Route path="/positions" element={<ProtectedRoute><Positions /></ProtectedRoute>} />
        <Route path="/brokers" element={<ProtectedRoute><Brokers /></ProtectedRoute>} />
        <Route path="/backtest" element={<ProtectedRoute><Backtest /></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/pricing" element={<ProtectedRoute><Pricing /></ProtectedRoute>} />
        <Route path="/admin-control" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;