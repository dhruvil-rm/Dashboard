import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import '../App.css';
import { 
  Search, CheckCircle, XCircle, Clock, 
  ArrowUpRight, ArrowDownRight, Download, Calendar 
} from 'lucide-react';

const Orders = () => {
  const [filter, setFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  
  const todayDate = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayDate);
  
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const dateInputRef = useRef(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/get-orders');
        if (response.data.success) {
          setOrders(response.data.data);
        }
      } catch (error) {
        console.error("Database fetch error");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 10000);
    return () => clearInterval(interval);
  }, []);

  const filteredOrders = orders.filter(order => {
    const matchesFilter = filter === 'All' || order.status === filter;
    const matchesSearch = order.symbol.toLowerCase().includes(searchTerm.toLowerCase());
    const orderDate = order.date ? order.date.split('T')[0] : '';
    const matchesDate = orderDate === selectedDate;
    return matchesFilter && matchesSearch && matchesDate;
  });

  const handleDownload = () => {
    const headers = "Date,Time,Symbol,Type,Qty,Price,Status\n";
    const rows = filteredOrders.map(o => 
      `${o.date ? o.date.split('T')[0] : 'N/A'},${o.time},${o.symbol},${o.type},${o.qty},${o.price},${o.status}`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Orders_${selectedDate}.csv`; 
    a.click();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Executed': return 'rgba(16, 185, 129, 0.2)';
      case 'Rejected': return 'rgba(239, 68, 68, 0.2)';
      case 'Pending': return 'rgba(234, 179, 8, 0.2)';
      default: return 'rgba(255, 255, 255, 0.1)';
    }
  };

  const getStatusTextColor = (status) => {
    switch (status) {
      case 'Executed': return '#10b981';
      case 'Rejected': return '#ef4444';
      case 'Pending': return '#eab308';
      default: return 'white';
    }
  };

  return (
    <div className="app-container">
      {/* 🛡️ ULTRA-STRICT CSS TO HIDE BROWSER ICONS */}
      <style>
        {`
          /* Hide 'X' Clear Button across all Webkit browsers (Chrome, Edge, Safari) */
          input[type="date"]::-webkit-clear-button {
            -webkit-appearance: none !important;
            display: none !important;
            margin: 0 !important;
          }
          /* Hide Spin buttons */
          input[type="date"]::-webkit-inner-spin-button {
            -webkit-appearance: none !important;
            display: none !important;
          }
          /* Keep only the Calendar icon active but style it */
          input[type="date"]::-webkit-calendar-picker-indicator {
            cursor: pointer;
            filter: invert(0.6);
          }
          /* Specific fix for some Edge versions */
          input[type="date"]::-ms-clear {
            display: none !important;
          }
        `}
      </style>

      <Sidebar />
      <main className="main-content">
        <div className="flex-row" style={{ flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <h2 style={{ margin: 0 }}>Order Book</h2>
            <p style={{ color: '#a1a1aa', fontSize: '14px', marginTop: '5px' }}>
              Algo executions for {selectedDate === todayDate ? 'Today' : selectedDate}
            </p>
          </div>
          <div className="flex-gap">
            <div style={{ padding: '8px 15px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.3)', color: '#3b82f6', fontSize: '12px', fontWeight: 'bold' }}>
              Orders: {filteredOrders.length}
            </div>
            <button onClick={handleDownload} className="btn" style={{ background: '#10b981', color: 'black', border: 'none' }}>
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        <div className="glass-card flex-gap" style={{ marginBottom: '25px', flexWrap: 'wrap', padding: '15px' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input 
              type="text" 
              placeholder="Search Symbol..." 
              className="glass-input" 
              value={searchTerm}
              style={{ paddingLeft: '40px', width: '100%' }}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Date Picker Container */}
          <div 
            onClick={() => dateInputRef.current.showPicker()} 
            style={{ 
              display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.05)', 
              padding: '8px 15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)',
              cursor: 'pointer' 
            }}
          >
            <Calendar size={16} color="#a1a1aa" style={{ marginRight: '8px' }} />
            <input 
              ref={dateInputRef}
              type="date" 
              value={selectedDate}
              max={todayDate} 
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              style={{
                background: 'transparent', border: 'none', color: '#fff',
                outline: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '14px'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', overflowX: 'auto' }}>
            {['All', 'Executed', 'Pending', 'Rejected'].map((status) => (
              <button 
                key={status}
                onClick={() => setFilter(status)}
                className="btn"
                style={{ 
                  background: filter === status ? 'rgba(255,255,255,0.1)' : 'transparent', 
                  color: filter === status ? 'white' : '#a1a1aa',
                  border: filter === status ? '1px solid rgba(255,255,255,0.2)' : 'none'
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ padding: 0, overflowX: 'auto' }}>
          <div style={{ minWidth: '800px' }}> 
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 1fr 1fr 1fr 1.5fr', padding: '15px 20px', background: 'rgba(255,255,255,0.02)', color: '#a1a1aa', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>
              <div>Time</div>
              <div>Instrument</div>
              <div>Type</div>
              <div>Qty</div>
              <div>Price</div>
              <div style={{ textAlign: 'right' }}>Status</div>
            </div>

            {loading ? (
               <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>Fetching orders...</div>
            ) : filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <div key={order.id} style={{ 
                  display: 'grid', gridTemplateColumns: '1fr 2fr 1fr 1fr 1fr 1.5fr', 
                  padding: '15px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)',
                  alignItems: 'center', fontSize: '14px'
                }}>
                  <div>
                    <div style={{ color: '#ccc', fontSize: '13px' }}>{order.time}</div>
                    <div style={{ color: '#666', fontSize: '10px', marginTop: '2px' }}>{order.date ? order.date.split('T')[0] : ''}</div>
                  </div>
                  <div style={{ fontWeight: 'bold' }}>
                    {order.symbol}
                    <div style={{ fontSize: '10px', color: '#555', marginTop: '2px' }}>ID: {order.order_id || order.id}</div>
                  </div>
                  <div>
                    <span style={{ 
                      color: order.type === 'BUY' ? '#3b82f6' : '#ef4444', 
                      background: order.type === 'BUY' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '4px'
                    }}>
                      {order.type === 'BUY' ? <ArrowUpRight size={12}/> : <ArrowDownRight size={12}/>}
                      {order.type}
                    </span>
                  </div>
                  <div style={{ color: '#ccc' }}>{order.qty}</div>
                  <div style={{ color: '#ccc' }}>₹{parseFloat(order.price || 0).toFixed(2)}</div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ 
                      background: getStatusColor(order.status), color: getStatusTextColor(order.status),
                      padding: '5px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold',
                      display: 'inline-flex', alignItems: 'center', gap: '5px'
                    }}>
                      {order.status === 'Executed' && <CheckCircle size={14} />}
                      {order.status === 'Rejected' && <XCircle size={14} />}
                      {order.status === 'Pending' && <Clock size={14} />}
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>No orders found for {selectedDate}.</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Orders;