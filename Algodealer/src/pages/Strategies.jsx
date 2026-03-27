import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar'; 
import '../App.css'; 
import { Plus, Play, Pause, Trash2, Zap, Terminal, Activity, TrendingUp, CheckCircle, XCircle, LayoutGrid } from 'lucide-react';

const Strategies = () => {
  const [strategies, setStrategies] = useState([]);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [notification, setNotification] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: null, name: '' });

  // ✅ NEW: Active counter state
  const activeCount = strategies.filter(s => s.status === 'active').length;

  const [formData, setFormData] = useState({
    strategy_name: '', strategy_show_name: '', short_name: '', index: 'BANKNIFTY', qty_lot: '',
    start_time: '09:15', end_time: '15:15', strike_type: 'ATM', product_type: 'MIS',
    min_capital: '', avg_drawdown: '', risk_reward_ratio: '', win_perc: '', sharp_ratio: '',
    avg_return: '', description: '', key_features: '', risk_management: ''
  });

  const [logs, setLogs] = useState([]);

  const addLog = (message, type = 'info') => {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    setLogs(prev => [{ time, text: message, type }, ...prev].slice(0, 12)); 
  };

  const fetchStrategies = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/get-strategies');
      if (res.data.success) {
        setStrategies(res.data.data);
      }
    } catch (error) {
      addLog('Error fetching strategies from database.', 'error');
    }
  };

  useEffect(() => {
    addLog('System Initialized. Connected to Database.', 'success');
    fetchStrategies();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const showToast = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000); 
  };

  const handleDeploy = async () => {
    if (!formData.strategy_name || !formData.index || !formData.qty_lot || !formData.win_perc) {
        showToast('error', 'Please fill the required fields!');
        return;
    }

    setSaveStatus('saving');
    addLog(`Deploying Strategy: ${formData.strategy_name}...`, 'info');

    try {
        const response = await axios.post('http://localhost:5000/api/add-strategy', formData);
        if (response.data.success) {
            showToast('success', 'Strategy Deployed Successfully!');
            addLog(`✅ Strategy [${formData.strategy_name}] Saved to Database.`, 'success');
            fetchStrategies(); 
            
            setFormData({
                strategy_name: '', strategy_show_name: '', short_name: '', index: 'BANKNIFTY', qty_lot: '',
                start_time: '09:15', end_time: '15:15', strike_type: 'ATM', product_type: 'MIS',
                min_capital: '', avg_drawdown: '', risk_reward_ratio: '', win_perc: '', sharp_ratio: '',
                avg_return: '', description: '', key_features: '', risk_management: ''
            });
        }
    } catch (error) {
        showToast('error', 'Failed to save strategy.');
        addLog(`❌ Deployment Failed. Database Error.`, 'error');
    } finally {
        setSaveStatus('idle');
    }
  };

  const toggleStatus = async (id, currentStatus, stratName, index, qty) => {
    const newStatus = currentStatus === 'active' ? 'paused' : 'active';
    
    try {
        await axios.post('http://localhost:5000/api/update-strategy-status', { id, status: newStatus });
        setStrategies(strategies.map(s => s.id === id ? { ...s, status: newStatus } : s));

        if (newStatus === 'active') {
            addLog(`▶️ [${stratName}] Activated. Sending Auto-Trade Signal...`, 'info');
            const response = await axios.post('http://localhost:5000/api/place-order', {
                strategyId: id, action: 'BUY' 
            });

            if (response.data.success) {
                addLog(`🛒 [SUCCESS] Real Order Placed! ID: ${response.data.orderId}`, 'success');
                showToast('success', `Real Order Placed! ID: ${response.data.orderId}`);
            }
        } else {
            addLog(`⏸️ [${stratName}] Paused. Auto-monitoring stopped.`, 'warning');
        }
    } catch (error) {
        const errorMsg = error.response?.data?.message || 'Action Failed';
        addLog(`❌ [ERROR] ${errorMsg}`, 'error');
        showToast('error', errorMsg);
    }
  };

  const confirmDelete = (id, stratName) => {
    setDeleteModal({ isOpen: true, id, name: stratName });
  };

  const executeDelete = async () => {
    const { id, name } = deleteModal;
    try {
        const response = await axios.delete(`http://localhost:5000/api/delete-strategy/${id}`);
        if (response.data.success) {
            showToast('success', 'Strategy Deleted Successfully!');
            addLog(`🗑️ Strategy [${name}] Deleted.`, 'warning');
            setStrategies(strategies.filter(s => s.id !== id));
        }
    } catch (error) {
        showToast('error', 'Failed to delete strategy.');
    }
    setDeleteModal({ isOpen: false, id: null, name: '' }); 
  };

  return (
    <div className="app-container" style={{ position: 'relative' }}>
      
      {deleteModal.isOpen && (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(5px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999
        }}>
            <div className="glass-card" style={{ width: '350px', padding: '30px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                <div style={{ background: 'rgba(239, 68, 68, 0.15)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 15px auto' }}>
                    <Trash2 size={30} color="#ef4444" />
                </div>
                <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', color: 'white' }}>Delete Strategy?</h3>
                <p style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '25px', lineHeight: '1.5' }}>
                    Are you sure you want to delete <b style={{ color: '#fff' }}>"{deleteModal.name}"</b>?
                </p>
                <div style={{ display: 'flex', gap: '15px' }}>
                    <button className="btn" onClick={() => setDeleteModal({ isOpen: false, id: null, name: '' })} style={{ flex: 1, justifyContent: 'center', background: 'rgba(255,255,255,0.05)', color: 'white' }}>Cancel</button>
                    <button className="btn" onClick={executeDelete} style={{ flex: 1, justifyContent: 'center', background: '#ef4444', color: 'white', border: 'none' }}>Yes, Delete</button>
                </div>
            </div>
        </div>
      )}

      {notification && (
        <div style={{ position: 'fixed', top: '20px', right: '20px', background: 'rgba(20, 20, 30, 0.9)', border: `1px solid ${notification.type === 'success' ? '#10b981' : '#ef4444'}`, padding: '15px 20px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px', zIndex: 1000, color: 'white' }}>
            {notification.type === 'success' ? <CheckCircle size={24} color="#10b981" /> : <XCircle size={24} color="#ef4444" />}
            <div>
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{notification.type === 'success' ? 'Success' : 'Error'}</h4>
                <p style={{ margin: 0, fontSize: '12px', color: '#a1a1aa' }}>{notification.message}</p>
            </div>
        </div>
      )}

      <Sidebar />
      <main className="main-content">
        {/* ✅ DYNAMIC STATS HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
            <h2>Strategy Builder</h2>
            <div className="glass-card" style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: '15px', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '8px', borderRadius: '50%' }}>
                    <Activity size={18} color="#10b981" />
                </div>
                <div>
                    <p style={{ margin: 0, fontSize: '11px', color: '#a1a1aa', textTransform: 'uppercase' }}>Active Strategies</p>
                    <h3 style={{ margin: 0, color: '#10b981' }}>{activeCount} <span style={{ fontSize: '14px', color: '#666' }}>/ {strategies.length}</span></h3>
                </div>
            </div>
        </div>

        <div className="strategy-grid"> 
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-card" style={{ maxHeight: '75vh', overflowY: 'auto', paddingRight: '10px' }}>
              <div className="flex-gap" style={{ marginBottom: '20px' }}>
                <div style={{ background: 'rgba(59, 130, 246, 0.2)', padding: '8px', borderRadius: '8px', color: '#3b82f6' }}>
                  <Plus size={20} />
                </div>
                <h3 style={{ margin: 0 }}>New Strategy Setup</h3>
              </div>

              <style>{`
                .fixed-input { width: 100%; box-sizing: border-box; }
                .form-label { display: block; color: '#a1a1aa'; font-size: 12px; margin-bottom: 5px; color: #a1a1aa; }
                .log-success { color: #10b981; }
                .log-error { color: #ef4444; }
                .log-warning { color: #eab308; }
                .log-info { color: #a1a1aa; }
              `}</style>

              <form style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#3b82f6' }}>1. Basic Details</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '10px' }}>
                        <div><label className="form-label">Strategy Name *</label><input type="text" name="strategy_name" value={formData.strategy_name} onChange={handleChange} placeholder="e.g. Breakout Pro" className="glass-input fixed-input" /></div>
                        <div><label className="form-label">Display Name</label><input type="text" name="strategy_show_name" value={formData.strategy_show_name} onChange={handleChange} placeholder="Public Name" className="glass-input fixed-input" /></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div><label className="form-label">Symbol (Index) *</label><input type="text" name="index" value={formData.index} onChange={handleChange} placeholder="e.g. NIFTY" className="glass-input fixed-input" /></div>
                        <div><label className="form-label">Lot Qty *</label><input type="number" name="qty_lot" value={formData.qty_lot} onChange={handleChange} placeholder="50" className="glass-input fixed-input" /></div>
                    </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#10b981' }}>2. Trade Parameters</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '10px' }}>
                        <div><label className="form-label">Strike Type</label><select name="strike_type" value={formData.strike_type} onChange={handleChange} className="glass-input fixed-input" style={{ background: '#111' }}><option value="ATM">ATM</option><option value="ITM">ITM</option><option value="OTM">OTM</option></select></div>
                        <div><label className="form-label">Product Type</label><select name="product_type" value={formData.product_type} onChange={handleChange} className="glass-input fixed-input" style={{ background: '#111' }}><option value="MIS">MIS (Intraday)</option><option value="NRML">NRML</option></select></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div><label className="form-label">Start Time</label><input type="time" name="start_time" value={formData.start_time} onChange={handleChange} className="glass-input fixed-input" /></div>
                        <div><label className="form-label">End Time</label><input type="time" name="end_time" value={formData.end_time} onChange={handleChange} className="glass-input fixed-input" /></div>
                    </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px' }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', color: '#eab308' }}>3. Performance Stats</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px', marginBottom: '10px' }}>
                        <div><label className="form-label">Win % *</label><input type="number" name="win_perc" value={formData.win_perc} onChange={handleChange} placeholder="65" className="glass-input fixed-input" /></div>
                        <div><label className="form-label">Drawdown %</label><input type="number" name="avg_drawdown" value={formData.avg_drawdown} onChange={handleChange} placeholder="5.2" className="glass-input fixed-input" /></div>
                        <div><label className="form-label">Avg Return</label><input type="number" name="avg_return" value={formData.avg_return} onChange={handleChange} placeholder="1500" className="glass-input fixed-input" /></div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <div><label className="form-label">R:R Ratio</label><input type="text" name="risk_reward_ratio" value={formData.risk_reward_ratio} onChange={handleChange} placeholder="1:2" className="glass-input fixed-input" /></div>
                        <div><label className="form-label">Min Capital</label><input type="number" name="min_capital" value={formData.min_capital} onChange={handleChange} placeholder="50000" className="glass-input fixed-input" /></div>
                    </div>
                </div>

                <button type="button" onClick={handleDeploy} disabled={saveStatus === 'saving'} className="btn" style={{ background: '#3b82f6', color: 'white', justifyContent: 'center', marginTop: '10px' }}>
                  {saveStatus === 'saving' ? 'Deploying...' : 'Deploy to Live Market'}
                </button>
              </form>
            </div>

            <div className="glass-card" style={{ border: '1px solid rgba(16, 185, 129, 0.2)', height: '220px', display: 'flex', flexDirection: 'column' }}>
               <div className="flex-gap" style={{ marginBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>
                  <Terminal size={18} color="#10b981" />
                  <h4 style={{ margin: 0, color: '#10b981' }}>Live Execution Logs</h4>
               </div>
               <div style={{ fontFamily: 'monospace', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px', overflowY: 'auto', flexGrow: 1 }}>
                 {logs.map((log, index) => (
                   <div key={index} style={{ display: 'flex', gap: '10px' }}>
                     <span style={{ color: '#555' }}>[{log.time}]</span>
                     <span className={`log-${log.type}`}>{log.text}</span>
                   </div>
                 ))}
               </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', overflowY: 'auto', maxHeight: '100vh', paddingRight: '10px' }}>
            {strategies.length === 0 ? (
               <div style={{ textAlign: 'center', color: '#666', marginTop: '50px' }}>No Strategies Deployed Yet.</div>
            ) : (
              strategies.map((strategy) => (
                <div key={strategy.id} className="neon-card" style={{ padding: '20px', borderLeft: strategy.status === 'active' ? '4px solid #10b981' : '4px solid #eab308' }}> 
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                    <div className="flex-gap">
                      <div style={{ padding: '10px', borderRadius: '10px', background: strategy.status === 'active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(234, 179, 8, 0.1)' }}>
                        <Zap size={24} color={strategy.status === 'active' ? '#10b981' : '#eab308'} />
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '18px' }}>{strategy.strategy_name}</h4>
                        <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#a1a1aa' }}>
                          {strategy.index} • Qty: {strategy.qty_lot}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex-gap" style={{ width: '100%' }}>
                    <button onClick={() => toggleStatus(strategy.id, strategy.status, strategy.strategy_name)} className="btn" style={{ flex: 1, justifyContent: 'center', background: strategy.status === 'active' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(234, 179, 8, 0.1)', color: strategy.status === 'active' ? '#10b981' : '#eab308', border: `1px solid ${strategy.status === 'active' ? '#10b981' : '#eab308'}` }}>
                      {strategy.status === 'active' ? <Pause size={18} /> : <Play size={18} />}
                      {strategy.status === 'active' ? 'Running' : 'Paused'}
                    </button>
                    <button onClick={() => confirmDelete(strategy.id, strategy.strategy_name)} className="btn" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Strategies;