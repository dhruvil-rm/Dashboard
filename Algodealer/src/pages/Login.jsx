import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; // ✅ ADDED: API Call ke liye
import '../App.css';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff, CheckCircle, XCircle, Phone, UserCheck } from 'lucide-react';

const Login = () => {
  const [isSignup, setIsSignup] = useState(false);
  
  // ✅ UPDATED: Added new fields from your database model
  const [formData, setFormData] = useState({ 
    user: '',    // Username
    fname: '',   // First Name
    lname: '',   // Last Name
    mobile: '', 
    email: '', 
    password: '' 
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState(null);
  const [isLoading, setIsLoading] = useState(false); // ✅ ADDED: Loading State

  const navigate = useNavigate();

  useEffect(() => {
    const isAuth = localStorage.getItem('isAuthenticated');
    if (isAuth === 'true') {
      navigate('/dashboard');
    }
  }, [navigate]);

  // --- Helper Functions ---
  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  const isPasswordStrong = (password) => {
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return strongPasswordRegex.test(password);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // --- ✅ MAIN CHANGE: DATABASE LOGIC HERE ---
  const handleAuth = async (e) => {
    e.preventDefault();
    setIsLoading(true); // Process start

    const API_URL = 'http://localhost:5000/api'; // Backend URL

    try {
        if (isSignup) {
            // --- SIGNUP LOGIC (Database) ---
            
            // Basic Client-side Validation
            if (formData.mobile.length < 10) {
                showToast('error', 'Invalid Mobile Number!');
                setIsLoading(false);
                return;
            }
            if (!isPasswordStrong(formData.password)) {
                showToast('error', 'Weak Password! Use Uppercase, Number & Special Char.');
                setIsLoading(false);
                return;
            }

            // API CALL
            const response = await axios.post(`${API_URL}/signup`, formData);
            
            if (response.data.success) {
                showToast('success', response.data.message);
                setTimeout(() => setIsSignup(false), 1500); // Switch to Login
            }

        } else {
            // --- LOGIN LOGIC (Database) ---
            
            // API CALL
            const response = await axios.post(`${API_URL}/login`, {
                email: formData.email,
                password: formData.password
            });

            if (response.data.success) {
                showToast('success', 'Login Successful! Redirecting...');
                
                // Save Session locally for React to know user is logged in
                localStorage.setItem('isAuthenticated', 'true');
                localStorage.setItem('currentUser', response.data.user.name); // Name from Database

                setTimeout(() => navigate('/dashboard'), 1000);
            }
        }

    } catch (error) {
        console.error("Auth Error:", error);
        // Backend se error message dikhao
        const errorMsg = error.response?.data?.message || "Server Error! Is Backend Running?";
        showToast('error', errorMsg);
    } finally {
        setIsLoading(false); // Process end
    }
  };

  return (
    <div className="login-container">
      <div className="glow-circle top-left"></div>
      <div className="glow-circle bottom-right"></div>

      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type === 'success' ? 'toast-success' : 'toast-error'}`}>
            {toast.type === 'success' ? <CheckCircle size={20} color="#10b981" /> : <XCircle size={20} color="#ef4444" />}
            {toast.message}
          </div>
        </div>
      )}

      <div className="glass-card login-card" style={{ maxWidth: '450px' }}> {/* Width badhaya thoda fields ke liye */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h1 className="logo-text">AlgoDealer<span style={{ color: '#3b82f6' }}>.ai</span></h1>
          <p style={{ color: '#a1a1aa', fontSize: '14px', marginTop: '5px' }}>
            {isSignup ? 'Create your professional trading account' : 'Welcome back, Commander'}
          </p>
        </div>

        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          {isSignup && (
            <>
              {/* Username Field */}
              <div className="input-group">
                <UserCheck size={18} className="input-icon" />
                <input 
                  type="text" 
                  name="user"
                  placeholder="Username" 
                  required
                  className="glass-input" 
                  onChange={handleChange}
                />
              </div>

              {/* First Name & Last Name (Side by Side) */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <User size={18} className="input-icon" />
                  <input 
                    type="text" 
                    name="fname"
                    placeholder="First Name" 
                    required
                    className="glass-input" 
                    onChange={handleChange}
                  />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <User size={18} className="input-icon" />
                  <input 
                    type="text" 
                    name="lname"
                    placeholder="Last Name" 
                    required
                    className="glass-input" 
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* Mobile Number */}
              <div className="input-group">
                <Phone size={18} className="input-icon" />
                <input 
                  type="tel" 
                  name="mobile"
                  placeholder="Mobile Number" 
                  required
                  className="glass-input" 
                  onChange={handleChange}
                />
              </div>
            </>
          )}

          {/* Email Field */}
          <div className="input-group">
            <Mail size={18} className="input-icon" />
            <input 
              type="email" 
              name="email"
              placeholder="Email Address" 
              required 
              className="glass-input" 
              onChange={handleChange}
            />
          </div>

          {/* Password Field */}
          <div className="input-group" style={{ position: 'relative' }}>
            <Lock size={18} className="input-icon" />
            <input 
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Password" 
              required 
              className="glass-input" 
              style={{ paddingRight: '45px' }}
              onChange={handleChange}
            />
            <div 
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#64748b' }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </div>
          </div>

          <button type="submit" className="btn-login" style={{ marginTop: '10px' }} disabled={isLoading}>
            {isLoading ? 'Processing...' : (isSignup ? 'Create Account' : 'Access Terminal')} 
            {!isLoading && <ArrowRight size={18} />}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', color: '#a1a1aa' }}>
          {isSignup ? "Already have an account?" : "Don't have an account?"} 
          <span 
            onClick={() => { setIsSignup(!isSignup); setToast(null); }} 
            style={{ color: '#3b82f6', cursor: 'pointer', marginLeft: '5px', fontWeight: 'bold' }}
          >
            {isSignup ? 'Login' : 'Sign Up'}
          </span>
        </p>
      </div>
    </div>
  );
};

export default Login;