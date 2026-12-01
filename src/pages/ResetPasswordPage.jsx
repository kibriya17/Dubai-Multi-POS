import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { Lock, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match!');
      return;
    }

    setLoading(true);

    API.post('/staff/reset-password', {
      email,
      token,
      password
    })
      .then(res => {
        if (res.data && res.data.success) {
          setSuccessMsg(res.data.message);
          setTimeout(() => {
            navigate('/login'); // Redirect to login page after 3 seconds
          }, 3000);
        }
      })
      .catch(err => {
        setErrorMsg(err.response?.data?.message || 'Failed to reset password. Link may be expired.');
      })
      .finally(() => setLoading(false));
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans">
      <div className="bg-slate-800 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-6 text-white">
        
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-500/20">
            <ShieldCheck size={24} />
          </div>
          <h2 className="text-lg font-bold uppercase tracking-wider">Set Your Password</h2>
          <p className="text-xs text-slate-400">Enter a secure new password for your account: <span className="text-emerald-400 font-semibold">{email}</span></p>
        </div>

        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl text-xs flex items-center gap-2 font-semibold">
            <AlertCircle size={16} /> {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-xl text-xs flex items-center gap-2 font-semibold">
            <CheckCircle2 size={16} /> {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1 text-slate-300">New Password *</label>
            <input 
              type="password" 
              required 
              minlength="6"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Minimum 6 characters" 
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl font-semibold focus:outline-none focus:border-emerald-500 text-white"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-slate-300">Confirm Password *</label>
            <input 
              type="password" 
              required 
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password" 
              className="w-full px-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl font-semibold focus:outline-none focus:border-emerald-500 text-white"
            />
          </div>

          <button 
            type="submit" 
            disabled={loading || successMsg}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50">
            {loading ? 'Processing...' : 'Set Password & Login'}
          </button>
        </form>

      </div>
    </div>
  );
}