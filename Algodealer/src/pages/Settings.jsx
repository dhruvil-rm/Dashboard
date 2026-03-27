import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import '../App.css';
import { 
  User, Bell, Shield, Sliders, Save, Smartphone, 
  Cpu, Power, Activity, Target, TrendingUp 
} from 'lucide-react';
import Swal from 'sweetalert2';

const Settings = () => {
  const [isSaving, setIsSaving] = useState(false);
  
  const [config, setConfig] = useState({
    displayName: '',
    email: '',
    telegramAlerts: false,
    emailAlerts: false,
    maxDailyLoss: 5000,
    dailyProfitTarget: 2000, // New Field
    tradingActive: true,      // Replaces Kill Switch (Logic inverted for better feel)
    botToken: ''
  });

  const fetchSettings = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/admin/get-settings');
      if (res.data.success) {
        setConfig(res.data.data);
      }
    } catch (e) { console.error("Core settings fetch error"); }
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleToggle = async (key) => {
    const newVal = !config[key];
    const updatedConfig = { ...config, [key]: newVal };
    setConfig(updatedConfig);
    try {
      await axios.post('http://localhost:5000/api/admin/update-settings', updatedConfig);
    } catch (e) { console.error("Auto-sync failed"); }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await axios.post('http://localhost:5000/api/admin/update-settings', config);
      if (res.data.success) {
        Swal.fire({
          icon: 'success',
          title: 'CORE SYNCHRONIZED',
          text: 'Financial Protocols Updated!',
          background: '#1a1a1a',
          color: '#fff',
          confirmButtonColor: '#00e5ff'
        });
      }
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'UPLINK FAILED', background: '#1a1a1a', color: '#fff' });
    } finally { setIsSaving(false); }
  };

  const neonCyan = '#00e5ff';
  const neonGreen = '#10b981';
  
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        
        {/* --- HEADER --- */}
        <div style={{ marginBottom: '30px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Sliders size={24} color={neonCyan} />
              <h2 style={{ margin: 0, letterSpacing: '1px', textTransform: 'uppercase' }}>Command Center</h2>
            </div>
            <p style={{ color: '#a1a1aa', fontSize: '12px', fontFamily: 'monospace', marginTop: '5px' }}>
              // SECURE_ACCESS: GRANTED // TARGET_ENGINE: ACTIVE // ENCRYPTION: AES-256
            </p>
        </div>

        <div className="strategy-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '25px' }}>
            
            {/* --- COLUMN 1: PROFILE & ALERTS --- */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
              
              <div className="glass-card sci-fi-border" style={{ textAlign: 'center', padding: '30px' }}>
                 <div style={{ position: 'relative', width: '80px', height: '80px', margin: '0 auto 15px' }}>
                    <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: `linear-gradient(45deg, ${neonCyan}, #2962ff)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold', color: 'white', boxShadow: `0 0 20px rgba(0, 229, 255, 0.3)` }}>
                        {config.displayName ? config.displayName.substring(0,2).toUpperCase() : 'AD'}
                    </div>
                 </div>
                 <h3 style={{ margin: 0 }}>{config.displayName || 'ADMIN'}</h3>
                 <span style={{ fontSize: '10px', color: neonCyan, border: `1px solid ${neonCyan}`, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>Root Access</span>

                 <div style={{ marginTop: '20px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div>
                       <label style={{ fontSize: '11px', color: '#a1a1aa' }}>UPLINK NAME</label>
                       <input type="text" value={config.displayName} onChange={(e) => setConfig({...config, displayName: e.target.value})} className="glass-input" style={{ width: '100%', marginTop: '5px' }} />
                    </div>
                    <div>
                       <label style={{ fontSize: '11px', color: '#a1a1aa' }}>ADMIN EMAIL</label>
                       <input type="email" value={config.email} onChange={(e) => setConfig({...config, email: e.target.value})} className="glass-input" style={{ width: '100%', marginTop: '5px' }} />
                    </div>
                 </div>
              </div>

              <div className="glass-card">
                 <h4 style={{ margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '8px', color: '#eab308' }}>
                    <Bell size={18} /> Alert Protocols
                 </h4>
                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                       <div style={{ fontSize: '14px' }}>Telegram Signals</div>
                       <div style={{ fontSize: '11px', color: '#a1a1aa' }}>Real-time execution alerts</div>
                    </div>
                    <div onClick={() => handleToggle('telegramAlerts')} style={{ width: '40px', height: '20px', background: config.telegramAlerts ? neonCyan : '#333', borderRadius: '20px', position: 'relative', cursor: 'pointer', transition: '0.3s' }}>
                       <div style={{ width: '16px', height: '16px', background: 'white', borderRadius: '50%', position: 'absolute', top: '2px', left: config.telegramAlerts ? '22px' : '2px', transition: '0.3s' }}></div>
                    </div>
                 </div>
                 {config.telegramAlerts && (
                    <div className="animate-fade-in" style={{ marginTop: '15px' }}>
                       <label style={{ fontSize: '11px', color: '#a1a1aa' }}>ENCRYPTED BOT TOKEN</label>
                       <input type="password" value={config.botToken} onChange={(e) => setConfig({...config, botToken: e.target.value})} className="glass-input" style={{ width: '100%', marginTop: '5px', fontSize: '10px' }} />
                    </div>
                 )}
              </div>
            </div>

            {/* --- COLUMN 2: FINANCIAL GUARD (THE HEART) --- */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
              
              <div className="glass-card sci-fi-border" style={{ borderLeft: `4px solid ${neonGreen}` }}>
                 <h4 style={{ margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '8px', color: neonGreen }}>
                    <Shield size={18} /> Financial Guard Protocols
                 </h4>
                 
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div>
                       <label style={{ fontSize: '11px', color: '#a1a1aa' }}>DAILY PROFIT GOAL (₹)</label>
                       <div style={{ position: 'relative' }}>
                          <Target size={14} style={{ position: 'absolute', left: '10px', top: '12px', color: neonGreen }} />
                          <input type="number" value={config.dailyProfitTarget} onChange={(e) => setConfig({...config, dailyProfitTarget: e.target.value})} className="glass-input" style={{ width: '100%', paddingLeft: '30px', marginTop: '5px', borderColor: neonGreen, color: neonGreen, fontWeight: 'bold' }} />
                       </div>
                    </div>

                    <div>
                       <label style={{ fontSize: '11px', color: '#a1a1aa' }}>MAX DAILY LOSS (₹)</label>
                       <div style={{ position: 'relative' }}>
                          <TrendingUp size={14} style={{ position: 'absolute', left: '10px', top: '12px', color: '#ef4444', transform: 'rotate(180deg)' }} />
                          <input type="number" value={config.maxDailyLoss} onChange={(e) => setConfig({...config, maxDailyLoss: e.target.value})} className="glass-input" style={{ width: '100%', paddingLeft: '30px', marginTop: '5px', borderColor: '#ef4444', color: '#ef4444', fontWeight: 'bold' }} />
                       </div>
                    </div>
                 </div>

                 {/* Master Execution Engine Toggle */}
                 <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '8px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                       <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Power size={18} color={config.tradingActive ? neonCyan : '#555'} />
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 'bold' }}>ALGO EXECUTION ENGINE</div>
                            <div style={{ fontSize: '10px', color: config.tradingActive ? neonGreen : '#ef4444' }}>{config.tradingActive ? '● SYSTEM_ARMED' : '○ SYSTEM_DISARMED'}</div>
                          </div>
                       </div>
                       <div onClick={() => handleToggle('tradingActive')} style={{ width: '45px', height: '22px', background: config.tradingActive ? neonCyan : '#333', borderRadius: '20px', position: 'relative', cursor: 'pointer', transition: '0.3s' }}>
                          <div style={{ width: '18px', height: '18px', background: 'white', borderRadius: '50%', position: 'absolute', top: '2px', left: config.tradingActive ? '25px' : '2px', transition: '0.3s' }}></div>
                       </div>
                    </div>
                 </div>
              </div>

              <div className="glass-card">
                 <h4 style={{ margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Cpu size={18} color={neonCyan} /> System Status
                 </h4>
                 <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="glass-input" style={{ fontSize: '11px', textAlign: 'center' }}>
                      <div style={{ color: '#666' }}>LATENCY</div>
                      <div style={{ color: neonGreen, fontWeight: 'bold' }}>12ms</div>
                    </div>
                    <div className="glass-input" style={{ fontSize: '11px', textAlign: 'center' }}>
                      <div style={{ color: '#666' }}>UPLINK</div>
                      <div style={{ color: neonGreen, fontWeight: 'bold' }}>STABLE</div>
                    </div>
                 </div>

                 <button 
                   onClick={handleSave} 
                   disabled={isSaving} 
                   className="btn" 
                   style={{ width: '100%', marginTop: '20px', background: neonCyan, color: 'black', fontWeight: '900', boxShadow: `0 0 20px ${neonCyan}44` }}
                 >
                   {isSaving ? "SYNCING PROTOCOLS..." : "APPLY ALL CONFIGURATIONS"}
                 </button>
              </div>

            </div>
        </div>
      </main>
    </div>
  );
};

export default Settings;