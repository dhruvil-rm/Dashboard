import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar'; 
import PositionsTable from '../components/PositionsTable';
import ProfitLossChart from '../components/ProfitLossChart';
import '../App.css';
import { 
  Eye, EyeOff, Wifi, Server, Activity, Database, AlertOctagon, 
  TrendingUp, IndianRupee, Briefcase, Clock, X, AlertTriangle, CheckCircle 
} from 'lucide-react';

const Dashboard = () => {
  const [isPrivacyMode, setIsPrivacyMode] = useState(false);
  const [userName, setUserName] = useState('');
  
  const [greeting, setGreeting] = useState('Good Morning');
  const [currentTime, setCurrentTime] = useState(new Date());

  // ✅ New state for activities
  const [activities, setActivities] = useState([]);

  const [dashData, setDashData] = useState({
    indices: [
      { name: 'NIFTY 50', value: 'Loading...', isUp: true },
      { name: 'BANKNIFTY', value: 'Loading...', isUp: true },
      { name: 'FINNIFTY', value: 'Loading...', isUp: true }
    ],
    funds: 0,
    pnl: 0,
    orders: 0,
    brokerStatus: 'Checking...',
    dbStatus: 'Checking...',
    latency: 0,
    positions: [] 
  });

  // --- NEW CUSTOM POP-UP STATES ---
  const [showKillModal, setShowKillModal] = useState(false);
  const [isKilling, setIsKilling] = useState(false);
  const [killStatus, setKillStatus] = useState(null); // 'success' or 'error'

  // ✅ Updated Kill Logic with better UI handling
  const handleKillAll = async () => {
    setIsKilling(true);
    setKillStatus(null);
    try {
      const response = await axios.post('http://localhost:5000/api/kill-all');
      if (response.data.success) {
        setKillStatus('success');
        fetchLiveData(); 
        fetchActivity();
        setTimeout(() => {
          setShowKillModal(false);
          setKillStatus(null);
        }, 2000);
      } else {
        setKillStatus('error');
      }
    } catch (error) {
      console.error("Critical error during Kill All", error);
      setKillStatus('error');
    } finally {
      setIsKilling(false);
    }
  };

  // --- API FETCH FUNCTIONS ---
  const fetchActivity = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/recent-activity');
      if (res.data.success) {
        setActivities(res.data.data);
      }
    } catch (error) {
      console.error("Activity fetch failed", error);
    }
  };

  const fetchLiveData = async () => {
    try {
        const response = await axios.post('http://localhost:5000/api/dashboard', {
            username: localStorage.getItem('currentUser') || 'Dhruvil' 
        });
        
        if (response.data.success) {
            setDashData({
                indices: response.data.indices,
                funds: response.data.funds,
                pnl: response.data.pnl,
                orders: response.data.orders,
                brokerStatus: response.data.brokerStatus,
                dbStatus: response.data.dbStatus,
                latency: response.data.latency,
                positions: response.data.positions 
            });
        }
    } catch (error) {
        console.error("Error fetching live dashboard data", error);
        setDashData(prev => ({ ...prev, brokerStatus: 'Error', dbStatus: 'Offline' }));
    }
  };

  useEffect(() => {
    const storedName = localStorage.getItem('currentUser');
    setUserName(storedName || 'Dhruvil');

    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now);
      const hour = now.getHours();
      if (hour >= 5 && hour < 12) setGreeting('Good Morning');
      else if (hour >= 12 && hour < 17) setGreeting('Good Afternoon');
      else if (hour >= 17 && hour < 21) setGreeting('Good Evening');
      else setGreeting('Good Night');
    };

    updateTime();
    const timeInterval = setInterval(updateTime, 1000);

    fetchLiveData(); 
    fetchActivity(); 
    
    const dataInterval = setInterval(() => {
        fetchLiveData();
        fetchActivity(); 
    }, 10000); 

    return () => {
        clearInterval(timeInterval);
        clearInterval(dataInterval);
    };
  }, []);

  const formatMoney = (amount) => {
    if (isPrivacyMode) return '₹ ****';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
  };

  return (
    <div className="app-container">
      <Sidebar />

      {/* --- PREMIUM KILL ALL MODAL --- */}
      {showKillModal && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(8px)' }}>
          <div className="glass-card" style={{ width: '420px', padding: '40px', textAlign: 'center', border: killStatus === 'error' ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
            {!killStatus ? (
              <>
                <div style={{ background: 'rgba(245, 158, 11, 0.1)', width: '70px', height: '70px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 20px auto' }}>
                  <AlertTriangle size={40} color="#f59e0b" />
                </div>
                <h2 style={{ margin: '0 0 10px 0', fontSize: '22px' }}>Confirm Emergency Exit?</h2>
                <p style={{ color: '#a1a1aa', fontSize: '14px', lineHeight: '1.6', marginBottom: '30px' }}>
                  This action will immediately <b>CLOSE ALL</b> active positions at <b>Market Price</b>. 
                  Please confirm to proceed.
                </p>
                <div style={{ display: 'flex', gap: '15px' }}>
                  <button onClick={() => setShowKillModal(false)} className="btn btn-refresh" style={{ flex: 1, height: '45px' }}>Cancel</button>
                  <button onClick={handleKillAll} disabled={isKilling} className="btn btn-kill" style={{ flex: 1, height: '45px', fontWeight: 'bold' }}>
                    {isKilling ? 'Processing...' : 'Yes, KILL ALL'}
                  </button>
                </div>
              </>
            ) : killStatus === 'success' ? (
              <>
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', width: '70px', height: '70px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 20px auto' }}>
                  <CheckCircle size={40} color="#10b981" />
                </div>
                <h2 style={{ color: '#10b981', margin: '0 0 10px 0' }}>Orders Squared Off</h2>
                <p style={{ color: '#ccc' }}>All positions have been successfully closed.</p>
              </>
            ) : (
              <>
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', width: '70px', height: '70px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 20px auto' }}>
                  <AlertOctagon size={40} color="#ef4444" />
                </div>
                <h2 style={{ color: '#ef4444', margin: '0 0 10px 0' }}>Execution Failed</h2>
                <p style={{ color: '#ccc', marginBottom: '25px' }}>There was an error while closing positions. Check logs.</p>
                <button onClick={() => {setShowKillModal(false); setKillStatus(null);}} className="btn btn-refresh" style={{ width: '100%' }}>Try Again Later</button>
              </>
            )}
          </div>
        </div>
      )}

      <main className="main-content flex flex-col h-full">
        
        {/* --- 1. MARKET OVERVIEW HEADER --- */}
        <div className="market-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '25px' }}>
          {dashData.indices.map((index, idx) => (
            <div key={idx} className="glass-card" style={{ padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ margin: 0, fontSize: '11px', color: '#a1a1aa', fontWeight: 'bold' }}>{index.name}</p>
                <h3 style={{ margin: '5px 0 0', fontSize: '18px', fontFamily: 'monospace' }}>
                    {index.value !== 'Loading...' ? `₹${index.value}` : index.value}
                </h3>
              </div>
              <div className="trend-badge trend-up" style={{ animation: 'pulse 2s infinite' }}>
                <Activity size={12} /> LIVE
              </div>
            </div>
          ))}
        </div>

        {/* --- 2. WELCOME & CONTROLS --- */}
        <div className="flex-row" style={{ flexWrap: 'wrap', gap: '15px', marginBottom: '20px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '26px' }}>
              {greeting}, <span style={{ color: '#3b82f6' }}>{userName}</span>
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginTop: '5px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                 <div className="live-indicator"></div>
                 <span style={{ fontSize: '12px', color: '#10b981', fontWeight: 'bold', letterSpacing: '1px' }}>ALGO ACTIVE</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#a1a1aa', fontSize: '12px', fontFamily: 'monospace' }}>
                 <Clock size={12} /> {currentTime.toLocaleTimeString()}
              </div>
            </div>
          </div>
          <div className="flex-gap">
            <button onClick={() => setIsPrivacyMode(!isPrivacyMode)} className="btn btn-refresh">
              {isPrivacyMode ? <EyeOff size={16} /> : <Eye size={16} />} {isPrivacyMode ? 'Hidden' : 'Visible'}
            </button>
            <button onClick={() => setShowKillModal(true)} className="btn btn-kill">
              <AlertOctagon size={16} /> KILL ALL
            </button>
          </div>
        </div>

        {/* --- 3. STATS GRID --- */}
        <div className="stats-grid">
          <div className={`neon-card ${dashData.pnl >= 0 ? 'glow-green' : 'glow-red'}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ background: dashData.pnl >= 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)', padding: '8px', borderRadius: '8px', color: dashData.pnl >= 0 ? '#10b981' : '#ef4444' }}>
                <IndianRupee size={20} />
              </div>
              <span className={`trend-badge ${dashData.pnl >= 0 ? 'trend-up' : 'trend-down'}`}>MTM</span>
            </div>
            <p style={{ margin: 0, color: '#a1a1aa', fontSize: '13px' }}>Today's P&L</p>
            <h1 style={{ margin: '5px 0 0', color: dashData.pnl >= 0 ? '#10b981' : '#ef4444' }}>
                {formatMoney(dashData.pnl)}
            </h1>
          </div>

          <div className="neon-card glow-blue">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ background: 'rgba(59, 130, 246, 0.2)', padding: '8px', borderRadius: '8px', color: '#3b82f6' }}>
                <Briefcase size={20} />
              </div>
              <span style={{ fontSize: '12px', color: '#a1a1aa' }}>Executed</span>
            </div>
            <p style={{ margin: 0, color: '#a1a1aa', fontSize: '13px' }}>Total Orders</p>
            <h1 style={{ margin: '5px 0 0' }}>{isPrivacyMode ? '**' : dashData.orders}</h1>
          </div>

          <div className="neon-card glow-purple">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ background: 'rgba(139, 92, 246, 0.2)', padding: '8px', borderRadius: '8px', color: '#8b5cf6' }}>
                <Activity size={20} />
              </div>
              <span style={{ fontSize: '12px', color: '#10b981' }}>Live Margin</span>
            </div>
            <p style={{ margin: 0, color: '#a1a1aa', fontSize: '13px' }}>Account Balance</p>
            <h1 style={{ margin: '5px 0 0' }}>{formatMoney(dashData.funds)}</h1>
          </div>
        </div>

        {/* --- 4. CHART SECTION --- */}
        <div className="chart-section" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px', marginTop: '20px' }}>
          <ProfitLossChart isPrivacyMode={isPrivacyMode} />
        </div>

        {/* --- 5. LIVE POSITIONS --- */}
        <div style={{ marginTop: '30px' }}>
            <PositionsTable positions={dashData.positions} isPrivacyMode={isPrivacyMode} />
        </div>

        {/* --- 6. RECENT ACTIVITY LOG --- */}
        <div style={{ marginTop: '30px' }}>
           <h3 style={{ fontSize: '14px', marginBottom: '15px', color: '#a1a1aa', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} /> Recent Activity Engine
           </h3>
           <div className="glass-card" style={{ display: 'flex', gap: '20px', padding: '15px', overflowX: 'auto', whiteSpace: 'nowrap' }}>
              {activities.length > 0 ? activities.map((act, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', background: 'rgba(255,255,255,0.03)', padding: '8px 15px', borderRadius: '8px' }}>
                  <span style={{ fontWeight: 'bold', color: act.type === 'BUY' ? '#3b82f6' : '#ef4444' }}>{act.type}</span>
                  <span>{act.symbol}</span>
                  <span style={{ fontSize: '10px', color: '#555' }}>{act.time}</span>
                </div>
              )) : <span style={{ color: '#555', fontSize: '13px' }}>Monitoring engine...</span>}
           </div>
        </div>

        {/* --- 7. REAL-TIME SYSTEM FOOTER --- */}
        <div style={{ marginTop: 'auto', paddingTop: '30px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '15px' }}>
           <div className="glass-card" style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
             <div style={{ color: dashData.brokerStatus === 'Connected' ? '#10b981' : '#ef4444' }}><Wifi size={16} /></div>
             <div>
                 <p style={{ margin: 0, fontSize: '10px', color: '#a1a1aa' }}>Broker API</p>
                 <p style={{ margin: 0, fontWeight: 'bold', fontSize: '12px', color: dashData.brokerStatus === 'Connected' ? '#10b981' : '#ef4444' }}>{dashData.brokerStatus}</p>
             </div>
           </div>
           
           <div className="glass-card" style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
             <div style={{ color: '#3b82f6' }}><Activity size={16} /></div>
             <div>
                 <p style={{ margin: 0, fontSize: '10px', color: '#a1a1aa' }}>Latency</p>
                 <p style={{ margin: 0, fontWeight: 'bold', fontSize: '12px' }}>{dashData.latency} ms</p>
             </div>
           </div>

           <div className="glass-card" style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
             <div style={{ color: '#f59e0b' }}><Server size={16} /></div>
             <div>
                 <p style={{ margin: 0, fontSize: '10px', color: '#a1a1aa' }}>Engine Node</p>
                 <p style={{ margin: 0, fontWeight: 'bold', fontSize: '12px' }}>Active</p>
             </div>
           </div>

           <div className="glass-card" style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
             <div style={{ color: dashData.dbStatus === 'Synced' ? '#8b5cf6' : '#ef4444' }}><Database size={16} /></div>
             <div>
                 <p style={{ margin: 0, fontSize: '10px', color: '#a1a1aa' }}>DB Status</p>
                 <p style={{ margin: 0, fontWeight: 'bold', fontSize: '12px', color: dashData.dbStatus === 'Synced' ? '#8b5cf6' : '#ef4444' }}>{dashData.dbStatus}</p>
             </div>
           </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;