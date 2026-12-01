import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Users, Plus, Search, Phone, CheckCircle2, X, ArrowUpRight, ArrowDownLeft, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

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

  // New Customer Form
  const [newCust, setNewCust] = useState({
    name: '',
    phone: '',
    trn: '',
    openingDebit: ''
  });

  // Transaction Form (Give/Receive)
  const [txForm, setTxForm] = useState({
    type: 'debit', // debit (Udhar) or credit (Payment Received)
    amount: '',
    remarks: ''
  });

  // Helper for safe array extraction
  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.customers)) return res.data.customers;
    return [];
  };

  // Fetch Customers from Database
  const fetchCustomers = () => {
    setTableLoading(true);
    setErrorMsg('');

    API.get('/customers')
      .then(res => {
        setCustomers(extractArray(res));
      })
      .catch(err => {
        console.error('Error fetching customers:', err);
        setCustomers([]);
        setErrorMsg('Failed to load customers from database.');
      })
      .finally(() => setTableLoading(false));
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // 1. Add New Customer to Database
  const handleAddCustomer = (e) => {
    e.preventDefault();
    if (!newCust.name || !newCust.phone) {
      setErrorMsg('Name and Phone number are required.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const payload = {
      name: newCust.name,
      phone: newCust.phone,
      trn: newCust.trn || 'N/A',
      debit: parseFloat(newCust.openingDebit || 0),
      opening_debit: parseFloat(newCust.openingDebit || 0),
      credit: 0
    };

    API.post('/customers', payload)
      .then(() => {
        setLoading(false);
        setIsAddModalOpen(false);
        setSuccessMsg('Customer account created successfully in database!');
        fetchCustomers();
        setNewCust({ name: '', phone: '', trn: '', openingDebit: '' });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to save customer account.');
      });
  };

  // 2. Add Debit/Credit Khata Transaction
  const handleAddTransaction = (e) => {
    e.preventDefault();
    if (!txForm.amount || !selectedCustomer) {
      alert('Please enter a valid amount.');
      return;
    }

    const amt = parseFloat(txForm.amount);
    if (isNaN(amt) || amt <= 0) {
      alert('Amount must be greater than 0.');
      return;
    }

    setLoading(true);

    const payload = {
      type: txForm.type,
      amount: amt,
      remarks: txForm.remarks || (txForm.type === 'debit' ? 'Manual Udhar / Debit' : 'Payment Received')
    };

    API.post(`/customers/${selectedCustomer.id}/transactions`, payload)
      .then(() => {
        setLoading(false);
        setIsTxModalOpen(false);
        setSuccessMsg(`Transaction of ${currency} ${amt.toFixed(2)} recorded successfully!`);
        fetchCustomers();
        setTxForm({ type: 'debit', amount: '', remarks: '' });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => {
        // Fallback endpoint if specific transaction route differs
        API.put(`/customers/${selectedCustomer.id}`, {
          transaction_type: txForm.type,
          amount: amt,
          remarks: txForm.remarks
        })
          .then(() => {
            setLoading(false);
            setIsTxModalOpen(false);
            setSuccessMsg(`Transaction of ${currency} ${amt.toFixed(2)} recorded successfully!`);
            fetchCustomers();
            setTxForm({ type: 'debit', amount: '', remarks: '' });
            setTimeout(() => setSuccessMsg(''), 4000);
          })
          .catch(err => {
            setLoading(false);
            alert(err.response?.data?.message || 'Failed to record transaction.');
          });
      });
  };

  // KPI Calculations
  const totalDebit = customers.reduce((acc, c) => acc + parseFloat(c.debit || 0), 0);
  const totalCredit = customers.reduce((acc, c) => acc + parseFloat(c.credit || 0), 0);
  const totalReceivables = totalDebit - totalCredit;

  const filteredCustomers = customers.filter(c => {
    const q = searchQuery.toLowerCase();
    const nameStr = (c.name || '').toLowerCase();
    const phoneStr = (c.phone || '').toLowerCase();
    return nameStr.includes(q) || phoneStr.includes(q);
  });

  return (
    <div className="space-y-6 pb-8 font-sans">
      
      {/* Alert Messages */}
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
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Customer Debit / Credit (Real Khata)
            </h2>
            <p className="text-[11px] text-slate-400">
              Manage real client credit balances, receivables, and payment history in database
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchCustomers}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Database Records">
            <RefreshCw size={15} className={tableLoading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => { setIsAddModalOpen(true); setErrorMsg(''); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Add New Customer
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Net Receivables</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {totalReceivables.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Given (Debit / Udhar)</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">
            {currency} {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Received (Credit)</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">
            {currency} {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Customer Accounts Ledger
          </h3>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by name or phone..." 
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
            />
          </div>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Customer Name & TRN</th>
              <th className="p-3.5">Phone Number</th>
              <th className="p-3.5 text-right">Debit (Given)</th>
              <th className="p-3.5 text-right">Credit (Received)</th>
              <th className="p-3.5 text-right">Net Balance</th>
              <th className="p-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-16 text-slate-400">
                  <Users size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No customer records found in database</p>
                  <p className="text-[10px] mt-1">Click "Add New Customer" to record real clients.</p>
                </td>
              </tr>
            ) : (
              filteredCustomers.map(cust => {
                const debit = parseFloat(cust.debit || 0);
                const credit = parseFloat(cust.credit || 0);
                const balance = debit - credit;

                return (
                  <tr key={cust.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{cust.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">TRN: {cust.trn || 'N/A'}</p>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1">
                        <Phone size={12} className="text-emerald-600" /> {cust.phone}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-rose-600">
                      {currency} {debit.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right font-bold text-emerald-600">
                      {currency} {credit.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right font-bold text-indigo-600">
                      {currency} {Math.abs(balance).toFixed(2)} {balance >= 0 ? '(Dr)' : '(Cr)'}
                    </td>
                    <td className="p-3.5 text-center">
                      <button 
                        onClick={() => { setSelectedCustomer(cust); setIsTxModalOpen(true); }}
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:bg-slate-700 dark:text-emerald-400 rounded-lg text-[11px] font-bold transition cursor-pointer">
                        + / - Transaction
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* --- MODAL 1: ADD CUSTOMER --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <Users size={16} className="text-emerald-600" /> Add Customer Account
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleAddCustomer} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Customer Full Name *</label>
                <input 
                  type="text" 
                  required 
                  value={newCust.name} 
                  onChange={e => setNewCust({...newCust, name: e.target.value})} 
                  placeholder="e.g. Customer Name" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Phone Number *</label>
                  <input 
                    type="text" 
                    required 
                    value={newCust.phone} 
                    onChange={e => setNewCust({...newCust, phone: e.target.value})} 
                    placeholder="+971 50 000 0000" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">TRN Number</label>
                  <input 
                    type="text" 
                    value={newCust.trn} 
                    onChange={e => setNewCust({...newCust, trn: e.target.value})} 
                    placeholder="100000000000003" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-mono text-[11px] focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Opening Debit (Udhar) Balance ({currency})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  value={newCust.openingDebit} 
                  onChange={e => setNewCust({...newCust, openingDebit: e.target.value})} 
                  placeholder="0.00" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsAddModalOpen(false)} 
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50">
                  {loading ? 'Saving...' : 'Save Customer Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: KHATA TRANSACTION (GIVE / RECEIVE) --- */}
      {isTxModalOpen && selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-emerald-600">Khata Transaction</p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{selectedCustomer.name}</h3>
              </div>
              <button onClick={() => setIsTxModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleAddTransaction} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button 
                  type="button" 
                  onClick={() => setTxForm({...txForm, type: 'debit'})}
                  className={`py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                    txForm.type === 'debit' 
                      ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-slate-700 dark:text-rose-400' 
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                  }`}>
                  <ArrowUpRight size={15} /> You Gave (Debit / Udhar)
                </button>
                <button 
                  type="button" 
                  onClick={() => setTxForm({...txForm, type: 'credit'})}
                  className={`py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                    txForm.type === 'credit' 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-slate-700 dark:text-emerald-400' 
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                  }`}>
                  <ArrowDownLeft size={15} /> You Got (Credit / Received)
                </button>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Amount ({currency}) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={txForm.amount} 
                  onChange={e => setTxForm({...txForm, amount: e.target.value})} 
                  placeholder="500.00" 
                  className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold text-base text-emerald-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Remarks / Invoice Ref</label>
                <input 
                  type="text" 
                  value={txForm.remarks} 
                  onChange={e => setTxForm({...txForm, remarks: e.target.value})} 
                  placeholder="e.g. Invoice payment or cash credit" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus:outline-none text-slate-800 dark:text-slate-100" 
                />
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsTxModalOpen(false)} 
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className={`px-5 py-2 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50 ${
                    txForm.type === 'debit' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}>
                  {loading ? 'Processing...' : `Confirm ${txForm.type === 'debit' ? 'Debit (Udhar)' : 'Credit (Received)'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}