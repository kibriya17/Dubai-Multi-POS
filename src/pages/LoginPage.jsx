import React, { useState } from 'react';
import API from '../services/api';
import { 
  Lock, Mail, Building2, AlertCircle, ArrowRight, ShieldCheck, Eye, EyeOff 
} from 'lucide-react';

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('admin@pos.com');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please enter email address and password.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    API.post('/login', { email, password })
      .then(res => {
        setLoading(false);
        if (res.data && res.data.success) {
          const { token, user } = res.data;
          
          if (token) localStorage.setItem('pos_token', token);
          if (user) localStorage.setItem('pos_user', JSON.stringify(user));

          if (onLoginSuccess) {
            onLoginSuccess(user);
          } else {
            window.location.href = '/';
          }
        } else {
          setErrorMsg(res.data?.message || 'Invalid login credentials.');
        }
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Invalid credentials. Please try again.');
      });
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 flex items-center justify-center p-4 font-sans">
      <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        
        {/* Banner */}
        <div className="bg-emerald-600 p-8 text-white text-center relative overflow-hidden">
          <div className="bg-emerald-500/30 p-3 rounded-2xl inline-block mb-3 border border-emerald-400/30">
            <Building2 size={32} />
          </div>
          <h1 className="text-xl font-bold uppercase tracking-wider">UAE Enterprise POS</h1>
          <p className="text-xs text-emerald-100 mt-1">Multi-Branch Retail & Inventory Management</p>
        </div>

        {/* Form */}
        <div className="p-8 space-y-5">
          
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs flex items-center gap-2 font-semibold">
              <AlertCircle size={16} className="shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-200">Email Address *</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input 
                  type="email" 
                  required 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  placeholder="admin@pos.com" 
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold focus:outline-none focus:border-emerald-600 dark:text-slate-100" 
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-200">Password *</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  required 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  placeholder="••••••••" 
                  className="w-full pl-10 pr-10 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold focus:outline-none focus:border-emerald-600 dark:text-slate-100" 
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 cursor-pointer">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading} 
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition cursor-pointer disabled:opacity-50 mt-2">
              {loading ? 'Signing In...' : <>Sign In to Terminal <ArrowRight size={16} /></>}
            </button>
          </form>

          

        </div>

      </div>
    </div>
  );
}