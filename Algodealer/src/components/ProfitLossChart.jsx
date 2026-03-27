import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import '../App.css'; 

const ProfitLossChart = ({ isPrivacyMode }) => {
  const [chartData, setChartData] = useState([{ xLabel: '09:15', pnl: 0 }]);
  const [activeFilter, setActiveFilter] = useState('1D');

  // ✅ API se data fetch karna based on selected filter
  const fetchChartData = async (filter) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/chart-data?filter=${filter}`);
      if (response.data.success && response.data.data.length > 0) {
        setChartData(response.data.data);
      }
    } catch (error) {
      console.error("Failed to load chart data", error);
    }
  };

  useEffect(() => {
    fetchChartData(activeFilter); 
    const interval = setInterval(() => fetchChartData(activeFilter), 60000); // 1 min auto-refresh
    return () => clearInterval(interval);
  }, [activeFilter]);

  // ✅ Gradient Offset logic: Chart ko profit/loss point par color split karne ke liye
  const gradientOffset = () => {
    if (chartData.length === 0) return 0;
    const dataMax = Math.max(...chartData.map((i) => i.pnl));
    const dataMin = Math.min(...chartData.map((i) => i.pnl));

    if (dataMax <= 0) return 0; // Pura chart loss mein hai
    if (dataMin >= 0) return 1; // Pura chart profit mein hai

    return dataMax / (dataMax - dataMin);
  };
  
  const off = gradientOffset();

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const pnlValue = payload[0].value;
      const isProfit = pnlValue >= 0;
      return (
        <div style={{ 
          background: 'rgba(20, 20, 20, 0.95)', 
          border: `1px solid ${isProfit ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)'}`, 
          padding: '10px 15px', 
          borderRadius: '10px', 
          boxShadow: '0 4px 20px rgba(0,0,0,0.5)', 
          minWidth: '120px' 
        }}>
          <p style={{ color: '#a1a1aa', fontSize: '12px', margin: 0, marginBottom: '5px' }}>
            {activeFilter === '1D' ? 'Time:' : 'Date:'} {label}
          </p>
          <p style={{ color: isProfit ? '#10b981' : '#ef4444', fontSize: '16px', fontWeight: 'bold', margin: 0 }}>
            {isPrivacyMode ? '₹ ****' : `${pnlValue >= 0 ? '+' : ''}₹${pnlValue.toLocaleString('en-IN')}`}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-card" style={{ height: '450px', display: 'flex', flexDirection: 'column', padding: '20px' }}>
      
      <div className="flex-row" style={{ marginBottom: '20px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
           <h3 style={{ margin: 0, fontSize: '18px' }}>Performance Analytics</h3>
           <p style={{ fontSize: '12px', color: '#a1a1aa', margin: '5px 0 0' }}>
             {activeFilter === '1D' ? 'Intraday Live MTM Update' : `${activeFilter} Historical Growth`}
           </p>
        </div>
        
        {/* ✅ Navigation Filters */}
        <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '4px', display: 'flex', gap: '2px' }}>
          {['1D', '1W', '1M', 'YTD'].map((filter) => (
             <button 
               key={filter} 
               onClick={() => setActiveFilter(filter)}
               style={{
                 background: activeFilter === filter ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                 color: activeFilter === filter ? '#3b82f6' : '#666',
                 border: 'none', 
                 padding: '6px 16px', 
                 borderRadius: '6px', 
                 fontSize: '12px',
                 cursor: 'pointer', 
                 fontWeight: 'bold', 
                 transition: 'all 0.3s ease'
               }}>
               {filter}
             </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, width: '100%', minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="splitColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset={off} stopColor="#10b981" stopOpacity={0.3} />
                <stop offset={off} stopColor="#10b981" stopOpacity={0} />
                <stop offset={off} stopColor="#ef4444" stopOpacity={0} />
                <stop offset={off} stopColor="#ef4444" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
            
            <XAxis 
              dataKey="xLabel" 
              stroke="#555" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false}
              minTickGap={30} 
            />
            
            <YAxis 
              stroke="#555" 
              fontSize={11} 
              tickLine={false} 
              axisLine={false} 
              hide={isPrivacyMode} 
              tickFormatter={(val) => `₹${val}`}
            />
            
            <Tooltip 
              content={<CustomTooltip />} 
              cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1, strokeDasharray: '4 4' }} 
            />
            
            <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="3 3" />
            
            <Area 
              type="monotone" 
              dataKey="pnl" 
              stroke={off === 1 ? "#10b981" : off === 0 ? "#ef4444" : "rgba(255,255,255,0.2)"} 
              fill="url(#splitColor)" 
              strokeWidth={2} 
              animationDuration={1000}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ProfitLossChart;