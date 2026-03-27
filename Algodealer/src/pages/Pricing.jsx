import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import { Check, Zap, Crown, Rocket, ShieldCheck, UserCircle } from 'lucide-react';
import '../App.css';

const Pricing = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUserData, setCurrentUserData] = useState(null); // ✅ Current Plan Tracking

  const currentUser = localStorage.getItem('currentUser') || 'Dhruvil Matariya';

  // 1. Fetch Plans and Current User Subscription
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch All Plans (Database se dynamic plans aayenge)
        const plansRes = await axios.get('http://localhost:5000/api/get-plans');
        
        // Fetch Current User Subscription Details
        const subRes = await axios.get(`http://localhost:5000/api/user-subscription/${currentUser}`);

        if (plansRes.data.success) setPlans(plansRes.data.data);
        if (subRes.data.success) setCurrentUserData(subRes.data);
        
      } catch (err) {
        console.error("Data fetch failed", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentUser]);

  // ✅ Upgrade Logic linked to User Profile
  const handleUpgrade = async (plan) => {
    if (plan.name === currentUserData?.plan_name) {
      alert("Bhai, aap pehle se hi is plan par ho!");
      return;
    }

    const confirmUpgrade = window.confirm(`Confirm upgrade to ${plan.name} for ${currentUser}?`);
    
    if (confirmUpgrade) {
      alert(`🚀 Redirecting ${currentUser} to Secure Payment Gateway for ${plan.name}...`);
      // Yahan aapka Stripe/Razorpay integration call hoga
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        
        {/* --- USER PROFILE INFO HEADER --- */}
        <div className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 25px', marginBottom: '30px', borderLeft: '4px solid #3b82f6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <UserCircle size={40} color="#3b82f6" />
            <div>
              <h3 style={{ margin: 0 }}>{currentUser}</h3>
              <p style={{ margin: 0, fontSize: '12px', color: '#a1a1aa' }}>
                Account Status: <span style={{ color: '#10b981' }}>{currentUserData?.is_active ? 'VERIFIED' : 'GUEST'}</span>
              </p>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontSize: '11px', color: '#a1a1aa' }}>CURRENT PLAN</p>
            <h4 style={{ margin: 0, color: '#3b82f6' }}>{currentUserData?.plan_name || 'Free Tier'}</h4>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '50px' }}>
          <h1 style={{ fontSize: '36px', marginBottom: '10px' }}>Choose Your <span style={{ color: '#3b82f6' }}>Trading Power</span></h1>
          <p style={{ color: '#a1a1aa' }}>Select a plan that fits your strategy and scale your trading today.</p>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center' }}>Loading Plans...</p>
        ) : (
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
            gap: '30px',
            maxWidth: '1200px',
            margin: '0 auto'
          }}>
            {plans.map((plan) => {
              const isCurrentPlan = plan.name === currentUserData?.plan_name;
              
              // Dynamic Pricing Logic based on DB duration
              const planPrice = plan.name.toLowerCase().includes('free') ? '0' : (plan.duration === 365 ? '9,999' : '1,999');

              return (
                <div key={plan.id} className="glass-card" style={{ 
                  padding: '40px 30px', 
                  position: 'relative', 
                  border: isCurrentPlan ? '2px solid #10b981' : (plan.name.toLowerCase().includes('pro') ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.1)'),
                  display: 'flex',
                  flexDirection: 'column',
                  transform: isCurrentPlan ? 'scale(1.02)' : 'none',
                  transition: '0.3s'
                }}>
                  {isCurrentPlan && (
                    <div style={{ position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%)', background: '#10b981', color: 'white', padding: '4px 15px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>
                      YOUR ACTIVE PLAN
                    </div>
                  )}

                  <div style={{ marginBottom: '25px' }}>
                    {plan.name.toLowerCase().includes('silver') ? <Zap color="#3b82f6" size={32} /> : plan.name.toLowerCase().includes('pro') ? <Crown color="#f59e0b" size={32} /> : <Rocket color="#10b981" size={32} />}
                    <h2 style={{ margin: '15px 0 5px 0' }}>{plan.name}</h2>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', margin: 0 }}>
                      ₹{planPrice} 
                      <span style={{ fontSize: '14px', color: '#666', fontWeight: 'normal' }}> / {plan.duration} Days</span>
                    </p>
                  </div>

                  <div style={{ flex: 1 }}>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px', fontSize: '14px' }}>
                        <Check size={18} color="#10b981" /> {plan.strategies} Active Strategies
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px', fontSize: '14px' }}>
                        <Check size={18} color="#10b981" /> Max {plan.lot_size} Lots per Trade
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px', fontSize: '14px' }}>
                        <Check size={18} color="#10b981" /> {plan.reentry} Daily Re-entries
                      </li>
                      <li style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px', fontSize: '14px' }}>
                        <Check size={18} color="#10b981" /> Professional Trading Tools
                      </li>
                    </ul>
                  </div>

                  <button 
                    onClick={() => handleUpgrade(plan)}
                    disabled={isCurrentPlan}
                    className="btn" 
                    style={{ 
                      marginTop: '30px', 
                      width: '100%', 
                      background: isCurrentPlan ? '#10b981' : (plan.name.toLowerCase().includes('pro') ? '#3b82f6' : 'rgba(255,255,255,0.05)'),
                      color: 'white',
                      height: '50px',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      cursor: isCurrentPlan ? 'default' : 'pointer'
                    }}
                  >
                    {isCurrentPlan ? 'Plan Active' : 'Upgrade Now'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ marginTop: '50px', textAlign: 'center', opacity: 0.6 }}>
          <p style={{ fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <ShieldCheck size={14} /> Secure Payment Gateway Integration Required
          </p>
        </div>
      </main>
    </div>
  );
};

export default Pricing;