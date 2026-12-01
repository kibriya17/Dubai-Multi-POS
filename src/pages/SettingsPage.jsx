import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Settings, Save, CheckCircle2, Building, Phone, Mail, MapPin, FileText, RefreshCw, AlertCircle, ShieldCheck, KeyRound 
} from 'lucide-react';

export default function SettingsPage() {
  const [form, setForm] = useState({
    storeName: '',
    trnNumber: '',
    currency: localStorage.getItem('currency') || 'AED',
    vatPercentage: 5,
    phone: '',
    email: '',
    address: '',
    receiptFooter: ''
  });

  // Password reset state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  // Fetch Settings from Database
  const fetchSettings = () => {
    setFetchLoading(true);
    setErrorMsg('');

    API.get('/settings')
      .then(res => {
        let d = null;
        if (res.data && res.data.success) {
          d = res.data.data;
        } else if (res.data) {
          d = res.data;
        }

        if (d) {
          const fetchedCurrency = d.currency || localStorage.getItem('currency') || 'AED';
          setForm({
            storeName: d.store_name || d.storeName || '',
            trnNumber: d.trn_number || d.trnNumber || '',
            currency: fetchedCurrency,
            vatPercentage: d.vat_percentage !== undefined ? d.vat_percentage : (d.vatPercentage || 5),
            phone: d.phone || '',
            email: d.email || '',
            address: d.address || '',
            receiptFooter: d.receipt_footer || d.receiptFooter || ''
          });
          localStorage.setItem('currency', fetchedCurrency);
        }
      })
      .catch(err => {
        console.error('Error fetching settings:', err);
        setErrorMsg('Failed to load settings from database.');
      })
      .finally(() => setFetchLoading(false));
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Update Settings in Database
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.storeName || !form.trnNumber) {
      setErrorMsg('Store Name and TRN Number are required.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    // Save currency to localStorage so all other pages can access it instantly
    localStorage.setItem('currency', form.currency);
    window.dispatchEvent(new Event('storage'));

    const payload = {
      store_name: form.storeName,
      trn_number: form.trnNumber,
      currency: form.currency,
      vat_percentage: parseFloat(form.vatPercentage || 0),
      phone: form.phone,
      email: form.email,
      address: form.address,
      receipt_footer: form.receiptFooter
    };

    API.post('/settings', payload)
      .then(res => {
        setLoading(false);
        setSuccessMsg('System, currency and UAE VAT settings updated successfully!');
        fetchSettings();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to update store settings.');
      });
  };

  // Handle Password Reset / Update
  const handlePasswordUpdate = (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'All password fields are required.' });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }

    setPasswordLoading(true);

    API.post('/auth/update-password', {
      current_password: passwordForm.currentPassword,
      new_password: passwordForm.newPassword,
      new_password_confirmation: passwordForm.confirmPassword
    })
      .then(res => {
        setPasswordLoading(false);
        setPasswordMsg({ type: 'success', text: 'Password updated successfully!' });
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => setPasswordMsg({ type: '', text: '' }), 4000);
      })
      .catch(err => {
        setPasswordLoading(false);
        setPasswordMsg({ 
          type: 'error', 
          text: err.response?.data?.message || 'Route not found or failed to update password. Please check backend API route.' 
        });
      });
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto font-sans">
      
      {/* Alert Banners */}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-3.5 rounded-2xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 p-3.5 rounded-2xl text-xs flex items-center justify-between font-semibold shadow-xs">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="text-rose-500 hover:text-rose-700 cursor-pointer">✕</button>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-emerald-950/50 p-2.5 rounded-xl text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50">
            <Settings size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              System & Store Settings
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Configure store info, global currency, and account security
            </p>
          </div>
        </div>

        <button 
          onClick={fetchSettings}
          className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition cursor-pointer"
          title="Refresh Settings">
          <RefreshCw size={15} className={fetchLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs p-6 space-y-5 text-xs">
        
        <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b border-slate-100 dark:border-slate-700/80 pb-2.5 flex items-center gap-1.5">
          <Building size={16} /> Store Profile & Global Currency
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Store / Business Name *</label>
            <input 
              type="text" 
              required 
              value={form.storeName} 
              onChange={e => setForm({...form, storeName: e.target.value})} 
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
            />
          </div>
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">UAE TRN Number (Tax Reg. Number) *</label>
            <input 
              type="text" 
              required 
              value={form.trnNumber} 
              onChange={e => setForm({...form, trnNumber: e.target.value})} 
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Base Currency (Updates All Pages) *</label>
            <select 
              value={form.currency} 
              onChange={e => setForm({...form, currency: e.target.value})} 
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer">
              <option value="AED">AED (UAE Dirham)</option>
              <option value="USD">USD ($)</option>
              <option value="SAR">SAR (Saudi Riyal)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">VAT Percentage (%) *</label>
            <input 
              type="number" 
              step="0.01" 
              required 
              value={form.vatPercentage} 
              onChange={e => setForm({...form, vatPercentage: e.target.value})} 
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
            />
          </div>
        </div>

        <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b border-slate-100 dark:border-slate-700/80 pb-2.5 pt-4 flex items-center gap-1.5">
          <Phone size={16} /> Contact & Location Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Phone Number *</label>
            <input 
              type="text" 
              required 
              value={form.phone} 
              onChange={e => setForm({...form, phone: e.target.value})} 
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
            />
          </div>
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Support Email *</label>
            <input 
              type="email" 
              required 
              value={form.email} 
              onChange={e => setForm({...form, email: e.target.value})} 
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
            />
          </div>
        </div>

        <div>
          <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Store Address (UAE) *</label>
          <textarea 
            rows="2" 
            required 
            value={form.address} 
            onChange={e => setForm({...form, address: e.target.value})} 
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20">
          </textarea>
        </div>

        <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b border-slate-100 dark:border-slate-700/80 pb-2.5 pt-4 flex items-center gap-1.5">
          <FileText size={16} /> Receipt Printing Footer Note
        </h3>

        <div>
          <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Receipt Footer Message</label>
          <textarea 
            rows="2" 
            value={form.receiptFooter} 
            onChange={e => setForm({...form, receiptFooter: e.target.value})} 
            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20">
          </textarea>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-700/80 flex justify-end">
          <button 
            type="submit" 
            disabled={loading} 
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50 transition">
            <Save size={16} /> {loading ? 'Saving Settings...' : 'Save Changes'}
          </button>
        </div>

      </form>

      {/* Password Reset / Update Section */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs p-6 space-y-4">
        <h3 className="font-bold text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b border-slate-100 dark:border-slate-700/80 pb-2.5 flex items-center gap-1.5">
          <KeyRound size={16} /> Update Account Password
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Secure your account by updating your login password.
        </p>

        {passwordMsg.text && (
          <div className={`p-3 rounded-xl text-xs font-semibold ${passwordMsg.type === 'success' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'}`}>
            {passwordMsg.text}
          </div>
        )}

        <form onSubmit={handlePasswordUpdate} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Current Password *</label>
            <input 
              type="password" 
              required 
              value={passwordForm.currentPassword} 
              onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})} 
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">New Password *</label>
              <input 
                type="password" 
                required 
                value={passwordForm.newPassword} 
                onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})} 
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
              />
            </div>
            <div>
              <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Confirm New Password *</label>
              <input 
                type="password" 
                required 
                value={passwordForm.confirmPassword} 
                onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})} 
                placeholder="••••••••"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" 
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <button 
              type="submit" 
              disabled={passwordLoading} 
              className="px-6 py-2.5 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-xl font-bold shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50 transition">
              <ShieldCheck size={16} /> {passwordLoading ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}