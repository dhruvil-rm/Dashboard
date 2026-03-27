import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
// ✅ SweetAlert2 Import kiya
import Swal from 'sweetalert2'; 
import { 
  ShieldAlert, Edit, Save, PlusCircle, Database, Info, 
  MessageSquare, Clock, CheckCircle, Trash2, List, XCircle 
} from 'lucide-react';

const AdminPanel = () => {
  const [users, setUsers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState('');
  
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [editPlanData, setEditPlanData] = useState({});
  const [newPlan, setNewPlan] = useState({
    name: '', duration: 30, strategies: 1, lot_size: 1, reentry: 1, reentry_crude: 0
  });

  const fetchData = async () => {
    try {
      const userRes = await axios.get('http://localhost:5000/api/admin/users');
      const planRes = await axios.get('http://localhost:5000/api/get-plans');
      const ticketRes = await axios.get('http://localhost:5000/api/admin/get-tickets');
      if (userRes.data.success) setUsers(userRes.data.data);
      if (planRes.data.success) setPlans(planRes.data.data);
      if (ticketRes.data.success) setTickets(ticketRes.data.data);
    } catch (e) { console.error("Admin data load error"); }
  };

  useEffect(() => { fetchData(); }, []);

  // --- ✅ PLAN CRUD FUNCTIONS ---
  const handleCreatePlan = async () => {
    if(!newPlan.name) {
      return Swal.fire({ icon: 'warning', title: 'Missing Name', text: 'Pehle Plan Name likho!', background: '#1e1e1e', color: '#fff' });
    }
    const res = await axios.post('http://localhost:5000/api/admin/create-plan', newPlan);
    if(res.data.success) {
      Swal.fire({ icon: 'success', title: 'Created!', text: 'Plan database mein save ho gaya.', timer: 1500, showConfirmButton: false, background: '#1e1e1e', color: '#fff' });
      fetchData();
      setNewPlan({ name: '', duration: 30, strategies: 1, lot_size: 1, reentry: 1, reentry_crude: 0 });
    }
  };

  const handleDeletePlan = async (id) => {
    // ✅ Custom Stylish Confirmation Pop-up
    Swal.fire({
      title: 'Are you sure?',
      text: "Delete karne ke baad ye wapas nahi aayega!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#3b82f6',
      confirmButtonText: 'Yes, delete it!',
      background: '#1e1e1e',
      color: '#fff'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await axios.delete(`http://localhost:5000/api/admin/delete-plan/${id}`);
          if(res.data.success) { 
            Swal.fire({ title: 'Deleted!', text: 'Plan has been removed.', icon: 'success', background: '#1e1e1e', color: '#fff' });
            fetchData(); 
          }
        } catch (e) { 
          Swal.fire({ icon: 'error', title: 'Oops...', text: 'Plan delete nahi ho saka!', background: '#1e1e1e', color: '#fff' });
        }
      }
    });
  };

  const startEditPlan = (plan) => {
    setEditingPlanId(plan.id);
    setEditPlanData(plan);
  };

  const handleUpdatePlan = async () => {
    try {
      const payload = {
        name: editPlanData.name,
        duration: parseInt(editPlanData.duration),
        strategies: parseInt(editPlanData.strategies),
        lot_size: parseInt(editPlanData.lot_size)
      };

      const res = await axios.put(`http://localhost:5000/api/admin/update-plan/${editingPlanId}`, payload);
      if(res.data.success) {
        Swal.fire({ icon: 'success', title: 'Updated!', text: 'Database synchronized successfully.', timer: 1500, showConfirmButton: false, background: '#1e1e1e', color: '#fff' });
        setEditingPlanId(null);
        fetchData();
      }
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'Update Failed', text: 'Backend route check karein.', background: '#1e1e1e', color: '#fff' });
    }
  };

  // --- USER SUBSCRIPTION FUNCTIONS ---
  const handleUserUpdate = async (username) => {
    if (!selectedPlan) return Swal.fire({ icon: 'info', title: 'Selection Required', text: 'Pehle plan select karo!', background: '#1e1e1e', color: '#fff' });
    const planDetails = plans.find(p => p.id === parseInt(selectedPlan));
    const res = await axios.post('http://localhost:5000/api/admin/update-subscription', {
      username, plan_id: selectedPlan, days_to_add: planDetails ? planDetails.duration : 30
    });
    if (res.data.success) { 
      Swal.fire({ icon: 'success', title: 'Assigned!', text: `Plan assigned to ${username}`, timer: 1500, showConfirmButton: false, background: '#1e1e1e', color: '#fff' });
      setEditingUser(null); fetchData(); 
    }
  };

  const handleResolveTicket = async (id) => {
    await axios.post(`http://localhost:5000/api/admin/resolve-ticket/${id}`);
    Swal.fire({ icon: 'success', title: 'Resolved', text: 'Ticket status updated.', timer: 1000, showConfirmButton: false, background: '#1e1e1e', color: '#fff' });
    fetchData();
  };

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '25px' }}>
          <ShieldAlert color="#ef4444" size={28} /> Command Center
        </h2>

        {/* 1. CONFIGURE NEW PLAN */}
        <div className="glass-card" style={{ marginBottom: '25px' }}>
          <h4 style={{ margin: '0 0 15px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <PlusCircle size={18} color="#3b82f6" /> Create New Plan
          </h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '15px' }}>
            <div><label className="form-label">Name</label><input type="text" className="glass-input" value={newPlan.name} onChange={(e)=>setNewPlan({...newPlan, name: e.target.value})} /></div>
            <div><label className="form-label">Days</label><input type="number" className="glass-input" value={newPlan.duration} onChange={(e)=>setNewPlan({...newPlan, duration: e.target.value})} /></div>
            <div><label className="form-label">Strategies</label><input type="number" className="glass-input" value={newPlan.strategies} onChange={(e)=>setNewPlan({...newPlan, strategies: e.target.value})} /></div>
            <div><label className="form-label">Lots</label><input type="number" className="glass-input" value={newPlan.lot_size} onChange={(e)=>setNewPlan({...newPlan, lot_size: e.target.value})} /></div>
            <div style={{ alignSelf: 'end' }}><button onClick={handleCreatePlan} className="btn" style={{ background: '#3b82f6', width: '100%' }}>Save</button></div>
          </div>
        </div>

        {/* ✅ 2. PLAN DATABASE CRUD (UP/DEL) */}
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden', marginBottom: '25px', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
          <div style={{ padding: '15px', background: 'rgba(59, 130, 246, 0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <List size={16} color="#3b82f6" /> <span>Existing Plans Database</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.05)', color: '#a1a1aa' }}>
                <th style={{ padding: '12px 15px' }}>Plan Name</th>
                <th style={{ padding: '12px 15px' }}>Days</th>
                <th style={{ padding: '12px 15px' }}>Limits</th>
                <th style={{ padding: '12px 15px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  {editingPlanId === p.id ? (
                    <>
                      <td style={{ padding: '8px' }}><input type="text" className="glass-input" value={editPlanData.name} onChange={(e)=>setEditPlanData({...editPlanData, name: e.target.value})} /></td>
                      <td style={{ padding: '8px' }}><input type="number" className="glass-input" value={editPlanData.duration} onChange={(e)=>setEditPlanData({...editPlanData, duration: e.target.value})} /></td>
                      <td style={{ padding: '8px' }}><div style={{display:'flex', gap:'5px'}}><input type="number" className="glass-input" value={editPlanData.strategies} onChange={(e)=>setEditPlanData({...editPlanData, strategies: e.target.value})} /><input type="number" className="glass-input" value={editPlanData.lot_size} onChange={(e)=>setEditPlanData({...editPlanData, lot_size: e.target.value})} /></div></td>
                      <td style={{ padding: '12px 15px' }}>
                        <div style={{display:'flex', gap:'10px'}}>
                          <Save size={16} color="#10b981" cursor="pointer" onClick={handleUpdatePlan} />
                          <XCircle size={16} color="#ef4444" cursor="pointer" onClick={()=>setEditingPlanId(null)} />
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td style={{ padding: '12px 15px', fontWeight: 'bold', color: '#3b82f6' }}>{p.name}</td>
                      <td style={{ padding: '12px 15px' }}>{p.duration} Days</td>
                      <td style={{ padding: '12px 15px' }}>{p.strategies} Strat / {p.lot_size} Lots</td>
                      <td style={{ padding: '12px 15px' }}>
                        <div style={{display:'flex', gap:'15px'}}>
                          <Edit size={16} color="#eab308" cursor="pointer" onClick={()=>startEditPlan(p)} />
                          <Trash2 size={16} color="#ef4444" cursor="pointer" onClick={()=>handleDeletePlan(p.id)} />
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 3. TICKETS */}
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden', marginBottom: '25px' }}>
          <div style={{ padding: '15px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={16} color="#00e5ff" /> <span>Priority Support Tickets</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.05)', color: '#a1a1aa' }}>
                <th style={{ padding: '15px' }}>User & Subject</th>
                <th style={{ padding: '15px' }}>Description</th>
                <th style={{ padding: '15px' }}>Status</th>
                <th style={{ padding: '15px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '15px' }}><div style={{ color: '#00e5ff', fontWeight: 'bold' }}>{t.client}</div><div style={{ fontSize: '11px' }}>{t.subject}</div></td>
                  <td style={{ padding: '15px', color: '#ccc' }}>{t.message}</td>
                  <td style={{ padding: '15px' }}>{t.status}</td>
                  <td style={{ padding: '15px' }}>{t.status === 'PENDING' && <button onClick={() => handleResolveTicket(t.id)} className="btn">Resolve</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 4. USER SUBSCRIPTIONS */}
        <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '15px', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={16} color="#a1a1aa" /> <span>User Subscriptions</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.05)', color: '#a1a1aa' }}>
                <th style={{ padding: '15px' }}>User Details</th>
                <th style={{ padding: '15px' }}>Subscription Plan</th>
                <th style={{ padding: '15px' }}>Expiry Status</th>
                <th style={{ padding: '15px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '15px' }}><div style={{ fontWeight: 'bold' }}>{u.username}</div><div style={{ fontSize: '11px', color: '#666' }}>{u.email}</div></td>
                  <td style={{ padding: '15px' }}>
                    {editingUser === u.id ? (
                      <select className="glass-input" value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value)}>
                        <option value="">-- Choose Plan --</option>
                        {plans.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                      </select>
                    ) : (
                      <span className={`trend-badge ${u.plan_name ? 'trend-up' : ''}`}>{u.plan_name || 'No Plan'}</span>
                    )}
                  </td>
                  <td style={{ padding: '15px' }}>{u.subscription_end_date ? new Date(u.subscription_end_date).toLocaleDateString() : 'N/A'}</td>
                  <td style={{ padding: '15px' }}>
                    {editingUser === u.id ? <button onClick={() => handleUserUpdate(u.username)} className="btn">Assign</button> : 
                    <button onClick={() => { setEditingUser(u.id); setSelectedPlan(''); }} className="btn btn-refresh"><Edit size={14} /> Manage</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;