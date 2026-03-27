import React, { useState, useEffect } from 'react';
import axios from 'axios'; 
import Sidebar from '../components/Sidebar';
import '../App.css';
import { 
  LifeBuoy, MessageSquare, FileText, 
  ChevronDown, ChevronUp, Send, CheckCircle, Search, 
  Zap, Server, Activity, ExternalLink, Cpu, Wifi
} from 'lucide-react';

const Support = () => {
  const [openFaq, setOpenFaq] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ticketSent, setTicketSent] = useState(false);
  const [ticketId, setTicketId] = useState('');
  
  // ✅ NEW: System Health State
  const [health, setHealth] = useState({
    status: 'SCANNING', db: '...', broker: '...', latency: '0'
  });

  const [formData, setFormData] = useState({
    category: 'CRITICAL: API DISCONNECT',
    subject: '',
    message: ''
  });

  // ✅ NEW: Fetch System Health on Load and Interval
  const fetchHealth = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/system-status');
      if (res.data.success) {
        setHealth({
          status: res.data.status,
          db: res.data.db,
          broker: res.data.broker,
          latency: res.data.latency
        });
      }
    } catch (err) {
      setHealth({ status: 'CRITICAL', db: 'OFFLINE', broker: 'ERROR', latency: '999' });
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const toggleFaq = (id) => setOpenFaq(openFaq === id ? null : id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const submissionData = {
      client: localStorage.getItem('currentUser') || 'Dhruvil Matariya',
      ...formData
    };

    try {
      const res = await axios.post('http://localhost:5000/api/support/submit-ticket', submissionData);
      if (res.data.success) {
        setTicketId(`TXN-${res.data.ticketId}-ALPHA`);
        setTicketSent(true);
      }
    } catch (err) {
      alert("⚠️ UPLINK FAILED: Could not connect to Command Center.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const neonCyan = '#00e5ff';
  const neonBlue = '#2962ff';
  const statusColor = health.status === 'NOMINAL' ? neonCyan : (health.status === 'CRITICAL' ? '#ef4444' : '#eab308');

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        
        <div style={{ textAlign: 'center', marginBottom: '30px', padding: '20px 0' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <Cpu size={24} color={neonCyan} />
              <h2 style={{ fontSize: '24px', margin: 0, letterSpacing: '2px' }} className="neon-text-glow">
                OPERATIONS <span style={{ color: neonCyan }}>CENTER</span>
              </h2>
            </div>
            <p style={{ color: '#a1a1aa', fontFamily: 'monospace', fontSize: '12px' }}>:: INITIATE SUPPORT SEQUENCE ::</p>
        </div>

        {/* ✅ UPDATED: REAL DIAGNOSTICS PANEL */}
        <div className="glass-card scanning-effect" style={{ padding: '15px 25px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', marginBottom: '30px', border: `1px solid ${statusColor}`, background: 'rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ position: 'relative' }}>
                <div className="live-indicator" style={{ background: statusColor, boxShadow: `0 0 10px ${statusColor}` }}></div>
              </div>
              <span style={{ fontWeight: 'bold', fontSize: '14px', color: statusColor, letterSpacing: '1px' }}>SYSTEM DIAGNOSTICS: {health.status}</span>
            </div>
            
            <div style={{ display: 'flex', gap: '30px', fontSize: '12px', color: '#a1a1aa', fontFamily: 'monospace' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Server size={14} color={neonCyan} /> DB: <span style={{ color: 'white' }}>{health.db}</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Wifi size={14} color={neonCyan} /> LATENCY: <span style={{ color: 'white' }}>{health.latency}ms</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Zap size={14} color={neonCyan} /> BROKER: <span style={{ color: 'white' }}>{health.broker}</span></div>
            </div>
        </div>

        <div className="strategy-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                  <div className="glass-card sci-fi-border" style={{ padding: '20px', textAlign: 'center' }}>
                    <MessageSquare size={28} color={neonBlue} />
                    <h4 style={{ margin: '10px 0 0', color: neonBlue }}>SECURE CHAT</h4>
                  </div>
                  <div className="glass-card sci-fi-border" style={{ padding: '20px', textAlign: 'center' }}>
                    <FileText size={28} color={neonCyan} />
                    <h4 style={{ margin: '10px 0 0', color: neonCyan }}>DOCS</h4>
                  </div>
              </div>

              <div>
                  <h3 style={{ fontSize: '16px', marginBottom: '15px', fontFamily: 'monospace', color: neonCyan }}>:: KNOWLEDGE BASE ::</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {[
                      { q: "STRATEGY_PAUSED_ERROR", a: "Automatic failsafe triggered. Check broker margin limits." },
                      { q: "INVALID_TOKEN_PROTOCOL", a: "Initiate 'Re-Connect' sequence in Broker Setup." }
                    ].map((faq, i) => (
                       <div key={i} className="glass-card sci-fi-border" style={{ padding: '15px', cursor: 'pointer' }} onClick={() => toggleFaq(i)}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                             <span style={{ fontSize: '13px', color: 'white', fontFamily: 'monospace' }}>[{faq.q}]</span>
                             {openFaq === i ? <ChevronUp size={16} color={neonCyan} /> : <ChevronDown size={16} color="#666" />}
                          </div>
                          {openFaq === i && <p style={{ fontSize: '12px', color: neonCyan, marginTop: '10px', fontFamily: 'monospace' }}>&gt; {faq.a}</p>}
                       </div>
                    ))}
                  </div>
              </div>
            </div>

            <div className="glass-card sci-fi-border" style={{ height: 'fit-content', background: 'rgba(0,0,0,0.6)' }}>
              <div style={{ borderBottom: `1px solid rgba(239, 68, 68, 0.3)`, paddingBottom: '15px', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px', color: '#ef4444' }}>
                    <LifeBuoy size={20} /> PRIORITY UPLINK
                  </h3>
              </div>

              {ticketSent ? (
                  <div style={{ textAlign: 'center', padding: '30px 0' }}>
                    <CheckCircle size={40} color="#10b981" />
                    <h3 style={{ color: '#10b981', fontFamily: 'monospace' }}>TRANSMISSION COMPLETE</h3>
                    <p style={{ color: '#a1a1aa', fontSize: '12px' }}>REF ID: {ticketId}</p>
                    <button onClick={() => setTicketSent(false)} className="btn" style={{ marginTop: '20px', border: '1px solid #10b981', color: '#10b981' }}>RESET UPLINK</button>
                  </div>
              ) : (
                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                       <label style={{ fontSize: '11px', color: neonCyan }}>// ISSUE CATEGORY</label>
                       <select 
                        className="glass-input sci-fi-input" 
                        style={{ width: '100%', marginTop: '5px' }}
                        value={formData.category}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                       >
                          <option>CRITICAL: API DISCONNECT</option>
                          <option>CRITICAL: EXECUTION FAILURE</option>
                          <option>BILLING INQUIRY</option>
                       </select>
                    </div>
                    <div>
                       <label style={{ fontSize: '11px', color: neonCyan }}>// SUBJECT_LINE</label>
                       <input 
                        type="text" 
                        placeholder="Summary..." 
                        className="glass-input sci-fi-input" 
                        style={{ width: '100%', marginTop: '5px' }}
                        required 
                        value={formData.subject}
                        onChange={(e) => setFormData({...formData, subject: e.target.value})}
                       />
                    </div>
                    <div>
                       <label style={{ fontSize: '11px', color: neonCyan }}>// DETAILED_LOG</label>
                       <textarea 
                        rows="4" 
                        placeholder="Awaiting input..." 
                        className="glass-input sci-fi-input" 
                        style={{ width: '100%', marginTop: '5px' }}
                        required 
                        value={formData.message}
                        onChange={(e) => setFormData({...formData, message: e.target.value})}
                       />
                    </div>
                    <button type="submit" disabled={isSubmitting} className="btn" style={{ background: isSubmitting ? '#333' : neonBlue, color: 'white', justifyContent: 'center' }}>
                       {isSubmitting ? <><Wifi size={16} className="animate-spin" style={{marginRight: '10px'}}/> UPLOADING...</> : <><Send size={16} style={{marginRight: '10px'}}/> INITIATE TRANSMISSION</>}
                    </button>
                  </form>
              )}
            </div>
        </div>
      </main>
    </div>
  );
};

export default Support;