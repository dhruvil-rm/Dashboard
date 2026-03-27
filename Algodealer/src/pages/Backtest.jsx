import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import '../App.css';
import { Play, Calendar, BarChart2, TrendingUp, AlertTriangle, Download, Activity, Layers, List, CheckCircle, HelpCircle } from 'lucide-react';

const Backtest = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [progress, setProgress] = useState(0);
  const [signals, setSignals] = useState([]); 
  
  // ✅ NEW: State for Real Backend Metrics
  const [metrics, setMetrics] = useState({
    total: 0,
    winRate: 0,
    totalReturn: 0
  });

  // Fetch Signals and Metrics from Database
  const fetchSignals = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/get-signals');
      if (res.data.success) {
        setSignals(res.data.data);
        // ✅ NEW: Setting real metrics from backend
        if (res.data.metrics) {
          setMetrics(res.data.metrics);
        }
      }
    } catch (error) {
      console.error("Error fetching signals for backtest", error);
    }
  };

  const handleRunBacktest = () => {
    setIsRunning(true);
    setShowResults(false);
    setProgress(0);

    // Fetch real data
    fetchSignals();

    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 20);
      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(interval);
        setTimeout(() => {
          setIsRunning(false);
          setShowResults(true);
        }, 500);
      }
      setProgress(currentProgress);
    }, 300);
  };

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        
        <h2 style={{ marginBottom: '10px' }}>Strategy Backtester</h2>
        <p style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '30px' }}>
          Analyze historical signals from your database to validate strategy performance.
        </p>

        {/* --- 1. CONFIGURATION PANEL --- */}
        <div className="glass-card" style={{ marginBottom: '25px' }}>
           <h3 style={{ margin: '0 0 15px 0', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
             <Layers size={18} color="#3b82f6" /> Configuration
           </h3>
           
           <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div>
                 <label style={{ display: 'block', color: '#a1a1aa', fontSize: '13px', marginBottom: '8px' }}>Select Strategy</label>
                 <select className="glass-input" style={{ width: '100%' }}>
                    <option>All Database Signals</option>
                    <option>BankNifty Scalper</option>
                 </select>
              </div>

              <div>
                 <label style={{ display: 'block', color: '#a1a1aa', fontSize: '13px', marginBottom: '8px' }}>Instrument</label>
                 <select className="glass-input" style={{ width: '100%' }}>
                    <option>NIFTY / BANKNIFTY</option>
                 </select>
              </div>

              <div>
                 <label style={{ display: 'block', color: '#a1a1aa', fontSize: '13px', marginBottom: '8px' }}>Initial Capital</label>
                 {/* ✅ RUPEE SYMBOL ADDED */}
                 <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#fff' }}>₹</span>
                    <input type="text" defaultValue="1,00,000" className="glass-input" style={{ width: '100%', paddingLeft: '30px' }} />
                 </div>
              </div>
           </div>

           <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={handleRunBacktest} disabled={isRunning} className="btn" style={{ background: isRunning ? '#333' : '#3b82f6', color: 'white', padding: '12px 30px' }}>
                {isRunning ? `Analyzing Signals... ${progress}%` : <><Play size={18} /> Run Backtest</>}
              </button>
           </div>
           
           {isRunning && (
             <div style={{ width: '100%', height: '4px', background: '#333', marginTop: '15px', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{ width: `${progress}%`, height: '100%', background: '#10b981', transition: 'width 0.3s ease' }}></div>
             </div>
           )}
        </div>

        {/* --- 2. RESULTS SECTION --- */}
        {showResults && (
           <div className="animate-fade-in">
              <div className="stats-grid" style={{ marginBottom: '25px' }}>
                 <div className="glass-card" style={{ textAlign: 'center' }}>
                    <p style={{ color: '#a1a1aa', fontSize: '12px' }}>Total Realized Return</p>
                    {/* ✅ REAL RETURN FROM BACKEND */}
                    <h2 style={{ color: metrics.totalReturn >= 0 ? '#10b981' : '#ef4444', margin: '5px 0' }}>
                        {metrics.totalReturn >= 0 ? '+' : ''}₹{metrics.totalReturn}
                    </h2>
                    <span style={{ fontSize: '11px', color: '#666' }}>Based on {metrics.total} Signals</span>
                 </div>
                 <div className="glass-card" style={{ textAlign: 'center' }}>
                    <p style={{ color: '#a1a1aa', fontSize: '12px' }}>Win Rate (Accuracy)</p>
                    {/* ✅ REAL WIN RATE FROM BACKEND */}
                    <h2 style={{ color: '#3b82f6', margin: '5px 0' }}>{metrics.winRate}%</h2>
                    <span style={{ fontSize: '11px', color: '#666' }}>Successful Executions</span>
                 </div>
              </div>

              {/* SIGNAL EXECUTION LOGS TABLE */}
              <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <List size={18} color="#8b5cf6" /> Real-Time Signal Logs
                    </h4>
                    <span style={{ fontSize: '11px', color: '#666' }}>Fetched from: signals_table</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: 'rgba(255,255,255,0.02)', color: '#a1a1aa' }}>
                                <th style={{ padding: '12px 20px' }}>Date & Time</th>
                                <th style={{ padding: '12px 20px' }}>Strategy</th>
                                <th style={{ padding: '12px 20px' }}>Symbol</th>
                                <th style={{ padding: '12px 20px' }}>Type</th>
                                <th style={{ padding: '12px 20px' }}>Strike/Exp</th>
                                <th style={{ padding: '12px 20px' }}>Dist.</th>
                                <th style={{ padding: '12px 20px' }}>Price</th>
                                <th style={{ padding: '12px 20px' }}>Execution</th>
                            </tr>
                        </thead>
                        <tbody>
                            {signals.length > 0 ? signals.map((sig) => (
                                <tr key={sig.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                    <td style={{ padding: '12px 20px', color: '#ccc' }}>
                                        {new Date(sig.signal_date).toLocaleDateString()} {new Date(sig.signal_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </td>
                                    <td style={{ padding: '12px 20px', fontWeight: 'bold' }}>{sig.strategy}</td>
                                    <td style={{ padding: '12px 20px' }}>{sig.symbol}</td>
                                    <td style={{ padding: '12px 20px' }}>
                                        <span style={{ 
                                            color: sig.signal_type === 'BUY' ? '#10b981' : '#ef4444', 
                                            fontWeight: 'bold',
                                            background: sig.signal_type === 'BUY' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            padding: '2px 8px',
                                            borderRadius: '4px'
                                        }}>
                                            {sig.signal_type}
                                        </span>
                                    </td>
                                    <td style={{ padding: '12px 20px' }}>
                                        <div style={{ fontWeight: '500' }}>{sig.strike} {sig.option_type}</div>
                                        <div style={{ fontSize: '10px', color: '#666' }}>Exp: {sig.expiry}</div>
                                    </td>
                                    <td style={{ padding: '12px 20px', color: '#a1a1aa' }}>{sig.distance} pts</td>
                                    <td style={{ padding: '12px 20px', fontWeight: 'bold' }}>₹{sig.signal_price}</td>
                                    <td style={{ padding: '12px 20px' }}>
                                        {sig.is_processed ? (
                                            <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                <CheckCircle size={14} /> Processed
                                            </span>
                                        ) : (
                                            <span style={{ color: '#eab308', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                <HelpCircle size={14} /> Pending
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="8" style={{ padding: '30px', textAlign: 'center', color: '#666' }}>No signals found in database.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
              </div>
           </div>
        )}
      </main>
    </div>
  );
};

export default Backtest;