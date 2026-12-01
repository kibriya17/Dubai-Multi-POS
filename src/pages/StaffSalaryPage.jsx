import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { Users, CheckCircle2, Clock, AlertCircle, RefreshCw, Edit3, Save, Search, History, X, PlusCircle } from 'lucide-react';

export default function StaffSalaryPage({ selectedBranch, selectedBranchId }) {
  const [staffList, setStaffList] = useState([]);
  const [summary, setSummary] = useState({ total_paid: 0, total_pending: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [tempSalary, setTempSalary] = useState('');
  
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

  // Advance Modal States
  const [advanceModalOpen, setAdvanceModalOpen] = useState(false);
  const [activeAdvanceStaff, setActiveAdvanceStaff] = useState(null);
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [advanceNote, setAdvanceNote] = useState('');
  const [advanceDate, setAdvanceDate] = useState(new Date().toISOString().split('T')[0]);

  // Search & History Modal states
  const [searchQuery, setSearchQuery] = useState('');
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedStaffHistory, setSelectedStaffHistory] = useState([]);
  const [activeStaffName, setActiveStaffName] = useState('');

  const currentBranch = selectedBranch || 'All Branches';
  const branchId = selectedBranchId || '';

  const fetchStaffSalaries = () => {
    setLoading(true);
    setErrorMsg('');

    const config = {
      headers: {
        'X-Branch-Name': currentBranch,
        'X-Branch-Id': branchId ? String(branchId) : '',
        'branch': currentBranch
      },
      params: {
        branch: currentBranch,
        branch_id: branchId
      }
    };

    API.get('/staff-salaries', config)
      .then(res => {
        if (res.data && res.data.success) {
          setStaffList(res.data.data);
          setSummary(res.data.summary);
        }
      })
      .catch(err => {
        console.error('Error fetching staff salaries:', err);
        setErrorMsg('Failed to load staff salary records.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStaffSalaries();
  }, [selectedBranch, selectedBranchId]);

  const handleSaveSalary = (id) => {
    API.put(`/staff-salaries/${id}/salary`, { salary: tempSalary })
      .then(res => {
        if (res.data && res.data.success) {
          setSuccessMsg('Staff salary updated successfully!');
          setEditingId(null);
          fetchStaffSalaries();
          setTimeout(() => setSuccessMsg(''), 4000);
        }
      })
      .catch(err => {
        setErrorMsg('Failed to update salary.');
      });
  };

  const handleOpenAdvanceModal = (staff) => {
    setActiveAdvanceStaff(staff);
    setAdvanceAmount('');
    setAdvanceNote('');
    setAdvanceDate(new Date().toISOString().split('T')[0]);
    setAdvanceModalOpen(true);
  };

  const handleSubmitAdvance = (e) => {
    e.preventDefault();
    if (!activeAdvanceStaff) return;

    API.post(`/staff-salaries/${activeAdvanceStaff.id}/advance`, {
      amount: advanceAmount,
      note: advanceNote,
      advance_date: advanceDate
    })
      .then(res => {
        if (res.data && res.data.success) {
          setSuccessMsg('Advance given successfully!');
          setAdvanceModalOpen(false);
          fetchStaffSalaries();
          setTimeout(() => setSuccessMsg(''), 4000);
        }
      })
      .catch(err => {
        setErrorMsg('Failed to record advance payment.');
      });
  };

  const handlePaySalary = (id) => {
    API.post(`/staff-salaries/${id}/pay`)
      .then(res => {
        if (res.data && res.data.success) {
          setSuccessMsg(res.data.message);
          fetchStaffSalaries();
          setTimeout(() => setSuccessMsg(''), 4000);
        }
      })
      .catch(err => {
        setErrorMsg('Failed to process salary payment.');
      });
  };

  const handleViewHistory = (staff) => {
    setActiveStaffName(staff.name);
    API.get(`/staff-salaries/${staff.id}/history`)
      .then(res => {
        if (res.data && res.data.success) {
          setSelectedStaffHistory(res.data.data || []);
        } else {
          setSelectedStaffHistory([]);
        }
        setHistoryModalOpen(true);
      })
      .catch(err => {
        setSelectedStaffHistory([]);
        setHistoryModalOpen(true);
      });
  };

  const formatCurrency = (val) => {
    return parseFloat(val || 0).toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  };

  const filteredStaffList = staffList.filter(staff => 
    staff.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    staff.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-8 font-sans">
      
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs flex items-center justify-between font-semibold shadow-xs">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="text-rose-500 hover:text-rose-700">✕</button>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-2xl text-xs flex items-center justify-between font-semibold shadow-xs">
          <span className="flex items-center gap-2"><CheckCircle2 size={16} /> {successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-500 hover:text-emerald-700">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600">
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Staff Salary Management ({currentBranch})
            </h2>
            <p className="text-[11px] text-slate-400">
              Assign basic salaries, track multiple advances, net pending, and manage payment cycles
            </p>
          </div>
        </div>

        <button 
          onClick={fetchStaffSalaries}
          className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
          title="Refresh Salaries">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Total Salaries Paid</p>
            <h3 className="text-2xl font-bold mt-1 text-emerald-600">{currency} {formatCurrency(summary.total_paid)}</h3>
            <span className="text-[10px] text-slate-400 mt-1 inline-block">Cleared salary disbursements</span>
          </div>
          <div className="bg-emerald-50 dark:bg-slate-700 p-3 rounded-2xl text-emerald-600">
            <CheckCircle2 size={24} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Total Salaries Pending</p>
            <h3 className="text-2xl font-bold mt-1 text-amber-600">{currency} {formatCurrency(summary.total_pending)}</h3>
            <span className="text-[10px] text-slate-400 mt-1 inline-block">Due after advance deductions</span>
          </div>
          <div className="bg-amber-50 dark:bg-slate-700 p-3 rounded-2xl text-amber-600">
            <Clock size={24} />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by name or email..." 
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-900 focus:outline-none"
          />
        </div>
        <div className="text-xs text-slate-400 font-semibold">
          Showing {filteredStaffList.length} of {staffList.length} staff
        </div>
      </div>

      {/* Staff Salary Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-200">Staff Payroll List</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
                <th className="p-3.5 font-bold">Staff Name</th>
                <th className="p-3.5 font-bold">Email</th>
                <th className="p-3.5 font-bold">Basic Salary ({currency})</th>
                <th className="p-3.5 font-bold">Total Advances ({currency})</th>
                <th className="p-3.5 font-bold">Net Pending ({currency})</th>
                <th className="p-3.5 font-bold">Status</th>
                <th className="p-3.5 font-bold">Last Paid Date</th>
                <th className="p-3.5 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {filteredStaffList.length > 0 ? (
                filteredStaffList.map((staff) => {
                  const isPaid = (staff.salary_status || 'Pending').toLowerCase() === 'paid';
                  const isEditing = editingId === staff.id;
                  
                  const basicSalary = parseFloat(staff.salary || 0);
                  const totalAdvance = parseFloat(staff.total_advance || 0);
                  const netPending = Math.max(0, basicSalary - totalAdvance);

                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/50 transition">
                      <td className="p-3.5 font-bold text-slate-800 dark:text-slate-100">{staff.name}</td>
                      <td className="p-3.5 text-slate-500">{staff.email}</td>
                      
                      {/* Basic Salary Column */}
                      <td className="p-3.5">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <input 
                              type="number" 
                              value={tempSalary}
                              onChange={(e) => setTempSalary(e.target.value)}
                              className="w-24 px-2 py-1 border rounded-lg text-xs font-bold bg-white dark:bg-slate-900"
                              placeholder="Salary"
                            />
                            <button onClick={() => handleSaveSalary(staff.id)} className="bg-emerald-600 text-white p-1.5 rounded-lg hover:bg-emerald-700"><Save size={14} /></button>
                            <button onClick={() => setEditingId(null)} className="text-slate-400">✕</button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700 dark:text-slate-200">{currency} {formatCurrency(basicSalary)}</span>
                            <button onClick={() => { setEditingId(staff.id); setTempSalary(staff.salary || ''); }} className="text-emerald-600 hover:text-emerald-700 p-1" title="Edit Salary"><Edit3 size={14} /></button>
                          </div>
                        )}
                      </td>

                      {/* Total Advances Column with Give Advance Button */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-rose-500">{currency} {formatCurrency(totalAdvance)}</span>
                          <button 
                            onClick={() => handleOpenAdvanceModal(staff)} 
                            className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition cursor-pointer"
                            title="Give Advance">
                            <PlusCircle size={13} /> Give Advance
                          </button>
                        </div>
                      </td>

                      {/* Net Pending Column */}
                      <td className="p-3.5 font-bold text-amber-600">
                        {currency} {formatCurrency(netPending)}
                      </td>

                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                          isPaid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}>
                          {isPaid ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                          {staff.salary_status || 'Pending'}
                        </span>
                      </td>

                      <td className="p-3.5 text-slate-500">
                        {staff.last_paid_date ? new Date(staff.last_paid_date).toLocaleDateString() : 'Never Paid'}
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleViewHistory(staff)}
                            className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
                            title="View Payment History">
                            <History size={13} /> History
                          </button>

                          {!isPaid ? (
                            <button
                              onClick={() => handlePaySalary(staff.id)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold shadow-xs transition cursor-pointer">
                              Pay Salary
                            </button>
                          ) : (
                            <span className="text-slate-400 font-semibold text-[11px]">Paid / Active</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-slate-400">No staff members found matching your search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- GIVE ADVANCE MODAL --- */}
      {advanceModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
            <div className="p-4 border-b flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-xs uppercase flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <PlusCircle size={16} className="text-emerald-600" />
                Give Advance — {activeAdvanceStaff?.name}
              </h3>
              <button onClick={() => setAdvanceModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={16} /></button>
            </div>

            <form onSubmit={handleSubmitAdvance} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Advance Amount ({currency}) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  required 
                  value={advanceAmount} 
                  onChange={e => setAdvanceAmount(e.target.value)} 
                  className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none" 
                  placeholder="e.g. 500"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Date *</label>
                <input 
                  type="date" 
                  required 
                  value={advanceDate} 
                  onChange={e => setAdvanceDate(e.target.value)} 
                  className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Note / Reason (Optional)</label>
                <input 
                  type="text" 
                  value={advanceNote} 
                  onChange={e => setAdvanceNote(e.target.value)} 
                  className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none" 
                  placeholder="e.g. Emergency medical advance"
                />
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setAdvanceModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer">Save Advance</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- PAYMENT & ADVANCE HISTORY MODAL --- */}
      {historyModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-2xl rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]">
            
            <div className="p-4 border-b flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <History size={18} className="text-emerald-600" />
                Advance History Logs — {activeStaffName}
              </h3>
              <button onClick={() => setHistoryModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={18} /></button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {selectedStaffHistory.length > 0 ? (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 text-slate-400 uppercase text-[10px] border-b border-slate-200 dark:border-slate-700">
                      <th className="p-3 font-bold">Advance Date</th>
                      <th className="p-3 font-bold">Amount ({currency})</th>
                      <th className="p-3 font-bold">Note / Reason</th>
                      <th className="p-3 font-bold">Logged At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {selectedStaffHistory.map((hist, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-3 text-slate-600 dark:text-slate-300 font-semibold">
                          {hist.advance_date}
                        </td>
                        <td className="p-3 font-bold text-rose-600">
                          {currency} {formatCurrency(hist.amount)}
                        </td>
                        <td className="p-3 text-slate-700 dark:text-slate-200">
                          {hist.note || 'Advance Payment'}
                        </td>
                        <td className="p-3 text-slate-400 text-[10px]">
                          {new Date(hist.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-12 text-center text-slate-400 font-semibold text-xs">
                  No advance history records found for this staff member.
                </div>
              )}
            </div>

            <div className="p-4 border-t dark:border-slate-700 bg-slate-50 dark:bg-slate-900 flex justify-end">
              <button 
                onClick={() => setHistoryModalOpen(false)} 
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs hover:bg-slate-300 cursor-pointer">
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}