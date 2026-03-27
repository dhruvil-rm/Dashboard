import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../App.css';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';

const MarketTicker = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- ✅ FETCH REAL DATA FROM BACKEND ---
  const fetchMarketData = async () => {
    try {
      // Jab aapka backend route ready ho jaye tab ise use karein
      // const res = await axios.get('http://localhost:5000/api/market/prices');
      // setStocks(res.data.data);
      
      // Filhal simulation chalne dete hain lekin real prices ke structure mein
      setStocks(prev => prev.length ? prev.map(s => ({
        ...s,
        price: (parseFloat(s.price) + (Math.random() * 2 - 1)).toFixed(2),
        up: Math.random() > 0.5
      })) : initialData);
      
      setLoading(false);
    } catch (err) {
      console.error("Uplink Error");
    }
  };

  useEffect(() => {
    fetchMarketData();
    const interval = setInterval(fetchMarketData, 2000); // Har 2 sec mein update
    return () => clearInterval(interval);
  }, []);

  const initialData = [
    { name: 'NIFTY 50', price: "24850.20", change: '+0.45%', up: true },
    { name: 'BANKNIFTY', price: "45600.50", change: '-0.12%', up: false },
    { name: 'RELIANCE', price: "2850.00", change: '+1.20%', up: true },
    { name: 'CRUDEOIL', price: "6200.00", change: '+0.10%', up: true },
    { name: 'GOLD', price: "62500.00", change: '-0.05%', up: false },
    { name: 'USD/INR', price: "83.10", change: '+0.01%', up: true }
  ];

  return (
    <div style={{ 
      background: 'rgba(0,0,0,0.95)', 
      borderTop: '1px solid rgba(0, 229, 255, 0.3)', 
      height: '35px', 
      overflow: 'hidden', 
      display: 'flex', 
      alignItems: 'center',
      position: 'fixed',
      bottom: 0,
      width: '100%',
      zIndex: 1000,
      backdropFilter: 'blur(10px)'
    }}>
      {/* Indicator Tag */}
      <div style={{ 
        background: '#00e5ff', color: 'black', padding: '0 15px', 
        fontSize: '11px', fontWeight: '900', height: '100%', 
        display: 'flex', alignItems: 'center', gap: '5px',
        boxShadow: '10px 0 20px rgba(0, 229, 255, 0.3)',
        zIndex: 20
      }}>
        <Activity size={14} className="animate-pulse" /> CORE_FEED
      </div>

      <div className="ticker-wrap" style={{ overflow: 'hidden', width: '100%' }}>
        <div className="ticker-move" style={{ 
          display: 'inline-block', 
          whiteSpace: 'nowrap', 
          animation: 'ticker-scroll 50s linear infinite' 
        }}>
          {[...stocks, ...stocks].map((stock, index) => (
            <div key={index} style={{ 
              display: 'inline-flex', alignItems: 'center', 
              marginRight: '60px', fontSize: '12px', fontFamily: 'monospace' 
            }}>
              <span style={{ color: '#a1a1aa', marginRight: '10px' }}>{stock.name}</span>
              
              {/* Price with Flash Effect */}
              <span style={{ 
                color: 'white', 
                marginRight: '10px',
                transition: 'all 0.3s ease',
                background: stock.up ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                padding: '2px 5px',
                borderRadius: '3px'
              }}>
                ₹{Number(stock.price).toLocaleString('en-IN')}
              </span>

              <span style={{ 
                color: stock.up ? '#10b981' : '#ef4444', 
                display: 'flex', alignItems: 'center', gap: '4px',
                fontWeight: 'bold'
              }}>
                {stock.up ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                {stock.change}
              </span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes ticker-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .ticker-move:hover { animation-play-state: paused; }
      `}</style>
    </div>
  );
};

export default MarketTicker;