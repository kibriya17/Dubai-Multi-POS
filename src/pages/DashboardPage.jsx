import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  BarChart3, ShoppingCart, RefreshCcw, CreditCard, Users, 
  Wallet, ArrowUpRight, Clock, Package, AlertCircle 
} from 'lucide-react';

export default function DashboardPage() {
  const [stats, setStats] = useState({
    total_inventory: 0,
    total_sales: 0,
    card_sales: 0,
    cash_sales: 0,
    online_sales: 0,
    expenses: 0,
    net_profit: 0,
    low_stock: 0,
    customer_receivable: 0,
    supplier_deposited: 0,
    staff_salary: 0,
    upcoming_cheques: 0,
    cheques_count: 0,
    online_orders: {
      pending: 0,
      ongoing: 0,
      completed: 0,
      rto: 0,
      cancelled: 0,
      active_value: 0
    },
    maintenance_stock: 0,
    loss_value: 0,
    sales_trend: []
  });

  const [loading, setLoading] = useState(true);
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

  const fetchDashboardStats = () => {
    setLoading(true);
    API.get('/dashboard/stats')
      .then(res => {
        if (res.data && res.data.success) {
          setStats(res.data.data);
        }
      })
      .catch(err => {
        console.error('Failed to fetch dashboard metrics:', err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return `${currency} ${num.toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`;
  };

  return (
    <div className="space-y-6 pb-6 font-sans">
      
      {/* Top Header */}
      <div className="flex justify-between items-center bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <BarChart3 size={18} className="text-emerald-600 dark:text-emerald-400" /> Executive Dashboard
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">Real-time database telemetry and performance analytics</p>
        </div>
        <button 
          onClick={fetchDashboardStats}
          className="border border-slate-200 dark:border-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition text-slate-700 dark:text-slate-200">
          <RefreshCcw size={14} className={loading ? 'animate-spin text-emerald-600' : ''} />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Top 7 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-xs border border-slate-800 flex flex-col justify-between">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">TOTAL INVENTORY</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.total_inventory)}</h3>
          <p className="text-[9px] text-emerald-400 font-semibold mt-1"></p>
        </div>

        <div className="bg-indigo-700 text-white p-3.5 rounded-2xl shadow-xs flex flex-col justify-between">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider">TOTAL SALES</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.total_sales)}</h3>
          <p className="text-[9px] opacity-75 font-semibold mt-1"></p>
        </div>

        <div className="bg-purple-700 text-white p-3.5 rounded-2xl shadow-xs flex flex-col justify-between">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider">CARD SALES</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.card_sales)}</h3>
          <p className="text-[9px] opacity-75 font-semibold mt-1"></p>
        </div>

        <div className="bg-teal-700 text-white p-3.5 rounded-2xl shadow-xs flex flex-col justify-between">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider">CASH SALES</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.cash_sales)}</h3>
          <p className="text-[9px] opacity-75 font-semibold mt-1"></p>
        </div>

        <div className="bg-blue-700 text-white p-3.5 rounded-2xl shadow-xs flex flex-col justify-between">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider">ONLINE SALES</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.online_sales)}</h3>
          <p className="text-[9px] opacity-75 font-semibold mt-1"></p>
        </div>

        <div className="bg-rose-700 text-white p-3.5 rounded-2xl shadow-xs flex flex-col justify-between">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider">EXPENSES</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.expenses)}</h3>
          <p className="text-[9px] opacity-75 font-semibold mt-1"></p>
        </div>

        <div className="bg-emerald-700 text-white p-3.5 rounded-2xl shadow-xs flex flex-col justify-between">
          <p className="text-[10px] opacity-80 font-bold uppercase tracking-wider">NET PROFIT</p>
          <h3 className="text-sm font-extrabold mt-1">{formatCurrency(stats.net_profit)}</h3>
          <p className="text-[9px] opacity-75 font-semibold mt-1"></p>
        </div>
      </div>

      {/* Sales Analytics & Multi-Series Graph Trend (Cash, Card, Online) */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-50 dark:bg-slate-700/50 p-2 rounded-xl text-emerald-700 dark:text-emerald-400 font-bold text-xs flex items-center gap-1.5 border border-emerald-100 dark:border-slate-600/50">
              <ShoppingCart size={15} /> Sales Overview & Breakdown Trend
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span> Cash</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-purple-600"></span> Card</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span> Online</span>
          </div>
        </div>

        {/* Live Graph Visualizer */}
        <div className="h-52 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-end justify-between gap-3 h-36 pt-4 px-2">
            {Array.isArray(stats.sales_trend) && stats.sales_trend.length > 0 ? (
              stats.sales_trend.map((item, index) => {
                const maxVal = Math.max(...stats.sales_trend.map(i => Number(i.total) || 1));
                const cashH = Math.max(4, (Number(item.cash) / maxVal) * 100);
                const cardH = Math.max(4, (Number(item.card) / maxVal) * 100);
                const onlineH = Math.max(4, (Number(item.online) / maxVal) * 100);

                return (
                  <div key={index} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[9px] font-mono font-bold text-slate-700 dark:text-slate-300">{formatCurrency(item.total)}</span>
                    <div className="w-full flex items-end justify-center gap-0.5 h-full">
                      <div style={{ height: `${cashH}%` }} title={`Cash: ${formatCurrency(item.cash)}`} className="w-1/3 bg-teal-600 rounded-t-sm transition-all"></div>
                      <div style={{ height: `${cardH}%` }} title={`Card: ${formatCurrency(item.card)}`} className="w-1/3 bg-purple-600 rounded-t-sm transition-all"></div>
                      <div style={{ height: `${onlineH}%` }} title={`Online: ${formatCurrency(item.online)}`} className="w-1/3 bg-blue-600 rounded-t-sm transition-all"></div>
                    </div>
                    <span className="text-[9px] text-slate-400 truncate w-full text-center">{item.date}</span>
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs italic">
                No sales graph breakdown available in database yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Middle Row: Cheques, Receivables & Account Balances */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        
        {/* Upcoming Cheques */}
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 mb-3">Upcoming Cheques</h4>
            <div className="p-3 bg-amber-50 dark:bg-slate-900/50 border border-amber-200 dark:border-slate-700 rounded-xl text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-800 dark:text-slate-200">
                <span>Pending Cheques</span>
                <span className="text-emerald-700 dark:text-emerald-400">{formatCurrency(stats.upcoming_cheques)}</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {stats.cheques_count > 0 ? `${stats.cheques_count} pending cheques in DB` : '0 pending cheques in DB'}
              </p>
            </div>
          </div>
        </div>

        {/* Cheque Count */}
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 mb-2">Total Cheques</h4>
            <div className="flex items-center justify-center my-2">
              <div className="w-16 h-16 rounded-full border-4 border-emerald-500 flex items-center justify-center flex-col">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Count</span>
                <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">{stats.cheques_count || 0}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Receivable */}
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Customer Receivable</h4>
            <h2 className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{formatCurrency(stats.customer_receivable)}</h2>
            <p className="text-[10px] text-slate-400 mt-1">Real ledger sum</p>
          </div>
        </div>

        {/* Supplier Deposited */}
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Supplier Payables</h4>
            <h2 className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">{formatCurrency(stats.supplier_deposited)}</h2>
            <p className="text-[10px] text-slate-400 mt-1">Real vendor ledger</p>
          </div>
        </div>

        {/* Staff Salary */}
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Total Staff Salary</h4>
            <h2 className="text-lg font-extrabold text-purple-600 dark:text-purple-400 mt-1">{formatCurrency(stats.staff_salary)}</h2>
            <p className="text-[10px] text-slate-400 mt-1">Real payroll records</p>
          </div>
        </div>
      </div>

      {/* Online Delivery Sales & Inventory Loss */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        <div className="lg:col-span-2 bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Package size={15} className="text-emerald-600 dark:text-emerald-400" /> Online Delivery Sales
              </h4>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
              <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] text-slate-400 font-bold uppercase">PENDING</p>
                <p className="font-bold text-xs mt-1 text-slate-800 dark:text-slate-200">{stats.online_orders?.pending || 0} Orders</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] text-slate-400 font-bold uppercase">ONGOING</p>
                <p className="font-bold text-xs mt-1 text-slate-800 dark:text-slate-200">{stats.online_orders?.ongoing || 0} Orders</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] text-slate-400 font-bold uppercase">COMPLETED</p>
                <p className="font-bold text-xs mt-1 text-slate-800 dark:text-slate-200">{stats.online_orders?.completed || 0} Orders</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] text-slate-400 font-bold uppercase">RETURN/RTO</p>
                <p className="font-bold text-xs mt-1 text-slate-800 dark:text-slate-200">{stats.online_orders?.rto || 0} Orders</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] text-slate-400 font-bold uppercase">CANCELLED</p>
                <p className="font-bold text-xs mt-1 text-slate-800 dark:text-slate-200">{stats.online_orders?.cancelled || 0} Orders</p>
              </div>
            </div>
          </div>
          <div className="mt-3 bg-emerald-50 dark:bg-slate-900/50 p-2.5 rounded-xl flex justify-between items-center text-xs px-3.5 border border-emerald-100 dark:border-slate-700">
            <span className="font-bold text-emerald-800 dark:text-emerald-400 uppercase text-[11px]">ACTIVE DELIVERY VALUE</span>
            <span className="font-extrabold text-emerald-800 dark:text-emerald-400 font-mono">
              {formatCurrency(stats.online_orders?.active_value || 0)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Maintenance Stock</h4>
              <h2 className="text-base font-extrabold text-amber-600 dark:text-amber-400 mt-1">{formatCurrency(stats.maintenance_stock)}</h2>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xs flex flex-col justify-between">
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Loss Value</h4>
              <h2 className="text-base font-extrabold text-rose-600 dark:text-rose-400 mt-1">{formatCurrency(stats.loss_value)}</h2>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}