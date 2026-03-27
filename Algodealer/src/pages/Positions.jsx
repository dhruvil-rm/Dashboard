import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import PositionsTable from '../components/PositionsTable'; 
import '../App.css';
import { Briefcase, PieChart, TrendingUp, AlertTriangle, Cpu, Clock, Zap, Package } from 'lucide-react';

const Positions = () => {
  const [activeTab, setActiveTab] = useState('positions');
  const [algoPositions, setAlgoPositions] = useState([]);
  const [algoHoldings, setAlgoHoldings] = useState([]); // State for stocks from DB
  const [loading, setLoading] = useState(true);

  // Fetch data from the Custom MySQL Table
  const fetchPortfolioData = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/get-algo-positions');
      if (res.data.success) {
        const allData = res.data.data;
        
        // Logic: If sell_price is null/empty, it's an active Holding
        const holdingsData = allData.filter(item => !item.sell_price || item.sell_price === 0);
        
        // Logic: If it has a sell_price, it was a Day Position/Closed trade
        const positionsData = allData.filter(item => item.sell_price > 0);

        setAlgoHoldings(holdingsData);
        setAlgoPositions(positionsData);
      }
    } catch (error) {
      console.error("Failed to fetch portfolio data from database");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolioData();
    const interval = setInterval(fetchPortfolioData, 10000); // Auto refresh every 10s
    return () => clearInterval(interval);
  }, []);

  // Calculate Total Unrealized P&L for Holdings
  const totalHoldingsPnL = algoHoldings.reduce((acc, curr) => acc + (curr.unrealized_pnl || 0), 0);

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        
        {/* Header Section */}
        <div className="flex-row">
           <div>
              <h2 style={{ margin: 0 }}>Portfolio Manager</h2>
              <p style={{ color: '#a1a1aa', fontSize: '14px', marginTop: '5px' }}>
                Track your active algo trades and equity holdings.
              </p>
           </div>
           
           <div className="glass-card" style={{ padding: '10px 20px', display: 'flex', gap: '20px', alignItems: 'center' }}>
              <div>
                <p style={{ margin: 0, fontSize: '11px', color: '#a1a1aa' }}>Total Unrealized P&L</p>
                <h3 style={{ margin: 0, color: totalHoldingsPnL >= 0 ? '#10b981' : '#ef4444' }}>
                    {totalHoldingsPnL >= 0 ? '+' : ''}₹{totalHoldingsPnL.toLocaleString()}
                </h3>
              </div>
           </div>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
           <div onClick={() => setActiveTab('positions')} style={{ padding: '10px 0', cursor: 'pointer', color: activeTab === 'positions' ? '#3b82f6' : '#a1a1aa', borderBottom: activeTab === 'positions' ? '2px solid #3b82f6' : '2px solid transparent', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
             <Briefcase size={18} /> Day Positions
           </div>
           <div onClick={() => setActiveTab('holdings')} style={{ padding: '10px 0', cursor: 'pointer', color: activeTab === 'holdings' ? '#8b5cf6' : '#a1a1aa', borderBottom: activeTab === 'holdings' ? '2px solid #8b5cf6' : '2px solid transparent', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
             <PieChart size={18} /> Algo Holdings
           </div>
        </div>

        {/* TAB 1: Day Positions (Closed/Intraday Trades) */}
        {activeTab === 'positions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            <div>
                <h3 style={{ fontSize: '15px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', color: '#3b82f6' }}>
                    <Cpu size={18} /> Closed Algo Trades
                </h3>
                <div className="glass-card" style={{ padding: 0, overflowX: 'auto' }}>
                    <div style={{ minWidth: '800px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 1fr 1fr 1fr 1fr', padding: '12px 20px', background: 'rgba(59, 130, 246, 0.05)', color: '#a1a1aa', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                            <div>Instrument & Strategy</div>
                            <div>Entry Time</div>
                            <div>Qty</div>
                            <div>Buy Price</div>
                            <div>Sell Price</div>
                            <div style={{ textAlign: 'right' }}>Realized P&L</div>
                        </div>

                        {loading ? (
                            <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>Syncing with Database...</div>
                        ) : algoPositions.length === 0 ? (
                            <div style={{ padding: '30px', textAlign: 'center', color: '#666' }}>No closed algo trades for today.</div>
                        ) : (
                            algoPositions.map((pos) => (
                                <div key={pos.id} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 1fr 1fr 1fr 1fr', padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ fontWeight: 'bold', color: '#fff' }}>{pos.symbol}</div>
                                        <div style={{ fontSize: '10px', color: '#3b82f6', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Zap size={10} /> {pos.strategy}
                                        </div>
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#a1a1aa' }}>
                                        {new Date(pos.entry_time).toLocaleTimeString()}
                                    </div>
                                    <div style={{ color: '#fff' }}>{pos.quantity}</div>
                                    <div style={{ color: '#a1a1aa' }}>₹{pos.buy_price.toFixed(2)}</div>
                                    <div style={{ color: '#a1a1aa' }}>₹{pos.sell_price.toFixed(2)}</div>
                                    <div style={{ textAlign: 'right', fontWeight: 'bold', color: pos.realized_pnl >= 0 ? '#10b981' : '#ef4444' }}>
                                        {pos.realized_pnl >= 0 ? '+' : ''}₹{pos.realized_pnl?.toLocaleString()}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <div>
                <h3 style={{ fontSize: '15px', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', color: '#a1a1aa' }}>
                    <Briefcase size={18} /> Broker Live Terminals
                </h3>
                <PositionsTable />
            </div>
          </div>
        )}

        {/* TAB 2: Algo Holdings (Open Positions from DB) */}
        {activeTab === 'holdings' && (
          <div className="glass-card" style={{ padding: 0, overflowX: 'auto' }}>
            <div style={{ minWidth: '700px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '15px 20px', background: 'rgba(255,255,255,0.02)', color: '#a1a1aa', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                <div>Stock Symbol</div>
                <div>Quantity</div>
                <div>Buy Price</div>
                <div>Strategy</div>
                <div style={{ textAlign: 'right' }}>Unrealized P&L</div>
              </div>

              {algoHoldings.length === 0 ? (
                <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>No active holdings found in Algo Database.</div>
              ) : (
                algoHoldings.map((stock) => (
                    <div key={stock.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1.5fr', padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '15px' }}>{stock.symbol}</div>
                        <div style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>{stock.client} • DB Log</div>
                      </div>
                      <div style={{ color: '#ccc' }}>{stock.quantity}</div>
                      <div style={{ color: '#ccc' }}>₹{stock.buy_price.toFixed(2)}</div>
                      <div style={{ color: '#8b5cf6', fontSize: '13px', fontWeight: '500' }}>{stock.strategy}</div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ color: (stock.unrealized_pnl || 0) >= 0 ? '#10b981' : '#ef4444', fontWeight: 'bold', fontSize: '16px' }}>
                            {(stock.unrealized_pnl || 0) >= 0 ? '+' : ''}₹{stock.unrealized_pnl?.toLocaleString() || '0'}
                        </div>
                      </div>
                    </div>
                  ))
              )}

              <div style={{ padding: '20px', background: 'rgba(139, 92, 246, 0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(139, 92, 246, 0.2)' }}>
                <span style={{ color: '#a1a1aa' }}>Total Algo Portfolio P&L</span>
                <span style={{ fontSize: '20px', fontWeight: 'bold', color: totalHoldingsPnL >= 0 ? '#10b981' : '#ef4444' }}>
                   {totalHoldingsPnL >= 0 ? '+' : ''}₹{totalHoldingsPnL.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default Positions;