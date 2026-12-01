import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Users, Plus, Search, Phone, CheckCircle2, X, ArrowUpRight, ArrowDownLeft, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  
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

  // New Supplier Form
  const [newSupp, setNewSupp] = useState({
    name: '',
    phone: '',
    trn: '',
    openingBalance: ''
  });

  // Transaction Form (Paid / Purchase)
  const [txForm, setTxForm] = useState({
    type: 'payment', // payment (Aapne pay kiya) or purchase (Mazeed purchase kiya)
    amount: '',
    remarks: ''
  });

  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.suppliers)) return res.data.suppliers;
    return [];
  };

  // Fetch Suppliers from Backend Database
  const fetchSuppliers = () => {
    setTableLoading(true);
    setErrorMsg('');

    API.get('/suppliers-ledger')
      .then(res => setSuppliers(extractArray(res)))
      .catch(() => {
        // Fallback to alternative endpoint if configured
        API.get('/suppliers')
          .then(res => setSuppliers(extractArray(res)))
          .catch(err => {
            console.error('Error fetching suppliers:', err);
            setSuppliers([]);
            setErrorMsg('Failed to load suppliers from database.');
          });
      })
      .finally(() => setTableLoading(false));
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  // 1. Add New Supplier Account
  const handleAddSupplier = (e) => {
    e.preventDefault();
    if (!newSupp.name) {
      setErrorMsg('Supplier name is required.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const payload = {
      name: newSupp.name,
      phone: newSupp.phone || 'N/A',
      trn: newSupp.trn || 'N/A',
      payable: parseFloat(newSupp.openingBalance || 0),
      opening_balance: parseFloat(newSupp.openingBalance || 0),
      paid: 0
    };

    API.post('/suppliers-ledger', payload)
      .then(() => {
        setLoading(false);
        setIsAddModalOpen(false);
        setSuccessMsg('Supplier account created successfully in database!');
        fetchSuppliers();
        setNewSupp({ name: '', phone: '', trn: '', openingBalance: '' });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to create supplier account.');
      });
  };

  // 2. Add Payment or Purchase Transaction
  const handleAddTransaction = (e) => {
    e.preventDefault();
    if (!txForm.amount || !selectedSupplier) {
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
      remarks: txForm.remarks || (txForm.type === 'payment' ? 'Manual Payment Settlement' : 'Manual Credit Purchase')
    };

    API.post(`/suppliers-ledger/${selectedSupplier.id}/transaction`, payload)
      .then(() => {
        setLoading(false);
        setIsTxModalOpen(false);
        setSuccessMsg(`Supplier transaction of ${currency} ${amt.toFixed(2)} recorded successfully!`);
        fetchSuppliers();
        setTxForm({ type: 'payment', amount: '', remarks: '' });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to record transaction.');
      });
  };

  // KPI Calculations
  const totalPayableAmount = suppliers.reduce((acc, s) => acc + parseFloat(s.payable || s.debit || 0), 0);
  const totalPaidAmount = suppliers.reduce((acc, s) => acc + parseFloat(s.paid || s.credit || 0), 0);
  const totalPayables = totalPayableAmount - totalPaidAmount;

  const filteredSuppliers = suppliers.filter(s => {
    const q = searchQuery.toLowerCase();
    const nameStr = (s.name || '').toLowerCase();
    const phoneStr = (s.phone || '').toLowerCase();
    return nameStr.includes(q) || phoneStr.includes(q);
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
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Supplier Debit / Credit (Payables Ledger)
            </h2>
            <p className="text-[11px] text-slate-400">
              Manage real vendor dues, purchase khata, and payment settlements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchSuppliers}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Database Records">
            <RefreshCw size={15} className={tableLoading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => { setIsAddModalOpen(true); setErrorMsg(''); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Add New Supplier
          </button>
        </div>
      </div>

      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Net Payables</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">
            {currency} {totalPayables.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Purchases (Payable)</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">
            {currency} {totalPayableAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Paid to Suppliers</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {totalPaidAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Supplier Accounts Ledger
          </h3>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search supplier or phone..." 
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
            />
          </div>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Supplier Company & TRN</th>
              <th className="p-3.5">Phone Number</th>
              <th className="p-3.5 text-right">Total Purchases (Payable)</th>
              <th className="p-3.5 text-right">Total Paid (Settled)</th>
              <th className="p-3.5 text-right">Net Balance Due</th>
              <th className="p-3.5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredSuppliers.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-16 text-slate-400">
                  <Users size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No supplier records found in database</p>
                  <p className="text-[10px] mt-1">Add suppliers or create purchase orders to populate this ledger.</p>
                </td>
              </tr>
            ) : (
              filteredSuppliers.map(supp => {
                const payable = parseFloat(supp.payable || supp.debit || 0);
                const paid = parseFloat(supp.paid || supp.credit || 0);
                const balance = payable - paid;

                return (
                  <tr key={supp.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{supp.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">TRN: {supp.trn || 'N/A'}</p>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1">
                        <Phone size={12} className="text-emerald-600" /> {supp.phone || 'N/A'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right font-bold text-slate-800 dark:text-slate-100">
                      {currency} {payable.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right font-bold text-emerald-600">
                      {currency} {paid.toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right font-bold text-rose-600">
                      {currency} {Math.abs(balance).toFixed(2)} {balance > 0 ? '(Due)' : '(Settled)'}
                    </td>
                    <td className="p-3.5 text-center">
                      <button 
                        onClick={() => { setSelectedSupplier(supp); setIsTxModalOpen(true); }}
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

      {/* --- MODAL 1: ADD SUPPLIER --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <Users size={16} className="text-emerald-600" /> Add Supplier Account
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleAddSupplier} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Supplier Company Name *</label>
                <input 
                  type="text" 
                  required 
                  value={newSupp.name} 
                  onChange={e => setNewSupp({...newSupp, name: e.target.value})} 
                  placeholder="e.g. Supplier Company Name" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Phone Number</label>
                  <input 
                    type="text" 
                    value={newSupp.phone} 
                    onChange={e => setNewSupp({...newSupp, phone: e.target.value})} 
                    placeholder="+971 4 000 0000" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">TRN Number</label>
                  <input 
                    type="text" 
                    value={newSupp.trn} 
                    onChange={e => setNewSupp({...newSupp, trn: e.target.value})} 
                    placeholder="100000000000003" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-mono text-[11px] focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Opening Payable Balance ({currency})</label>
                <input 
                  type="number" 
                  step="0.01" 
                  value={newSupp.openingBalance} 
                  onChange={e => setNewSupp({...newSupp, openingBalance: e.target.value})} 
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
                  {loading ? 'Saving...' : 'Save Supplier Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: KHATA TRANSACTION (PAYMENT / PURCHASE) --- */}
      {isTxModalOpen && selectedSupplier && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-emerald-600">Supplier Khata Transaction</p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{selectedSupplier.name}</h3>
              </div>
              <button onClick={() => setIsTxModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleAddTransaction} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button 
                  type="button" 
                  onClick={() => setTxForm({...txForm, type: 'payment'})}
                  className={`py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                    txForm.type === 'payment' 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-slate-700 dark:text-emerald-400' 
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                  }`}>
                  <ArrowDownLeft size={15} /> You Paid (Credit)
                </button>
                <button 
                  type="button" 
                  onClick={() => setTxForm({...txForm, type: 'purchase'})}
                  className={`py-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                    txForm.type === 'purchase' 
                      ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-slate-700 dark:text-rose-400' 
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                  }`}>
                  <ArrowUpRight size={15} /> New Purchase (Debit)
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
                  placeholder="1000.00" 
                  className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold text-base text-emerald-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Remarks / PO Reference</label>
                <input 
                  type="text" 
                  value={txForm.remarks} 
                  onChange={e => setTxForm({...txForm, remarks: e.target.value})} 
                  placeholder="e.g. PO #9001 payment via bank" 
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
                    txForm.type === 'payment' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}>
                  {loading ? 'Processing...' : `Confirm ${txForm.type === 'payment' ? 'Payment (Paid)' : 'Purchase (Payable)'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}