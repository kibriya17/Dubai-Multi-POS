import React, { useState, useEffect, useRef } from 'react';
import API from '../services/api';
import { 
  DollarSign, Plus, Search, CheckCircle2, X, Trash2, FileText, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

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

  const isFetching = useRef(false);

  const [form, setForm] = useState({
    title: '',
    category: 'Rent',
    branch: 'Dubai Main Branch',
    amount: '',
    paymentMethod: 'Cash',
    expenseDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.branches)) return res.data.branches;
    return [];
  };

  const fetchExpenses = () => {
    if (isFetching.current) return;
    isFetching.current = true;
    setTableLoading(true);
    setErrorMsg('');

    API.get('/expenses')
      .then(res => {
        setExpenses(extractArray(res));
        setErrorMsg('');
      })
      .catch(err => {
        console.error('Error fetching expenses:', err.response || err);
        setErrorMsg(err.response?.data?.message || 'Failed to fetch expenses from database.');
      })
      .finally(() => {
        setTableLoading(false);
        isFetching.current = false;
      });
  };

  const fetchBranches = () => {
    API.get('/branches')
      .then(res => {
        const branchList = extractArray(res);
        setBranches(branchList);
        if (branchList.length > 0) {
          setForm(prev => ({
            ...prev,
            branch: prev.branch || branchList[0].name
          }));
        }
      })
      .catch(err => console.error('Error fetching branches:', err));
  };

  useEffect(() => {
    fetchExpenses();
    fetchBranches();

    const handleBranchUpdate = () => {
      fetchExpenses();
    };
    window.addEventListener('branchUpdated', handleBranchUpdate);
    return () => window.removeEventListener('branchUpdated', handleBranchUpdate);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title || !form.amount) {
      setErrorMsg('Please fill in title and amount.');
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
      title: form.title,
      category: form.category,
      branch: form.branch,
      amount: amt,
      payment_method: form.paymentMethod,
      expense_date: form.expenseDate,
      notes: form.notes
    };

    API.post('/expenses', payload)
      .then(() => {
        setLoading(false);
        setIsModalOpen(false);
        setSuccessMsg('Expense recorded successfully in database!');
        fetchExpenses();
        setForm({
          title: '',
          category: 'Rent',
          branch: branches[0]?.name || 'Dubai Main Branch',
          amount: '',
          paymentMethod: 'Cash',
          expenseDate: new Date().toISOString().split('T')[0],
          notes: ''
        });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to save expense record.');
      });
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this expense record permanently?')) {
      API.delete(`/expenses/${id}`)
        .then(() => {
          setSuccessMsg('Expense record deleted successfully!');
          fetchExpenses();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => alert(err.response?.data?.message || 'Failed to delete expense record'));
    }
  };

  const totalExpenseAmount = expenses.reduce((acc, exp) => acc + parseFloat(exp.amount || 0), 0);
  const rentTotal = expenses.filter(e => e.category === 'Rent').reduce((a, c) => a + parseFloat(c.amount || 0), 0);
  const utilitiesTotal = expenses.filter(e => e.category === 'Utilities').reduce((a, c) => a + parseFloat(c.amount || 0), 0);
  const salariesTotal = expenses.filter(e => e.category === 'Salaries').reduce((a, c) => a + parseFloat(c.amount || 0), 0);

  const filteredExpenses = expenses.filter(exp => {
    const titleStr = (exp.title || '').toLowerCase();
    const branchStr = (exp.branch || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    
    const matchesSearch = titleStr.includes(q) || branchStr.includes(q);
    const matchesCat = selectedCategory === 'All' || exp.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6 pb-8 font-sans">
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

      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600">
            <DollarSign size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Business Expenses Management
            </h2>
            <p className="text-[11px] text-slate-400">
              Track daily operational costs, branch overheads, and financial outflows
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchExpenses}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Database Records">
            <RefreshCw size={15} className={tableLoading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => { setIsModalOpen(true); setErrorMsg(''); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Record New Expense
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Expenses Outflow</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">
            {currency} {totalExpenseAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Rent Outflows</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">
            {currency} {rentTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Utilities & Bills</p>
          <h3 className="text-xl font-bold mt-1 text-amber-600">
            {currency} {utilitiesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Salaries & Staff</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {salariesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex gap-3 items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search expense title or branch..." 
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto">
          {['All', 'Rent', 'Utilities', 'Salaries', 'Marketing', 'Maintenance', 'Supplies'].map(cat => (
            <button 
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                selectedCategory === cat 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Expense Title & Notes</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Branch</th>
              <th className="p-3.5">Payment Method</th>
              <th className="p-3.5">Amount ({currency})</th>
              <th className="p-3.5">Date</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredExpenses.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-16 text-slate-400">
                  <FileText size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No expense records found in database</p>
                  <p className="text-[10px] mt-1">Click "Record New Expense" to add entries.</p>
                </td>
              </tr>
            ) : (
              filteredExpenses.map(exp => (
                <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                  <td className="p-3.5">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{exp.title}</p>
                    <p className="text-[10px] text-slate-400">{exp.notes || 'No remarks'}</p>
                  </td>
                  <td className="p-3.5">
                    <span className="bg-purple-50 text-purple-700 dark:bg-slate-700 dark:text-purple-300 px-2 py-0.5 rounded-md text-[10px] font-bold">
                      {exp.category}
                    </span>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-600 dark:text-slate-300">{exp.branch}</td>
                  <td className="p-3.5 font-semibold text-slate-500">{exp.payment_method || exp.paymentMethod || 'Cash'}</td>
                  <td className="p-3.5 font-bold text-rose-600">
                    {currency} {parseFloat(exp.amount || 0).toFixed(2)}
                  </td>
                  <td className="p-3.5 text-slate-500 font-mono text-[11px]">{exp.expense_date || exp.expenseDate || 'Today'}</td>
                  <td className="p-3.5 text-right">
                    <button 
                      onClick={() => handleDelete(exp.id)}
                      className="p-1.5 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition cursor-pointer"
                      title="Delete Record">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <DollarSign size={16} className="text-emerald-600" /> Record Business Expense
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Expense Title *</label>
                <input 
                  type="text" 
                  required 
                  value={form.title} 
                  onChange={e => setForm({...form, title: e.target.value})} 
                  placeholder="e.g. Office Rent for October" 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Category *</label>
                  <select 
                    value={form.category} 
                    onChange={e => setForm({...form, category: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none cursor-pointer">
                    <option value="Rent">Rent</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Salaries">Salaries</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Supplies">Supplies</option>
                  </select>
                </div>
               
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Amount ({currency}) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={form.amount} 
                    onChange={e => setForm({...form, amount: e.target.value})} 
                    placeholder="5000.00" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold text-emerald-600 text-sm focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Payment Method *</label>
                  <select 
                    value={form.paymentMethod} 
                    onChange={e => setForm({...form, paymentMethod: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none cursor-pointer">
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Expense Date *</label>
                <input 
                  type="date" 
                  required 
                  value={form.expenseDate} 
                  onChange={e => setForm({...form, expenseDate: e.target.value})} 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-bold focus:outline-none" 
                />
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
                  {loading ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}