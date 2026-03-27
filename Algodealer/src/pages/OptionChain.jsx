import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { RefreshCw, ChevronDown } from 'lucide-react';

const OptionChain = () => {
  const [data, setData] = useState([]);
  const [spotPrice, setSpotPrice] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expiry, setExpiry] = useState('Loading...');

  const fetchOptionChain = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:5000/api/option-chain/NIFTY');
      if (res.data.success) {
        setData(res.data.data);
        setSpotPrice(res.data.spotPrice);
      }
    } catch (err) {
      console.error("Option Chain fetch error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptionChain();
    const interval = setInterval(fetchOptionChain, 5000); // Har 5 sec mein refresh
    return () => clearInterval(interval);
  }, []);

  const maxOI = data.length > 0 ? Math.max(...data.map(d => Math.max(d.call.oi, d.put.oi))) : 1;

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="flex-row" style={{ marginBottom: '20px' }}>
          <div>
            <h2 style={{ margin: 0 }}>Real-Time Option Chain</h2>
            <p style={{ color: '#a1a1aa' }}>
              NIFTY Spot: <span style={{ color: '#10b981', fontWeight: 'bold' }}>{spotPrice || '...'}</span>
            </p>
          </div>
          <button className="btn btn-refresh" onClick={fetchOptionChain} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'spin' : ''} /> {loading ? 'Fetching...' : 'Refresh'}
          </button>
        </div>

        <div className="glass-card" style={{ padding: 0, overflowX: 'auto' }}>
          <div style={{ minWidth: '1000px' }}>
            {/* Table Header (Same as yours) */}
            <div className="option-chain-header" style={{ 
                display: 'grid', gridTemplateColumns: 'repeat(4, 1fr) 1.5fr repeat(4, 1fr)', 
                background: 'rgba(255,255,255,0.05)', textAlign: 'center', padding: '12px', fontSize: '11px' 
            }}>
                <div style={{ color: '#10b981' }}>Call OI</div>
                <div>Vol</div><div>Chg%</div><div>LTP</div>
                <div style={{ color: 'white' }}>Strike Price</div>
                <div>LTP</div><div>Chg%</div><div>Vol</div>
                <div style={{ color: '#ef4444' }}>Put OI</div>
            </div>

            {/* Real Rows */}
            {data.map((row, index) => {
              const isCallITM = row.strike < spotPrice;
              const isPutITM = row.strike > spotPrice;

              return (
                <div key={index} style={{ 
                    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr) 1.5fr repeat(4, 1fr)', 
                    textAlign: 'center', padding: '10px', fontSize: '13px', borderBottom: '1px solid rgba(255,255,255,0.03)'
                }}>
                  {/* Call Side */}
                  <div style={{ background: isCallITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent', position: 'relative' }}>
                    <div style={{ position: 'absolute', bottom: 0, left: 0, height: '3px', width: `${(row.call.oi / maxOI) * 100}%`, background: '#10b981' }}></div>
                    {row.call.oi}
                  </div>
                  <div style={{ background: isCallITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent' }}>{row.call.vol}</div>
                  <div style={{ background: isCallITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent', color: row.call.change >= 0 ? '#10b981' : '#ef4444' }}>{row.call.change}%</div>
                  <div style={{ background: isCallITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent', fontWeight: 'bold' }}>₹{row.call.ltp}</div>

                  {/* Strike */}
                  <div style={{ background: '#222', color: 'white', fontWeight: 'bold', borderRadius: '4px' }}>{row.strike}</div>

                  {/* Put Side */}
                  <div style={{ background: isPutITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent', fontWeight: 'bold' }}>₹{row.put.ltp}</div>
                  <div style={{ background: isPutITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent', color: row.put.change >= 0 ? '#10b981' : '#ef4444' }}>{row.put.change}%</div>
                  <div style={{ background: isPutITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent' }}>{row.put.vol}</div>
                  <div style={{ background: isPutITM ? 'rgba(234, 179, 8, 0.08)' : 'transparent', position: 'relative' }}>
                    <div style={{ position: 'absolute', bottom: 0, right: 0, height: '3px', width: `${(row.put.oi / maxOI) * 100}%`, background: '#ef4444' }}></div>
                    {row.put.oi}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default OptionChain;