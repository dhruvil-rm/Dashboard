import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios'; // Subscription fetch karne ke liye
import { 
  LayoutDashboard, Zap, Activity, BookOpen, Layers, History, Briefcase, 
  LifeBuoy, Settings, LogOut, Menu, X, Power, ShieldCheck, ShieldAlert
} from 'lucide-react';
import '../App.css';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  
  // ✅ DYNAMIC USER DATA STATES
  const [userName, setUserName] = useState('User');
  const [planInfo, setPlanInfo] = useState({ name: 'Loading...', status: 'Checking' });

  const closeMobileMenu = () => setIsMobileOpen(false);

  const initiateLogout = () => {
    setShowLogoutModal(true);
    closeMobileMenu();
  };

  const confirmLogout = () => {
    localStorage.clear(); // Saara data saaf
    navigate('/');
  };

  const handleLogoClick = () => {
    window.location.reload();
  };

  // ✅ FETCH USER & SUBSCRIPTION DATA
  useEffect(() => {
    // 1. Get Name from Login session
    const storedUser = localStorage.getItem('currentUser') || 'Dhruvil Matariya';
    setUserName(storedUser);

    // 2. Get Subscription from Backend
    const fetchSubscription = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/user-subscription/${storedUser}`);
        if (res.data.success) {
          setPlanInfo({
            name: res.data.plan_name,
            status: res.data.is_active ? 'Active' : 'Expired'
          });
        }
      } catch (error) {
        setPlanInfo({ name: 'Free Tier', status: 'Active' });
      }
    };

    fetchSubscription();
  }, []);

  const menuItems = [
    { 
      title: "Main Menu",
      items: [
        { icon: <LayoutDashboard size={20} />, text: "Dashboard", path: "/dashboard" },
        { icon: <Zap size={20} />, text: "Strategies", path: "/strategies" },
        { icon: <Activity size={20} />, text: "Live Positions", path: "/positions" },
        { icon: <BookOpen size={20} />, text: "Order Book", path: "/orders" },
      ]
    },
    // ✅ ONLY VISIBLE TO ADMIN (Matariya Dhruvil)
    {
      title: "System Control",
      isAdminOnly: true,
      items: [
        { icon: <ShieldAlert size={20} />, text: "Admin Panel", path: "/admin-control" },
      ]
    },
    // ✅ NAYA SECTION: ACCOUNT & BILLING
    {
      title: "Account & Billing",
      items: [
        { icon: <ShieldCheck size={20} />, text: "Upgrade Plan", path: "/pricing" },
      ]
    },
    {
      title: "Analysis & Tools",
      items: [
        { icon: <Layers size={20} />, text: "Option Chain", path: "/option-chain" },
        { icon: <History size={20} />, text: "Backtesting", path: "/backtest" },
      ]
    },
    {
      title: "Setup & Help",
      items: [
        { icon: <Briefcase size={20} />, text: "Broker Setup", path: "/brokers" },
        { icon: <LifeBuoy size={20} />, text: "Help & Support", path: "/support" },
      ]
    }
  ];

  return (
    <>
      <button className="mobile-menu-btn" onClick={() => setIsMobileOpen(!isMobileOpen)} style={{ zIndex: 1000 }}>
        {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {isMobileOpen && <div className="mobile-overlay" onClick={closeMobileMenu}></div>}

      {/* --- LOGOUT MODAL --- */}
      {showLogoutModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0, 0, 0, 0.85)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-card" style={{ width: '90%', maxWidth: '400px', border: '1px solid #ef4444', boxShadow: '0 0 50px rgba(239, 68, 68, 0.1)', textAlign: 'center', padding: '30px', background: '#09090b' }}>
             <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'center' }}>
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '15px', borderRadius: '50%', border: '1px solid #ef4444' }}>
                   <Power size={40} color="#ef4444" />
                </div>
             </div>
             <h2 style={{ color: '#ef4444', fontFamily: 'monospace', letterSpacing: '2px', margin: '0 0 10px 0' }}>TERMINATE SESSION?</h2>
             <div style={{ display: 'flex', gap: '15px' }}>
                <button onClick={() => setShowLogoutModal(false)} className="btn" style={{ flex: 1, border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', color: 'white' }}>ABORT</button>
                <button onClick={confirmLogout} className="btn" style={{ flex: 1, background: '#ef4444', color: 'white', border: 'none', boxShadow: '0 0 15px rgba(239, 68, 68, 0.4)' }}>CONFIRM</button>
             </div>
          </div>
        </div>
      )}

      <div className={`sidebar ${isMobileOpen ? 'mobile-open' : ''}`}>
        <div className="logo-area" onClick={handleLogoClick} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap size={24} color="#3b82f6" fill="#3b82f6" /> 
            <span style={{ fontSize: '20px', fontWeight: 'bold' }}>AlgoDealer<span style={{ color: '#3b82f6' }}>.ai</span></span>
          </div>
          <div className="mobile-close-btn" onClick={(e) => { e.stopPropagation(); closeMobileMenu(); }}><X size={24} /></div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', paddingRight: '5px' }}>
          {menuItems.map((section, index) => {
            // ✅ LOGIN NAME CHECK FOR ADMIN ACCESS
            if (section.isAdminOnly && userName !== "Matariya Dhruvil") {
              return null;
            }

            return (
              <div key={index} style={{ marginBottom: '25px' }}>
                <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#666', textTransform: 'uppercase', marginBottom: '10px', paddingLeft: '12px' }}>{section.title}</div>
                {section.items.map((item, idx) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <Link to={item.path} key={idx} onClick={closeMobileMenu} className={`nav-item ${isActive ? 'active' : ''}`}>
                      {item.icon} <span>{item.text}</span>
                      {isActive && <div style={{ marginLeft: 'auto', width: '6px', height: '6px', borderRadius: '50%', background: '#3b82f6' }}></div>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* --- DYNAMIC USER PROFILE SECTION (Clickable to Pricing) --- */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '15px', marginTop: '10px' }}>
          <Link to="/pricing" style={{ textDecoration: 'none', color: 'inherit' }} onClick={closeMobileMenu}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '15px', border: '1px solid rgba(59, 130, 246, 0.2)', cursor: 'pointer' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(45deg, #3b82f6, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold', color: 'white' }}>
                  {userName.substring(0, 2).toUpperCase()}
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', whiteSpace: 'nowrap', color: '#fff', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {userName} <ShieldCheck size={12} color="#3b82f6" />
                  </div>
                  <div style={{ fontSize: '10px', color: planInfo.status === 'Active' ? '#10b981' : '#ef4444' }}>
                    {planInfo.name} • {planInfo.status}
                  </div>
                </div>
            </div>
          </Link>

          <Link to="/settings" className="nav-item" onClick={closeMobileMenu}><Settings size={20} /> <span>Settings</span></Link>
          <div onClick={initiateLogout} className="nav-item" style={{ color: '#ef4444', cursor: 'pointer', marginTop: '5px' }}><LogOut size={20} /> <span>Logout</span></div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;