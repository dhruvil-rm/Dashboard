import React from 'react';
import { XCircle, Layers } from 'lucide-react'; 
import '../App.css';

// ✅ Receive 'positions' and 'isPrivacyMode' as props from Dashboard
const PositionsTable = ({ positions = [], isPrivacyMode }) => {

  // ✅ Helper functions for formatting and privacy
  const formatMoney = (amount) => {
    if (isPrivacyMode) return '₹ ****';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
  };

  const formatNumber = (num) => {
    if (isPrivacyMode) return '****';
    return num;
  };

  // ✅ Calculate Total P&L from all positions
  const totalPnl = positions.reduce((acc, pos) => acc + parseFloat(pos.pnl || 0), 0);

  return (
    <div className="glass-card" style={{ padding: '0', overflowX: 'auto' }}>
      
      {/* Header */}
      <div style={{ padding: '20px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', minWidth: '300px' }}>
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={20} color="#3b82f6" />
          Open Positions ({positions.length})
        </h3>
        {positions.length > 0 && (
          <button className="btn" style={{ fontSize: '12px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
            Exit All
          </button>
        )}
      </div>

      <div style={{ minWidth: '800px' }}> 
        
        {/* Table Header */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr', padding: '15px 20px', background: 'rgba(255,255,255,0.02)', color: '#a1a1aa', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>
          <div>Instrument</div>
          <div>Product</div>
          <div>Qty.</div>
          <div>Avg. Price</div>
          <div>LTP</div>
          <div style={{ textAlign: 'right' }}>P&L</div>
        </div>

        {/* Table Body */}
        <div>
          {positions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666', fontSize: '14px' }}>
              No active positions found in Angel One today.
            </div>
          ) : (
            positions.map((pos, idx) => {
              // Extract Angel One specific data fields
              const pnl = parseFloat(pos.pnl || 0);
              const qty = parseInt(pos.netqty || 0);
              const ltp = parseFloat(pos.ltp || 0);
              // Angel One provides buyavgprice or sellavgprice depending on trade direction
              const avgPrice = parseFloat(pos.buyavgprice > 0 ? pos.buyavgprice : pos.sellavgprice || 0);
              
              const isProfit = pnl >= 0;
              const type = qty >= 0 ? 'BUY' : 'SELL';
              const absQty = Math.abs(qty); // Show positive quantity even if short sell

              return (
                <div key={idx} style={{ 
                  display: 'grid', 
                  gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr', 
                  padding: '15px 20px', 
                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                  alignItems: 'center',
                  fontSize: '14px'
                }}>
                  
                  {/* Instrument Name & Type */}
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{pos.tradingsymbol}</div>
                    <div style={{ marginTop: '4px' }}>
                      <span style={{ 
                        fontSize: '10px', padding: '2px 6px', borderRadius: '4px', 
                        background: type === 'BUY' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        color: type === 'BUY' ? '#3b82f6' : '#ef4444',
                        fontWeight: 'bold', marginRight: '5px'
                      }}>
                        {type}
                      </span>
                      <span style={{ fontSize: '11px', color: '#666' }}>{pos.exchange}</span>
                    </div>
                  </div>

                  {/* Product Type (MIS/NRML) */}
                  <div>
                    <span style={{ fontSize: '11px', background: '#333', padding: '3px 8px', borderRadius: '4px', color: '#ccc' }}>
                      {pos.producttype}
                    </span>
                  </div>

                  {/* Quantity */}
                  <div style={{ color: '#ccc' }}>
                      {formatNumber(absQty)}
                  </div>

                  {/* Average Price */}
                  <div style={{ color: '#ccc' }}>
                      ₹{formatNumber(avgPrice.toFixed(2))}
                  </div>

                  {/* LTP (Live Price) */}
                  <div style={{ color: ltp > avgPrice ? '#10b981' : '#ef4444' }}>
                      ₹{formatNumber(ltp.toFixed(2))}
                  </div>

                  {/* P&L Section */}
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <span style={{ 
                      fontWeight: 'bold', 
                      color: isProfit ? '#10b981' : '#ef4444',
                      fontSize: '15px'
                    }}>
                      {isProfit && !isPrivacyMode ? '+' : ''}{formatMoney(pnl)}
                    </span>
                    
                    {/* Individual Exit Button */}
                    <div style={{ marginTop: '5px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#666' }}>
                      <XCircle size={12} /> Exit
                    </div>
                  </div>

                </div>
              );
            })
          )}
        </div>
      
      </div>

      {/* Table Footer (Total PnL Calculator) */}
      <div style={{ padding: '15px 20px', background: totalPnl >= 0 ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${totalPnl >= 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}` }}>
        <span style={{ color: '#a1a1aa', fontSize: '13px' }}>Total Day P&L</span>
        <span style={{ fontSize: '18px', fontWeight: 'bold', color: totalPnl >= 0 ? '#10b981' : '#ef4444' }}>
          {totalPnl >= 0 && !isPrivacyMode ? '+' : ''}{formatMoney(totalPnl)}
        </span>
      </div>

    </div>
  );
};

export default PositionsTable;