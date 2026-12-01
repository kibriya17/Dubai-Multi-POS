import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  CreditCard, Plus, Search, CheckCircle2, X, Trash2, ArrowDownLeft, ArrowUpRight, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function ChequesPage() {
  const [cheques, setCheques] = useState([]);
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
    chequeNumber: '',
    type: 'Received', // Received (From Customer) or Issued (To Supplier)
    partyName: '',
    bankName: '',
    amount: '',
    maturityDate: new Date().toISOString().split('T')[0],
    status: 'Pending',
    notes: ''
  });

  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.cheques)) return res.data.cheques;
    return [];
  };

  // Fetch Cheques from Backend Database
  const fetchCheques = () => {
    setTableLoading(true);
    setErrorMsg('');

    API.get('/cheques')
      .then(res => setCheques(extractArray(res)))
      .catch(err => {
        console.error('Error fetching cheques:', err);
        setCheques([]);
        setErrorMsg('Failed to load cheque records from database.');
      })
      .finally(() => setTableLoading(false));
  };

  useEffect(() => {
    fetchCheques();
  }, []);

  // Save New Cheque Entry
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.chequeNumber || !form.partyName || !form.amount || !form.bankName) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    const amt = parseFloat(form.amount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMsg('Amount must be greater than 0.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const payload = {
      cheque_number: form.chequeNumber,
      type: form.type,
      party_name: form.partyName,
      bank_name: form.bankName,
      amount: amt,
      maturity_date: form.maturityDate,
      status: form.status,
      notes: form.notes
    };

    API.post('/cheques', payload)
      .then(() => {
        setLoading(false);
        setIsModalOpen(false);
        setSuccessMsg('Cheque record saved successfully in database!');
        fetchCheques();
        setForm({
          chequeNumber: '',
          type: 'Received',
          partyName: '',
          bankName: '',
          amount: '',
          maturityDate: new Date().toISOString().split('T')[0],
          status: 'Pending',
          notes: ''
        });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to save cheque record.');
      });
  };

  // Update Status (Pending / Cleared / Bounced / Cancelled)
  const handleStatusChange = (id, newStatus) => {
    API.patch(`/cheques/${id}/status`, { status: newStatus })
      .then(() => {
        setSuccessMsg(`Cheque status updated to ${newStatus}!`);
        fetchCheques();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => {
        API.put(`/cheques/${id}`, { status: newStatus })
          .then(() => {
            setSuccessMsg(`Cheque status updated to ${newStatus}!`);
            fetchCheques();
            setTimeout(() => setSuccessMsg(''), 4000);
          })
          .catch(err => alert(err.response?.data?.message || 'Failed to update cheque status.'));
      });
  };

  // Delete Cheque Record
  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this cheque record permanently?')) {
      API.delete(`/cheques/${id}`)
        .then(() => {
          setSuccessMsg('Cheque record deleted successfully!');
          fetchCheques();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => alert(err.response?.data?.message || 'Failed to delete cheque record.'));
    }
  };

  // KPI Calculations
  const totalReceived = cheques.filter(c => (c.type || '').toLowerCase() === 'received').reduce((acc, c) => acc + parseFloat(c.amount || 0), 0);
  const totalIssued = cheques.filter(c => (c.type || '').toLowerCase() === 'issued').reduce((acc, c) => acc + parseFloat(c.amount || 0), 0);
  const pendingCount = cheques.filter(c => (c.status || '').toLowerCase() === 'pending').length;

  const filteredCheques = cheques.filter(c => {
    const chqNum = (c.cheque_number || c.chequeNumber || '').toLowerCase();
    const party = (c.party_name || c.partyName || '').toLowerCase();
    const bank = (c.bank_name || c.bankName || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = chqNum.includes(q) || party.includes(q) || bank.includes(q);
    const matchesType = filterType === 'All' || (c.type || '').toLowerCase() === filterType.toLowerCase();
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
            <CreditCard size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Cheques Management (Issued & Received)
            </h2>
            <p className="text-[11px] text-slate-400">
              Track maturity dates, bank clearance, and post-dated cheques (PDC)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchCheques}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Database Records">
            <RefreshCw size={15} className={tableLoading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => { setIsModalOpen(true); setErrorMsg(''); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Add New Cheque
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Received Cheques (Inflow)</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {totalReceived.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Issued Cheques (Outflow)</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">
            {currency} {totalIssued.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Pending Clearance</p>
          <h3 className="text-xl font-bold mt-1 text-amber-600">{pendingCount} Cheques</h3>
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
            placeholder="Search cheque #, party name, or bank..." 
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
          />
        </div>
        <div className="flex gap-1.5">
          {['All', 'Received', 'Issued'].map(type => (
            <button 
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterType === type 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}>
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Cheques Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Cheque # & Bank</th>
              <th className="p-3.5">Type & Party Name</th>
              <th className="p-3.5">Amount ({currency})</th>
              <th className="p-3.5">Maturity Date</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredCheques.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-16 text-slate-400">
                  <CreditCard size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No cheque records found in database</p>
                  <p className="text-[10px] mt-1">Click "Add New Cheque" to record entries.</p>
                </td>
              </tr>
            ) : (
              filteredCheques.map(chq => {
                const isReceived = (chq.type || '').toLowerCase() === 'received';
                const statusStr = chq.status || 'Pending';

                return (
                  <tr key={chq.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-emerald-600 font-mono">{chq.cheque_number || chq.chequeNumber}</p>
                      <p className="text-[10px] text-slate-400">{chq.bank_name || chq.bankName}</p>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase inline-flex items-center gap-1 ${
                        isReceived ? 'bg-emerald-50 text-emerald-700 dark:bg-slate-700 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-slate-700 dark:text-rose-400'
                      }`}>
                        {isReceived ? <ArrowDownLeft size={10} /> : <ArrowUpRight size={10} />} {chq.type}
                      </span>
                      <p className="font-bold text-slate-800 dark:text-slate-100 mt-1">{chq.party_name || chq.partyName}</p>
                    </td>
                    <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">
                      {currency} {parseFloat(chq.amount || 0).toFixed(2)}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                      {chq.maturity_date || chq.maturityDate}
                    </td>
                    <td className="p-3.5">
                      <select 
                        value={statusStr}
                        onChange={(e) => handleStatusChange(chq.id, e.target.value)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer border focus:outline-none ${
                          statusStr === 'Cleared' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                          statusStr === 'Bounced' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                          statusStr === 'Cancelled' ? 'bg-slate-100 text-slate-600 border-slate-300' :
                          'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                        <option value="Pending">Pending</option>
                        <option value="Cleared">Cleared</option>
                        <option value="Bounced">Bounced</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="p-3.5 text-right">
                      <button 
                        onClick={() => handleDelete(chq.id)}
                        className="p-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition cursor-pointer"
                        title="Delete Cheque">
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

      {/* --- ADD CHEQUE MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <CreditCard size={16} className="text-emerald-600" /> Record New Cheque
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Cheque Number *</label>
                  <input 
                    type="text" 
                    required 
                    value={form.chequeNumber} 
                    onChange={e => setForm({...form, chequeNumber: e.target.value})} 
                    placeholder="e.g. CHQ-982341" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Cheque Type *</label>
                  <select 
                    value={form.type} 
                    onChange={e => setForm({...form, type: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none cursor-pointer">
                    <option value="Received">Received (From Customer)</option>
                    <option value="Issued">Issued (To Supplier)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Party Name (Customer / Supplier) *</label>
                <input 
                  type="text" 
                  required 
                  value={form.partyName} 
                  onChange={e => setForm({...form, partyName: e.target.value})} 
                  placeholder="e.g. Party Name" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Bank Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={form.bankName} 
                    onChange={e => setForm({...form, bankName: e.target.value})} 
                    placeholder="e.g. Bank Name" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Amount ({currency}) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={form.amount} 
                    onChange={e => setForm({...form, amount: e.target.value})} 
                    placeholder="10000.00" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold text-emerald-600 text-sm focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Maturity / Clearing Date *</label>
                  <input 
                    type="date" 
                    required 
                    value={form.maturityDate} 
                    onChange={e => setForm({...form, maturityDate: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Initial Status *</label>
                  <select 
                    value={form.status} 
                    onChange={e => setForm({...form, status: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none cursor-pointer">
                    <option value="Pending">Pending</option>
                    <option value="Cleared">Cleared</option>
                    <option value="Bounced">Bounced</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Notes / Remarks</label>
                <textarea 
                  rows="2" 
                  value={form.notes} 
                  onChange={e => setForm({...form, notes: e.target.value})} 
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
                  {loading ? 'Saving...' : 'Save Cheque'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}