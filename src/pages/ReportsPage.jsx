import React, { useState, useEffect, useCallback } from 'react';
import API from '../services/api';
import {
  BarChart3,
  Printer,
  Truck,
  Users,
  ShieldCheck,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

const EMPTY_REPORT = {
  totalRevenue: 0,
  netProfit: 0,
  vatCollected: 0,
  totalExpenses: 0,
  totalPurchases: 0,
  totalReceivables: 0,
  totalPayables: 0
};

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export default function ReportsPage({
  selectedBranch = 'All Branches (UAE)',
  selectedBranchId = null
}) {
  const [reportData, setReportData] = useState(EMPTY_REPORT);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [dateRange, setDateRange] = useState('daily');
  const [startDate, setStartDate] = useState(getToday);
  const [endDate, setEndDate] = useState(getToday);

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

  const isAllBranches =
    !selectedBranch ||
    ['ALL BRANCHES (UAE)', 'ALL', 'ALL BRANCHES'].includes(
      String(selectedBranch).trim().toUpperCase()
    );

  const fetchReports = useCallback(async () => {
    if (dateRange === 'custom') {
      if (!startDate || !endDate) {
        setErrorMsg('Please select both start date and end date.');
        return;
      }

      if (startDate > endDate) {
        setErrorMsg('Start date cannot be later than end date.');
        return;
      }
    }

    setLoading(true);
    setErrorMsg('');

    const config = {
      headers: {},
      params: {
        range: dateRange
      }
    };

    if (dateRange === 'custom') {
      config.params.start_date = startDate;
      config.params.end_date = endDate;
    }

    if (!isAllBranches) {
      const branchName = String(selectedBranch).trim();

      config.headers['X-Branch-Name'] = branchName;
      config.params.branch = branchName;

      if (
        selectedBranchId !== null &&
        selectedBranchId !== undefined &&
        String(selectedBranchId).trim() !== ''
      ) {
        config.headers['X-Branch-Id'] = String(selectedBranchId);
        config.params.branch_id = selectedBranchId;
      }
    }

    try {
      const response = await API.get('/reports/summary', config);

      if (response.data?.success && response.data?.data) {
        setReportData({
          ...EMPTY_REPORT,
          ...response.data.data
        });
      } else {
        setReportData(EMPTY_REPORT);
        setErrorMsg(
          response.data?.message ||
          'The report data could not be loaded.'
        );
      }
    } catch (error) {
      console.error(
        'Report API error:',
        error.response?.status,
        error.response?.data || error.message
      );

      setReportData(EMPTY_REPORT);

      const responseData = error.response?.data;

      const validationMessage = responseData?.errors
        ? Object.values(responseData.errors).flat().join(' ')
        : '';

      const debugMessage = responseData?.debug_message || '';

      setErrorMsg(
        validationMessage ||
        debugMessage ||
        responseData?.message ||
        error.message ||
        'Failed to load financial report data from database.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    dateRange,
    startDate,
    endDate,
    isAllBranches,
    selectedBranch,
    selectedBranchId
  ]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = value => {
    return (Number(value) || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  const getDateRangeLabel = () => {
    switch (dateRange) {
      case 'daily':
        return `Today (${getToday()})`;
      case 'weekly':
        return 'Last 7 days';
      case 'monthly':
        return 'Current month';
      case 'custom':
        return `${startDate} to ${endDate}`;
      case 'all_time':
        return 'All recorded data';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6 pb-8 font-sans print:p-0">

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs flex items-center justify-between font-semibold shadow-xs print:hidden">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} />
            {errorMsg}
          </span>

          <button
            onClick={() => setErrorMsg('')}
            className="text-rose-500 hover:text-rose-700 cursor-pointer"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Report Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col xl:flex-row xl:justify-between xl:items-center gap-4 print:border-none print:shadow-none">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600 print:hidden">
            <BarChart3 size={24} />
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Business Intelligence &amp; Financial Reports (
              {selectedBranch || 'All Branches'})
            </h2>

            <p className="text-[11px] text-slate-400 mt-1">
              Financial report period: {getDateRangeLabel()}
            </p>

            <p className="text-[11px] text-slate-400">
              Real-time database aggregations for tax returns,
              profit &amp; loss, and balance statement
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            onClick={fetchReports}
            disabled={loading}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-50"
            title="Refresh Financial Data"
          >
            <RefreshCw
              size={15}
              className={loading ? 'animate-spin' : ''}
            />
          </button>

          <select
            value={dateRange}
            onChange={event => setDateRange(event.target.value)}
            className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 focus:outline-none cursor-pointer"
            aria-label="Select report date range"
          >
            <option value="daily">Daily / Today</option>
            <option value="weekly">Weekly / Last 7 Days</option>
            <option value="monthly">Monthly / Current Month</option>
            <option value="custom">Custom Date Range</option>
            <option value="all_time">All Time / Live DB</option>
          </select>

          <button
            onClick={handlePrint}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Printer size={16} />
            Print Statement
          </button>
        </div>

        {dateRange === 'custom' && (
          <div className="flex flex-wrap items-end gap-3 w-full xl:w-auto print:hidden">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="report-start-date"
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500"
              >
                Start Date
              </label>

              <input
                id="report-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={event => setStartDate(event.target.value)}
                className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="report-end-date"
                className="text-[10px] font-bold uppercase tracking-wider text-slate-500"
              >
                End Date
              </label>

              <input
                id="report-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={event => setEndDate(event.target.value)}
                className="px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 focus:outline-none"
              />
            </div>

            <button
              onClick={fetchReports}
              disabled={
                loading ||
                !startDate ||
                !endDate ||
                startDate > endDate
              }
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              Apply Dates
            </button>
          </div>
        )}
      </div>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">
            Total Gross Revenue
          </p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {formatCurrency(reportData.totalRevenue)}
          </h3>
          <span className="text-[10px] text-slate-400 font-semibold mt-1 inline-block">
            From sales table
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">
            Net Operating Profit
          </p>
          <h3
            className={`text-xl font-bold mt-1 ${
              Number(reportData.netProfit) >= 0
                ? 'text-indigo-600'
                : 'text-rose-600'
            }`}
          >
            {currency} {formatCurrency(reportData.netProfit)}
          </h3>
          <span className="text-[10px] text-slate-400 font-semibold mt-1 inline-block">
            Revenue - (Purchases + Expenses)
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">
            Tax Collected (VAT)
          </p>
          <h3 className="text-xl font-bold mt-1 text-amber-600">
            {currency} {formatCurrency(reportData.vatCollected)}
          </h3>
          <span className="text-[10px] text-slate-400 font-semibold mt-1 inline-block">
            From recorded tax or percentage of sales
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">
            Total Business Expenses
          </p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">
            {currency} {formatCurrency(reportData.totalExpenses)}
          </h3>
          <span className="text-[10px] text-slate-400 font-semibold mt-1 inline-block">
            From expenses table
          </span>
        </div>
      </div>

      {/* Purchases, Receivables and Payables */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Inventory Purchases
            </h3>
            <Truck size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {currency} {formatCurrency(reportData.totalPurchases)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Purchases in selected report period
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Customer Receivables (Dr)
            </h3>
            <Users size={18} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-blue-600">
            {currency} {formatCurrency(reportData.totalReceivables)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            From customer balances / dated ledger records
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Supplier Payables (Cr)
            </h3>
            <ShieldCheck size={18} className="text-rose-600" />
          </div>
          <p className="text-2xl font-bold text-rose-600">
            {currency} {formatCurrency(reportData.totalPayables)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            From supplier balances / dated ledger records
          </p>
        </div>
      </div>

      {loading && (
        <p className="text-xs text-slate-400 print:hidden">
          Loading financial reports...
        </p>
      )}
    </div>
  );
}