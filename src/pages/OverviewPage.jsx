import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  FileText, RefreshCcw, Printer, FileSpreadsheet, 
  DollarSign, AlertCircle, ShoppingCart, Play, Square, History, X, CheckCircle2, Clock 
} from 'lucide-react';

export default function OverviewPage() {
  const [hasActiveShift, setHasActiveShift] = useState(false);
  const [currentShift, setCurrentShift] = useState(null);
  const [shiftsHistory, setShiftsHistory] = useState([]);
  const [selectedShiftId, setSelectedShiftId] = useState('');

  const [overviewData, setOverviewData] = useState({
    opening_cash: 0,
    expected_cash: 0,
    total_sales: 0,
    card_sales: 0,
    cash_sales: 0,
    expenses: 0,
    purchase_expenses: 0,
    net_profit: 0,
    sales_list: []
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'AED');

  // Modals
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);

  // Form states
  const [openingCashInput, setOpeningCashInput] = useState('0');
  const [closingCashInput, setClosingCashInput] = useState('0');
  const [shiftNotes, setShiftNotes] = useState('');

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

  // Fetch Overview Data
  const fetchOverview = (shiftId = '') => {
    setLoading(true);
    setErrorMsg('');

    let url = '/overview';
    if (shiftId) url += `?shift_id=${shiftId}`;

    API.get(url)
      .then(res => {
        if (res.data && res.data.success) {
          setHasActiveShift(res.data.has_active_shift);
          setCurrentShift(res.data.current_shift);
          setShiftsHistory(res.data.shifts_history || []);
          setOverviewData(res.data.data || {
            opening_cash: 0,
            expected_cash: 0,
            total_sales: 0,
            card_sales: 0,
            cash_sales: 0,
            expenses: 0,
            purchase_expenses: 0,
            net_profit: 0,
            sales_list: []
          });
        }
      })
      .catch(err => {
        console.error('Overview error:', err);
        setErrorMsg(err.response?.data?.message || 'Failed to load shift overview. Please check database connection.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOverview(selectedShiftId);
  }, [selectedShiftId]);

  // Handle Start Day (Shop Open)
  const handleStartDay = (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    API.post('/overview/start-day', {
      opening_cash: parseFloat(openingCashInput || 0),
      notes: shiftNotes
    })
      .then(res => {
        setLoading(false);
        setIsStartModalOpen(false);
        setSuccessMsg('Store Day STARTED successfully!');
        setOpeningCashInput('0');
        setShiftNotes('');
        setSelectedShiftId(''); // Reset to active shift
        fetchOverview();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to start store day. A shift may already be open.');
      });
  };

  // Handle End Day (Shop Close)
  const handleEndDay = (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    API.post('/overview/end-day', {
      closing_cash: parseFloat(closingCashInput || 0),
      notes: shiftNotes
    })
      .then(res => {
        setLoading(false);
        setIsEndModalOpen(false);
        setSuccessMsg('Store Day CLOSED and record finalized successfully!');
        setClosingCashInput('0');
        setShiftNotes('');
        setSelectedShiftId('');
        fetchOverview();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to close store day.');
      });
  };

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return `${currency} ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-6 pb-8 font-sans print:p-0">
      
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

      {/* Top Banner Card */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700/50 p-2.5 rounded-xl text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-slate-600/50">
            <FileText size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Store Day Overview & Shift Session
              </h2>
              {hasActiveShift ? (
                <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-2.5 py-0.5 rounded-md flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span> STORE OPEN (ACTIVE SHIFT)
                </span>
              ) : (
                <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[10px] font-bold px-2.5 py-0.5 rounded-md flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-rose-500 rounded-full"></span> STORE CLOSED
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {currentShift ? `Shift Started: ${new Date(currentShift.start_time).toLocaleString()}` : 'No active shift running currently.'}
            </p>
          </div>
        </div>

        {/* Action Buttons: Start Day / End Day */}
        <div className="flex items-center gap-3">
          {!hasActiveShift ? (
            <button 
              onClick={() => setIsStartModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer">
              <Play size={16} /> START DAY (OPEN SHOP)
            </button>
          ) : (
            <button 
              onClick={() => {
                setClosingCashInput(overviewData.expected_cash.toString());
                setIsEndModalOpen(true);
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer">
              <Square size={16} /> END DAY (CLOSE SHOP)
            </button>
          )}

          <button onClick={() => fetchOverview(selectedShiftId)} className="p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition">
            <RefreshCcw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Shifts History Selection Filter */}
      {shiftsHistory.length > 0 && (
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <History size={16} className="text-emerald-600 dark:text-emerald-400" /> Shift History Records:
          </div>
          <select 
            value={selectedShiftId}
            onChange={e => setSelectedShiftId(e.target.value)}
            className="w-full sm:w-auto px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-900/50 text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer">
            <option value="">-- Active Shift / Current Live --</option>
            {shiftsHistory.map(s => (
              <option key={s.id} value={s.id}>
                Shift #{s.id} ({new Date(s.start_time).toLocaleDateString()}) [{String(s.status).toUpperCase()}] - Sales: {formatCurrency(s.total_sales)}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Opening Cash in Till</p>
          <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-1">{formatCurrency(overviewData.opening_cash)}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Set at start of store day</p>
        </div>

        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Shift Gross Sales</p>
          <h3 className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{formatCurrency(overviewData.total_sales)}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Total checkout revenue in shift</p>
        </div>

        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cash Collected</p>
          <h3 className="text-base font-extrabold text-blue-600 dark:text-blue-400 mt-1">{formatCurrency(overviewData.cash_sales)}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Cash payment method sales</p>
        </div>

        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Card / Digital Sales</p>
          <h3 className="text-base font-extrabold text-purple-600 dark:text-purple-400 mt-1">{formatCurrency(overviewData.card_sales)}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Card & bank transfer settlements</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Expected Till Cash</p>
          <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-1">{formatCurrency(overviewData.expected_cash)}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Opening Cash + Cash Sales - Expenses</p>
        </div>

        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Shift Expenses</p>
          <h3 className="text-base font-extrabold text-rose-600 dark:text-rose-400 mt-1">{formatCurrency(overviewData.expenses)}</h3>
          <p className="text-[10px] text-slate-400 mt-1">Operating expenses recorded in shift</p>
        </div>

        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Shift Net Profit</p>
          <h3 className={`text-base font-extrabold mt-1 ${overviewData.net_profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {formatCurrency(overviewData.net_profit)}
          </h3>
          <p className="text-[10px] text-slate-400 mt-1">Sales - (Expenses + Stock Purchases)</p>
        </div>
      </div>

      {/* Shift Sales Table */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-700/80">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Shift Sales Transactions
          </h4>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-400 border-b dark:border-slate-700 font-bold uppercase text-[10px]">
                <th className="p-3.5">Invoice</th>
                <th className="p-3.5">Time</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Payment Method</th>
                <th className="p-3.5 text-right">Total ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {(!overviewData.sales_list || overviewData.sales_list.length === 0) ? (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-slate-400">
                    <ShoppingCart size={32} className="mx-auto mb-2 opacity-30 text-emerald-600" />
                    <p className="font-bold">No sales recorded during this shift period.</p>
                  </td>
                </tr>
              ) : (
                overviewData.sales_list.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                    <td className="p-3.5 font-bold text-emerald-600 dark:text-emerald-400 font-mono">{s.invoice_number}</td>
                    <td className="p-3.5 text-slate-500 dark:text-slate-400 font-mono text-[11px]">{new Date(s.created_at).toLocaleTimeString()}</td>
                    <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">{s.customer ? s.customer.name : 'Walk-in'}</td>
                    <td className="p-3.5 uppercase font-bold text-[10px] text-slate-700 dark:text-slate-300">{s.payment_method}</td>
                    <td className="p-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400 font-mono">{formatCurrency(s.total_amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- START DAY MODAL --- */}
      {isStartModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="p-5 border-b dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <Play size={18} className="text-emerald-600" /> Open Shop / Start Store Day
              </h3>
              <button onClick={() => setIsStartModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleStartDay} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Opening Till Cash ({currency}) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={openingCashInput} 
                  onChange={e => setOpeningCashInput(e.target.value)} 
                  className="w-full px-3 py-2 border rounded-xl font-bold text-emerald-600 text-base focus:outline-none dark:bg-slate-900 dark:border-slate-700 dark:text-emerald-400" 
                />
                <p className="text-[10px] text-slate-400 mt-1">Enter physical cash available in till drawer at shop open.</p>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Notes / Opening Remarks</label>
                <textarea 
                  rows="2" 
                  value={shiftNotes} 
                  onChange={e => setShiftNotes(e.target.value)} 
                  placeholder="Optional notes..." 
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 focus:outline-none text-slate-800 dark:text-slate-100">
                </textarea>
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setIsStartModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50">
                  {loading ? 'Opening...' : 'Start Store Day'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- END DAY MODAL --- */}
      {isEndModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="p-5 border-b dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <Square size={18} /> Close Shop / End Store Day
              </h3>
              <button onClick={() => setIsEndModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleEndDay} className="p-5 space-y-4 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl space-y-1.5 border dark:border-slate-700">
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-200">
                  <span>Shift Total Sales:</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(overviewData.total_sales)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-700 dark:text-slate-200">
                  <span>Expected Till Cash:</span>
                  <span className="text-indigo-600 dark:text-indigo-400">{formatCurrency(overviewData.expected_cash)}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Actual Closing Till Cash ({currency}) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={closingCashInput} 
                  onChange={e => setClosingCashInput(e.target.value)} 
                  className="w-full px-3 py-2 border rounded-xl font-bold text-rose-600 text-base focus:outline-none dark:bg-slate-900 dark:border-slate-700 dark:text-rose-400" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Closing Remarks</label>
                <textarea 
                  rows="2" 
                  value={shiftNotes} 
                  onChange={e => setShiftNotes(e.target.value)} 
                  placeholder="Optional closing notes..." 
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 focus:outline-none text-slate-800 dark:text-slate-100">
                </textarea>
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setIsEndModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50">
                  {loading ? 'Closing Shift...' : 'End Store Day & Freeze Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}