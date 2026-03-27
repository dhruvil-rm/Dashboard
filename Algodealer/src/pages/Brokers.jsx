import React, { useState, useEffect } from 'react';
import axios from 'axios'; 
import Sidebar from '../components/Sidebar';
import '../App.css';
import { Shield, CheckCircle, XCircle, Lock, Server, RefreshCw, Key, Smartphone, Wifi, Activity, Layers, Check, Trash2, Plug } from 'lucide-react';

const Brokers = () => {
  const [selectedBroker, setSelectedBroker] = useState('zerodha');
  const [saveStatus, setSaveStatus] = useState('idle'); 
  const [notification, setNotification] = useState(null); 
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  
  // Custom delete confirmation modal state
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, dbId: null, brokerCode: '', clientName: '' });

  // Store active broker connections from database
  const [activeBrokers, setActiveBrokers] = useState([]); 
  
  const [formData, setFormData] = useState({
    client: '',         
    broker: 'zerodha',  
    userid: '',         
    password: '',       
    totp_key: '',       
    api_key: '',        
    api_secret: '',     
    access_token: '',   
    field_1: '',        
    field_2: '',        
    field_3: '',        
    active: true        
  });

  const [latency, setLatency] = useState(24);

  // Fetch active brokers on page load
  const fetchBrokers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/get-brokers');
      if (res.data.success && res.data.data.length > 0) {
        const savedBrokers = res.data.data;
        setActiveBrokers(savedBrokers);

        // Auto-select Angel One if it is already connected
        const angelBroker = savedBrokers.find(b => b.broker === 'angel');
        if (angelBroker) {
          setSelectedBroker('angel');
          setConnectionStatus('connected');
          setFormData(prev => ({ ...prev, broker: 'angel', client: angelBroker.client, userid: angelBroker.userid }));
        }
      } else {
        setActiveBrokers([]); 
      }
    } catch (error) {
      console.error("Failed to fetch active brokers", error);
    }
  };

  useEffect(() => {
    fetchBrokers();

    // Simulate network latency ping for UI
    const interval = setInterval(() => {
      setLatency(Math.floor(Math.random() * (45 - 20 + 1) + 20));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const brokersList = [
    { id: 'zerodha', name: 'Zerodha Kite', color: '#ff5722' },
    { id: 'angel', name: 'Angel One', color: '#3b82f6' },
    { id: 'upstox', name: 'Upstox Pro', color: '#8b5cf6' },
    { id: 'fyers', name: 'Fyers Web', color: '#10b981' },
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleBrokerSelect = (brokerId) => {
    setSelectedBroker(brokerId);
    setFormData({ ...formData, broker: brokerId });
  };

  const showToast = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000); 
  };

  // Helper: Reset form
  const clearForm = () => {
    setFormData({
      client: '', broker: selectedBroker, userid: '', password: '', totp_key: '',
      api_key: '', api_secret: '', access_token: '', field_1: '', field_2: '', field_3: '', active: true
    });
  };

  // Handle Save & Connect
  const handleConnect = async () => {
    if (!formData.client || !formData.password || !formData.totp_key) {
        setSaveStatus('error');
        showToast('error', 'Missing Required Fields (*)');
        setTimeout(() => setSaveStatus('idle'), 2000);
        return;
    }

    setSaveStatus('saving');

    try {
        const response = await axios.post('http://localhost:5000/api/add-broker', formData);
        
        if (response.data.success) {
            if (formData.broker === 'angel') {
                showToast('success', 'Saved! Attempting Angel One Login...');
                try {
                    const loginResponse = await axios.post('http://localhost:5000/api/angel-login', {
                        client_code: formData.client
                    });

                    if (loginResponse.data.success) {
                        setSaveStatus('success');
                        setConnectionStatus('connected');
                        showToast('success', '✅ Angel One Login Successful!');
                        fetchBrokers(); 
                        clearForm(); 
                    }
                } catch (loginError) {
                    setSaveStatus('error');
                    showToast('error', 'Saved, but Login Failed: ' + (loginError.response?.data?.message || "Check Credentials"));
                    setConnectionStatus('disconnected');
                }
            } else {
                setSaveStatus('success');
                setConnectionStatus('connected');
                showToast('success', 'Broker Configuration Saved Successfully!');
                fetchBrokers();
                clearForm(); 
            }
            setTimeout(() => setSaveStatus('idle'), 3000);
        }
    } catch (error) {
        setSaveStatus('error');
        showToast('error', error.response?.data?.message || "Server Error: Could not save data");
        setTimeout(() => setSaveStatus('idle'), 2000);
        setConnectionStatus('disconnected');
    }
  };

  // Trigger Custom Modal for Delete
  const handleDeleteTrigger = (brokerId, e) => {
    e.stopPropagation(); 
    const activeInstance = activeBrokers.find(b => b.broker === brokerId);
    if (!activeInstance) return;
    setDeleteModal({ isOpen: true, dbId: activeInstance.id, brokerCode: brokerId, clientName: activeInstance.client });
  };

  // Execute Delete
  const executeDelete = async () => {
    const { dbId, brokerCode } = deleteModal;
    try {
      const res = await axios.delete(`http://localhost:5000/api/delete-broker/${dbId}`);
      if (res.data.success) {
        showToast('success', 'Broker disconnected and removed.');
        fetchBrokers(); 
        if (selectedBroker === brokerCode) {
          setConnectionStatus('disconnected');
          clearForm();
        }
      }
    } catch (error) {
      showToast('error', 'Failed to remove broker.');
    }
    setDeleteModal({ isOpen: false, dbId: null, brokerCode: '', clientName: '' });
  };

  const isCurrentlyConnected = activeBrokers.some(b => b.broker === selectedBroker);

  return (
    <div className="app-container" style={{ position: 'relative' }}>
      
      {/* PREMIUM CUSTOM DELETE MODAL */}
      {deleteModal.isOpen && (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            background: 'rgba(0, 0, 0, 0.7)', backdropFilter: 'blur(5px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999
        }}>
            <div className="glass-card" style={{ width: '350px', padding: '30px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.3)', animation: 'slideIn 0.3s ease-out' }}>
                <div style={{ background: 'rgba(239, 68, 68, 0.15)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 15px auto' }}>
                    <Trash2 size={30} color="#ef4444" />
                </div>
                <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', color: 'white' }}>Remove Broker?</h3>
                <p style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '25px', lineHeight: '1.5' }}>
                    Are you sure you want to disconnect <b style={{ color: '#fff' }}>"{deleteModal.clientName}"</b>?<br/>Algo operations will stop for this account.
                </p>
                <div style={{ display: 'flex', gap: '15px' }}>
                    <button 
                        className="btn" onClick={() => setDeleteModal({ isOpen: false, dbId: null, brokerCode: '', clientName: '' })} 
                        style={{ flex: 1, justifyContent: 'center', background: 'rgba(255,255,255,0.05)', color: 'white' }}>
                        Cancel
                    </button>
                    <button 
                        className="btn" onClick={executeDelete} 
                        style={{ flex: 1, justifyContent: 'center', background: '#ef4444', color: 'white', border: 'none' }}>
                        Yes, Remove
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Toast Notification */}
      {notification && (
        <div style={{
            position: 'fixed', top: '20px', right: '20px', background: 'rgba(20, 20, 30, 0.9)',
            backdropFilter: 'blur(10px)', border: `1px solid ${notification.type === 'success' ? '#10b981' : '#ef4444'}`,
            padding: '15px 20px', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)', zIndex: 1000, animation: 'slideIn 0.3s ease-out', color: 'white'
        }}>
            {notification.type === 'success' ? <CheckCircle size={24} color="#10b981" /> : <XCircle size={24} color="#ef4444" />}
            <div>
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>{notification.type === 'success' ? 'Success' : 'Error'}</h4>
                <p style={{ margin: 0, fontSize: '12px', color: '#a1a1aa' }}>{notification.message}</p>
            </div>
        </div>
      )}

      <Sidebar />
      <main className="main-content">
        
        <h2 style={{ marginBottom: '10px' }}>Broker Configuration</h2>
        <p style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '30px' }}>
          Securely connect your trading accounts. Fields match database schema.
        </p>

        {/* 2-COLUMN LAYOUT: Left = Form, Right = Active Connections */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px' }}> 
          
          {/* ============================================== */}
          {/* LEFT COLUMN: SELECT BROKER + FORM */}
          {/* ============================================== */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
             
             {/* 1. Select Provider */}
             <div className="glass-card">
               <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>1. Select Provider</h3>
               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  {brokersList.map((broker) => {
                    const isBrokerActive = activeBrokers.some(b => b.broker === broker.id);
                    return (
                    <div 
                      key={broker.id}
                      onClick={() => handleBrokerSelect(broker.id)}
                      style={{ 
                        padding: '15px', cursor: 'pointer', transition: '0.3s', borderRadius: '12px',
                        border: selectedBroker === broker.id ? `2px solid ${broker.color}` : '1px solid rgba(255,255,255,0.1)',
                        background: selectedBroker === broker.id ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.2)'
                      }}
                    >
                        <div style={{ fontWeight: 'bold', fontSize: '15px', color: 'white' }}>{broker.name}</div>
                        <div style={{ marginTop: '5px', fontSize: '11px', height: '16px' }}>
                          {isBrokerActive ? <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={10} /> Saved</span> : <span style={{ color: '#666' }}>Not Connected</span>}
                        </div>
                    </div>
                  )})}
               </div>
             </div>

             {/* 2. Credentials Form */}
             <div className="glass-card">
               <div className="flex-row" style={{ marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>2. Setup Credentials</h3>
                  {isCurrentlyConnected && (
                    <span style={{ padding: '4px 10px', background: 'rgba(16, 185, 129, 0.2)', color: '#10b981', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
                      ● Profile Exists
                    </span>
                  )}
               </div>

               <form style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                         <label style={{ display: 'block', color: '#a1a1aa', fontSize: '12px', marginBottom: '5px' }}>Client Name *</label>
                         <input type="text" name="client" value={formData.client} onChange={handleChange} placeholder="e.g. Main Account" className="glass-input" style={{ width: '100%' }} required />
                      </div>
                      <div>
                         <label style={{ display: 'block', color: '#a1a1aa', fontSize: '12px', marginBottom: '5px' }}>User ID</label>
                         <input type="text" name="userid" value={formData.userid} onChange={handleChange} placeholder="e.g. DV1234" className="glass-input" style={{ width: '100%' }} />
                      </div>
                  </div>

                  <div>
                     <label style={{ display: 'block', color: '#a1a1aa', fontSize: '12px', marginBottom: '5px' }}>Broker Password / MPIN *</label>
                     <div style={{ position: 'relative' }}>
                        <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#666' }} />
                        <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Broker Login Password" className="glass-input" style={{ paddingLeft: '40px', width: '100%' }} required />
                     </div>
                  </div>

                  <div>
                     <label style={{ display: 'block', color: '#a1a1aa', fontSize: '12px', marginBottom: '5px' }}>TOTP Key (Secret) *</label>
                     <div style={{ position: 'relative' }}>
                        <Smartphone size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#f59e0b' }} />
                        <input type="password" name="totp_key" value={formData.totp_key} onChange={handleChange} placeholder="Enter TOTP Secret Key" className="glass-input" style={{ paddingLeft: '40px', width: '100%' }} required />
                     </div>
                  </div>

                  <div>
                     <label style={{ display: 'block', color: '#a1a1aa', fontSize: '12px', marginBottom: '5px' }}>API Key</label>
                     <div style={{ position: 'relative' }}>
                        <Key size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#666' }} />
                        <input type="text" name="api_key" value={formData.api_key} onChange={handleChange} placeholder="API Key" className="glass-input" style={{ paddingLeft: '40px', width: '100%' }} />
                     </div>
                  </div>

                  <div>
                     <label style={{ display: 'block', color: '#a1a1aa', fontSize: '12px', marginBottom: '5px' }}>API Secret</label>
                     <div style={{ position: 'relative' }}>
                        <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#666' }} />
                        <input type="password" name="api_secret" value={formData.api_secret} onChange={handleChange} placeholder="API Secret" className="glass-input" style={{ paddingLeft: '40px', width: '100%' }} />
                     </div>
                  </div>

                  <details style={{ background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '8px' }}>
                      <summary style={{ fontSize: '13px', cursor: 'pointer', color: '#3b82f6', fontWeight: 'bold' }}>Advanced Fields</summary>
                      <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          <input type="text" name="access_token" value={formData.access_token} onChange={handleChange} placeholder="Manual Access Token" className="glass-input" style={{ width: '100%' }} />
                      </div>
                  </details>

                  <button 
                    type="button" 
                    onClick={handleConnect}
                    disabled={saveStatus === 'saving' || saveStatus === 'success'}
                    className="btn" 
                    style={{ 
                      background: saveStatus === 'success' ? '#10b981' : (saveStatus === 'error' ? '#ef4444' : (saveStatus === 'saving' ? '#333' : '#3b82f6')), 
                      color: 'white', justifyContent: 'center', padding: '14px', marginTop: '10px',
                      cursor: saveStatus === 'saving' ? 'wait' : 'pointer', transition: 'all 0.3s ease'
                    }}
                  >
                    {saveStatus === 'saving' && <><RefreshCw size={18} className="animate-spin" /> Saving...</>}
                    {saveStatus === 'success' && <><Check size={18} /> Saved Successfully!</>}
                    {saveStatus === 'error' && <><XCircle size={18} /> Retry?</>}
                    {saveStatus === 'idle' && <><Server size={18} /> Save & Connect</>}
                  </button>
               </form>
             </div>

          </div>

          {/* ============================================== */}
          {/* RIGHT COLUMN: ACTIVE ACCOUNTS & HEALTH */}
          {/* ============================================== */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
             
             <h3 style={{ margin: 0, color: '#fff', fontSize: '18px' }}>Active Connections</h3>
             
             {/* Saved Accounts List */}
             {activeBrokers.length === 0 ? (
               <div className="glass-card" style={{ textAlign: 'center', padding: '40px 20px', color: '#666' }}>
                 <Plug size={40} style={{ marginBottom: '10px', opacity: 0.5 }} />
                 <p>No broker connected.<br/>Add your details on the left.</p>
               </div>
             ) : (
               activeBrokers.map((b) => (
                 <div key={b.id} className="neon-card" style={{ padding: '20px', borderLeft: b.active === 1 ? '4px solid #10b981' : '4px solid #ef4444' }}>
                   
                   <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                       <div style={{ width: '40px', height: '40px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', color: '#3b82f6' }}>
                         {b.broker.charAt(0).toUpperCase()}
                       </div>
                       <div>
                         <h4 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>{b.client}</h4>
                         <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#a1a1aa', textTransform: 'capitalize' }}>ID: {b.userid} • {b.broker}</p>
                       </div>
                     </div>
                     
                     <button 
                       onClick={(e) => handleDeleteTrigger(b.broker, e)}
                       className="btn" 
                       style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '8px' }}
                       title="Remove Account"
                     >
                       <Trash2 size={18} />
                     </button>
                   </div>

                   <div style={{ marginTop: '20px', display: 'flex', gap: '20px', fontSize: '12px' }}>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                       <div className="live-indicator" style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%' }}></div>
                       <span style={{ color: '#10b981', fontWeight: 'bold' }}>Token Active</span>
                     </div>
                     <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#a1a1aa' }}>
                       <Server size={14} /> Synced
                     </div>
                   </div>

                 </div>
               ))
             )}

             {/* Connection Health UI */}
             <div className="glass-card" style={{ background: 'rgba(0,0,0,0.2)' }}>
                <h4 style={{ margin: '0 0 15px 0', fontSize: '14px', color: '#a1a1aa' }}>Server Health</h4>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Wifi size={18} color="#10b981" />
                      <div>
                        <div style={{ fontSize: '12px', color: '#a1a1aa' }}>Latency</div>
                        <div style={{ fontWeight: 'bold', color: '#10b981' }}>{latency} ms</div>
                      </div>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <Activity size={18} color="#3b82f6" />
                      <div>
                        <div style={{ fontSize: '12px', color: '#a1a1aa' }}>API Calls</div>
                        <div style={{ fontWeight: 'bold', color: '#3b82f6' }}>Safe</div>
                      </div>
                   </div>
                </div>
             </div>

          </div>

        </div>
      </main>
      
      <style>
        {`
          @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}
      </style>
    </div>
  );
};

export default Brokers;