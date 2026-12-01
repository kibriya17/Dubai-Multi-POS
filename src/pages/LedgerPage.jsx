import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  FileSpreadsheet, Plus, Search, CheckCircle2, X, Trash2, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function LedgerPage() {
  const [ledgers, setLedgers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All');

  // Global Currency State synced with Settings & localStorage
  const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'AED');

  // Listen for currency updates from Settings page
  useEffect(() => {
    const handleStorageChange = () => {
      setCurrency(localStorage.getItem('currency') || 'AED');
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('currencyUpdated', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('currencyUpdated', handleStorageChange);
    };
  }, []);

  // Form State
  const [form, setForm] = useState({
    accountName: '',
    accountType: 'Asset', // Asset, Liability, Revenue, Expense, Equity
    debit: '',
    credit: '',
    transactionDate: new Date().toISOString().split('T')[0],
    description: ''
  });

  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.ledgers)) return res.data.ledgers;
    return [];
  };

  // Fetch Ledger Entries from Database
  const fetchLedgers = () => {
    setTableLoading(true);
    setErrorMsg('');

    API.get('/ledgers')
      .then(res => setLedgers(extractArray(res)))
      .catch(err => {
        console.error('Error fetching ledgers:', err);
        setLedgers([]);
        setErrorMsg('Failed to load general ledger entries from database.');
      })
      .finally(() => setTableLoading(false));
  };

  useEffect(() => {
    fetchLedgers();
  }, []);

  // Submit New Ledger Entry
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.accountName) {
      setErrorMsg('Account Name is required.');
      return;
    }

    const dVal = parseFloat(form.debit || 0);
    const cVal = parseFloat(form.credit || 0);

    if (dVal <= 0 && cVal <= 0) {
      setErrorMsg('Please enter either a Debit or Credit amount greater than 0.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const payload = {
      account_name: form.accountName,
      account_type: form.accountType,
      debit: dVal,
      credit: cVal,
      transaction_date: form.transactionDate,
      description: form.description
    };

    API.post('/ledgers', payload)
      .then(() => {
        setLoading(false);
        setIsModalOpen(false);
        setSuccessMsg('Ledger entry added successfully to database!');
        fetchLedgers();
        setForm({
          accountName: '',
          accountType: 'Asset',
          debit: '',
          credit: '',
          transactionDate: new Date().toISOString().split('T')[0],
          description: ''
        });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to save ledger entry.');
      });
  };

  // Delete Ledger Entry
  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this ledger entry permanently?')) {
      API.delete(`/ledgers/${id}`)
        .then(() => {
          setSuccessMsg('Ledger entry deleted successfully!');
          fetchLedgers();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => alert(err.response?.data?.message || 'Failed to delete ledger entry.'));
    }
  };

  // KPI Calculations
  const totalDebit = ledgers.reduce((acc, l) => acc + parseFloat(l.debit || 0), 0);
  const totalCredit = ledgers.reduce((acc, l) => acc + parseFloat(l.credit || 0), 0);
  const netBalance = totalDebit - totalCredit;

  const filteredLedgers = ledgers.filter(l => {
    const accName = (l.account_name || l.accountName || '').toLowerCase();
    const desc = (l.description || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = accName.includes(q) || desc.includes(q);
    const matchesType = filterType === 'All' || (l.account_type || l.accountType || '').toLowerCase() === filterType.toLowerCase();
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6 pb-8 font-sans">
      
      {/* Alert Banners */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-2xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs flex items-center justify-between font-semibold shadow-xs">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="text-rose-500 hover:text-rose-700 cursor-pointer"><X size={14} /></button>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600">
            <FileSpreadsheet size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Accounts & General Ledger
            </h2>
            <p className="text-[11px] text-slate-400">
              Comprehensive trial balance, double-entry tracking, and financial statements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchLedgers}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Database Records">
            <RefreshCw size={15} className={tableLoading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => { setIsModalOpen(true); setErrorMsg(''); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Add Ledger Entry
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Debit</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Credit</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">
            {currency} {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Net Balance (Debit - Credit)</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">
            {currency} {netBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex gap-3 items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search account name or description..." 
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {['All', 'Asset', 'Liability', 'Revenue', 'Expense', 'Equity'].map(type => (
            <button 
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                filterType === type 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}>
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Account Name & Description</th>
              <th className="p-3.5">Classification</th>
              <th className="p-3.5 text-right">Debit ({currency})</th>
              <th className="p-3.5 text-right">Credit ({currency})</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredLedgers.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-16 text-slate-400">
                  <FileSpreadsheet size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No ledger records found in database</p>
                  <p className="text-[10px] mt-1">Click "Add Ledger Entry" to start recording accounts.</p>
                </td>
              </tr>
            ) : (
              filteredLedgers.map(l => {
                const debitVal = parseFloat(l.debit || 0);
                const creditVal = parseFloat(l.credit || 0);

                return (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{l.account_name || l.accountName}</p>
                      <p className="text-[10px] text-slate-400">{l.description || 'No description'}</p>
                    </td>
                    <td className="p-3.5">
                      <span className="bg-blue-50 text-blue-700 dark:bg-slate-700 dark:text-blue-300 px-2 py-0.5 rounded-md text-[10px] font-bold">
                        {l.account_type || l.accountType}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-emerald-600 font-mono">
                      {debitVal > 0 ? `${currency} ${debitVal.toFixed(2)}` : '-'}
                    </td>
                    <td className="p-3.5 text-right font-bold text-rose-600 font-mono">
                      {creditVal > 0 ? `${currency} ${creditVal.toFixed(2)}` : '-'}
                    </td>
                    <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                      {l.transaction_date || l.transactionDate}
                    </td>
                    <td className="p-3.5 text-right">
                      <button 
                        onClick={() => handleDelete(l.id)}
                        className="p-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition cursor-pointer"
                        title="Delete Ledger Entry">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* --- ADD LEDGER ENTRY MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <FileSpreadsheet size={16} className="text-emerald-600" /> New Ledger Entry
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Account Name *</label>
                <input 
                  type="text" 
                  required 
                  value={form.accountName} 
                  onChange={e => setForm({...form, accountName: e.target.value})} 
                  placeholder="e.g. Cash in Hand / Bank Account" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Account Classification *</label>
                <select 
                  value={form.accountType} 
                  onChange={e => setForm({...form, accountType: e.target.value})} 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none cursor-pointer">
                  <option value="Asset">Asset</option>
                  <option value="Liability">Liability</option>
                  <option value="Revenue">Revenue (Income)</option>
                  <option value="Expense">Expense</option>
                  <option value="Equity">Equity</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Debit ({currency})</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={form.debit} 
                    onChange={e => setForm({...form, debit: e.target.value})} 
                    placeholder="0.00" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold text-emerald-600 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Credit ({currency})</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={form.credit} 
                    onChange={e => setForm({...form, credit: e.target.value})} 
                    placeholder="0.00" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold text-rose-600 focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Transaction Date *</label>
                <input 
                  type="date" 
                  required 
                  value={form.transactionDate} 
                  onChange={e => setForm({...form, transactionDate: e.target.value})} 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Description / Narration</label>
                <textarea 
                  rows="2" 
                  value={form.description} 
                  onChange={e => setForm({...form, description: e.target.value})} 
                  placeholder="Optional details..." 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus:outline-none text-slate-800 dark:text-slate-100">
                </textarea>
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50">
                  {loading ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}