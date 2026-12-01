import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Users, UserPlus, Shield, CheckSquare, Square, 
  Trash2, Edit3, Key, Building2, AlertCircle, CheckCircle2, Lock, X, Mail 
} from 'lucide-react';

const ALL_MODULES = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'overview', label: 'Overview & Store Day' },
  { id: 'branches', label: 'Branches' },
  { id: 'pos', label: 'Sales / POS Terminal' },
  { id: 'online', label: 'Online Sale' },
  { id: 'online_orders', label: 'Online Orders' },
  { id: 'delivery', label: 'Delivery Management' },
  { id: 'products', label: 'Products' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'stock', label: 'Stock Management' },
  { id: 'transfer', label: 'Stock Transfer' },
  { id: 'purchases', label: 'Purchases' },
  { id: 'maintenance', label: 'Maintenance Stock' },
  { id: 'customers', label: 'Customers (Khata)' },
  { id: 'suppliers', label: 'Suppliers (Khata)' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'cheques', label: 'Cheques' },
  { id: 'ledger', label: 'General Ledger' },
  { id: 'reports', label: 'Reports & Analytics' },
  { id: 'settings', label: 'System Settings' },
  { id: 'staff', label: 'Staff Management' },
  { id: 'staff_salary', label: 'Staff Salary' },
  { id: 'backup', label: 'Database Backup' },
];

export default function StaffPage({ selectedBranch, selectedBranchId }) {
  const [staffList, setStaffList] = useState([]);
  const [branches, setBranches] = useState([]);
  
  const currentUser = JSON.parse(localStorage.getItem('pos_user') || '{}');
  const isMainAdmin = currentUser?.email === 'admin@pos.com';

  const currentBranchName = selectedBranch || localStorage.getItem('branch') || localStorage.getItem('selected_branch') || '';
  const currentBranchId = selectedBranchId || localStorage.getItem('branch_id') || localStorage.getItem('selected_branch_id') || '';

  const upperName = String(currentBranchName).trim().toUpperCase();
  const hasValidBranchId = currentBranchId !== null && currentBranchId !== undefined && String(currentBranchId).trim() !== '' && String(currentBranchId) !== '0';
  
  const isExplicitAll = 
    upperName === 'ALL BRANCHES (UAE)' ||
    upperName === 'ALL' ||
    upperName === 'ALL BRANCHES' ||
    upperName === 'SUPER ADMIN' ||
    upperName === 'ADMIN';

  const isAllBranchesView = !hasValidBranchId && (isExplicitAll || !currentBranchName || upperName === '');

  const roles = [
    { id: 2, name: 'Manager' },
    { id: 3, name: 'Cashier' },
    { id: 4, name: 'Staff' },
    ...(isMainAdmin ? [{ id: 1, name: 'Super Admin' }] : [])
  ];

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    send_email_link: false, // New option for email link
    branch_id: '',
    role_id: 3, 
    permissions: [] 
  });

  const fetchStaffAndBranches = () => {
    setLoading(true);
    Promise.all([
      API.get('/staff'),
      API.get('/branches')
    ])
      .then(([staffRes, branchRes]) => {
        if (staffRes.data && staffRes.data.success) {
          setStaffList(staffRes.data.data);
        }
        let bList = Array.isArray(branchRes.data) ? branchRes.data : branchRes.data?.data || [];
        setBranches(bList);
      })
      .catch(err => {
        console.error('Error loading staff:', err);
        setErrorMsg('Failed to load staff list or branches.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStaffAndBranches();
  }, [currentBranchName, currentBranchId, selectedBranch, selectedBranchId]);

  const handleToggleModule = (moduleId) => {
    setFormData(prev => {
      const current = prev.permissions || [];
      if (current.includes(moduleId)) {
        return { ...prev, permissions: current.filter(id => id !== moduleId) };
      } else {
        return { ...prev, permissions: [...current, moduleId] };
      }
    });
  };

  const handleSelectAllModules = () => {
    setFormData(prev => ({
      ...prev,
      permissions: ALL_MODULES.map(m => m.id)
    }));
  };

  const handleDeselectAllModules = () => {
    setFormData(prev => ({ ...prev, permissions: [] }));
  };

  const handleOpenAddModal = () => {
    setEditingStaffId(null);
    let targetId = currentBranchId;
    if (isAllBranchesView) {
      targetId = branches.length > 0 ? branches[0].id : '';
    } else {
      if (!targetId && branches.length > 0) {
        const found = branches.find(b => b.name?.trim().toUpperCase() === upperName);
        targetId = found ? found.id : branches[0].id;
      }
    }

    setFormData({
      name: '',
      email: '',
      password: '',
      send_email_link: false,
      branch_id: targetId || '',
      role_id: 3,
      permissions: []
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (staff) => {
    setEditingStaffId(staff.id);
    let parsedPerms = staff.permissions;
    if (typeof parsedPerms === 'string') {
      try { parsedPerms = JSON.parse(parsedPerms); } catch (e) { parsedPerms = []; }
    }

    let targetId = staff.branch_id || currentBranchId;
    if (!isAllBranchesView && branches.length > 0) {
      const found = branches.find(b => String(b.id) === String(currentBranchId) || b.name === currentBranchName);
      if (found) targetId = found.id;
    }

    setFormData({
      name: staff.name,
      email: staff.email,
      password: '', 
      send_email_link: false,
      branch_id: targetId || '',
      role_id: staff.role_id || 3,
      permissions: Array.isArray(parsedPerms) ? parsedPerms : []
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    let finalBranchId = formData.branch_id;
    if (Number(formData.role_id) === 1) {
      finalBranchId = null;
    } else if (!isAllBranchesView) {
      finalBranchId = currentBranchId;
      if (!finalBranchId && branches.length > 0) {
        const found = branches.find(b => b.name?.trim().toUpperCase() === upperName);
        if (found) finalBranchId = found.id;
        else finalBranchId = branches[0].id;
      }
    }

    const submissionData = {
      ...formData,
      branch_id: finalBranchId
    };

    const apiCall = editingStaffId 
      ? API.put(`/staff/${editingStaffId}`, submissionData)
      : API.post('/staff', submissionData);

    apiCall
      .then(res => {
        setSuccessMsg(res.data?.message || (editingStaffId ? 'Staff updated successfully!' : 'New staff account created!'));
        setIsModalOpen(false);
        fetchStaffAndBranches();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setErrorMsg(err.response?.data?.message || 'Failed to save staff record.');
      })
      .finally(() => setLoading(false));
  };

  const handleDeleteStaff = (id, email) => {
    if (email === 'admin@pos.com') {
      alert('Cannot delete Primary Super Admin!');
      return;
    }
    if (!window.confirm('Are you sure you want to revoke and delete this staff user?')) return;

    API.delete(`/staff/${id}`)
      .then(res => {
        setSuccessMsg('Staff member removed.');
        fetchStaffAndBranches();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setErrorMsg(err.response?.data?.message || 'Failed to delete staff member.');
      });
  };

  const getRoleBadge = (st) => {
    if (st.email === 'admin@pos.com' || Number(st.role_id) === 1) return 'Super Admin';
    if (Number(st.role_id) === 2) return 'Manager';
    if (Number(st.role_id) === 4) return 'Staff';
    return 'Cashier';
  };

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
          <button onClick={() => setErrorMsg('')} className="text-rose-500 hover:text-rose-700 cursor-pointer">✕</button>
        </div>
      )}

      {/* Top Banner Card */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600">
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Staff & Module Access Control {currentBranchName ? `(${currentBranchName})` : ''}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Assign staff to specific branches and restrict page-level module access
            </p>
          </div>
        </div>

        <button 
          onClick={handleOpenAddModal}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer">
          <UserPlus size={16} /> ADD NEW STAFF / MANAGER
        </button>
      </div>

      {/* Staff Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Active System Users ({staffList.length})
          </h4>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 text-slate-400 border-b border-slate-200 dark:border-slate-700 font-bold uppercase text-[10px]">
              <th className="p-3.5">Staff Name & Email</th>
              <th className="p-3.5">Assigned Branch</th>
              <th className="p-3.5">System Role</th>
              <th className="p-3.5">Allowed Modules Access</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {staffList.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-slate-400 font-bold">No staff members found.</td>
              </tr>
            ) : (
              staffList.map(st => {
                let stPerms = st.permissions;
                if (typeof stPerms === 'string') {
                  try { stPerms = JSON.parse(stPerms); } catch (e) { stPerms = []; }
                }
                const canDelete = st.email !== 'admin@pos.com';

                return (
                  <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5 font-bold text-slate-800 dark:text-slate-100">
                      <div>{st.name}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{st.email}</div>
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-600">
                      {st.branch?.name || (Number(st.role_id) === 1 ? 'All Branches (Super Admin)' : 'All Branches')}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-[10px] font-bold text-slate-700 dark:text-slate-200">
                        {getRoleBadge(st)}
                      </span>
                    </td>
                    <td className="p-3.5 max-w-md">
                      <div className="flex flex-wrap gap-1">
                        {st.email === 'admin@pos.com' || Number(st.role_id) === 1 ? (
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded font-bold">FULL UNRESTRICTED ACCESS</span>
                        ) : Array.isArray(stPerms) && stPerms.length > 0 ? (
                          stPerms.map(p => (
                            <span key={p} className="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded text-[9px] font-semibold border border-slate-200 dark:border-slate-700">
                              {p}
                            </span>
                          ))
                        ) : (
                          <span className="text-rose-500 font-bold text-[10px]">No permissions assigned</span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => handleOpenEditModal(st)}
                          className="p-2 border rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 cursor-pointer"
                          title="Edit Staff">
                          <Edit3 size={14} />
                        </button>
                        {canDelete && (
                          <button 
                            onClick={() => handleDeleteStaff(st.id, st.email)}
                            className="p-2 border rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 cursor-pointer"
                            title="Delete Staff">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* --- ADD / EDIT STAFF MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-2xl rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[90vh]">
            
            <div className="p-4 border-b flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <Shield size={18} className="text-emerald-600" />
                {editingStaffId ? 'Edit Staff Credentials & Permissions' : 'Create New Staff Account'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Full Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={formData.name} 
                    onChange={e => setFormData({ ...formData, name: e.target.value })} 
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none" 
                    placeholder="e.g. Rahul Cashier"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Email Address (Login ID) *</label>
                  <input 
                    type="email" 
                    required 
                    value={formData.email} 
                    onChange={e => setFormData({ ...formData, email: e.target.value })} 
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none" 
                    placeholder="staff@pos.com"
                  />
                </div>
              </div>

              {/* Password & Email Setup Option */}
              <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 dark:text-slate-200">Password Configuration</label>
                  {!editingStaffId && (
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-emerald-600">
                      <input 
                        type="checkbox" 
                        checked={formData.send_email_link} 
                        onChange={e => setFormData({ ...formData, send_email_link: e.target.checked, password: '' })}
                        className="rounded accent-emerald-600 w-4 h-4 cursor-pointer"
                      />
                      <Mail size={14} /> Send Password Setup Link via Email (24h Expiry)
                    </label>
                  )}
                </div>

                {!formData.send_email_link ? (
                  <div>
                    <input 
                      type="password" 
                      required={!editingStaffId && !formData.send_email_link} 
                      value={formData.password} 
                      onChange={e => setFormData({ ...formData, password: e.target.value })} 
                      className="w-full px-3 py-2 border rounded-xl font-semibold bg-white dark:bg-slate-800 dark:border-slate-700 focus:outline-none" 
                      placeholder={editingStaffId ? 'Leave blank to keep same password' : 'Enter manual password'}
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                    * A secure password setup link will be emailed to the staff member. It will automatically expire in 24 hours.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                {isAllBranchesView && Number(formData.role_id) !== 1 ? (
                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Assigned Branch *</label>
                    <select 
                      value={formData.branch_id} 
                      onChange={e => setFormData({ ...formData, branch_id: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none cursor-pointer">
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Assigned Branch</label>
                    <input 
                      type="text" 
                      disabled 
                      value={Number(formData.role_id) === 1 ? 'All Branches (Super Admin)' : (currentBranchName || 'Current Branch')} 
                      className="w-full px-3 py-2 border rounded-xl font-semibold bg-slate-100 dark:bg-slate-900 dark:border-slate-700 text-emerald-600"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Role *</label>
                  <select 
                    value={formData.role_id} 
                    onChange={e => {
                      const newRole = e.target.value;
                      setFormData(prev => ({
                        ...prev,
                        role_id: newRole,
                        branch_id: Number(newRole) === 1 ? '' : (isAllBranchesView ? (branches[0]?.id || '') : (currentBranchId || prev.branch_id))
                      }));
                    }}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none cursor-pointer">
                    {roles.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Module Checkboxes Selection */}
              <div className="pt-2">
                <div className="flex justify-between items-center mb-2">
                  <label className="block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 text-[11px]">
                    Allowed Page/Module Permissions
                  </label>
                  <div className="space-x-2 text-[10px]">
                    <button type="button" onClick={handleSelectAllModules} className="text-emerald-600 font-bold hover:underline cursor-pointer">Select All</button>
                    <span className="text-slate-300">|</span>
                    <button type="button" onClick={handleDeselectAllModules} className="text-rose-600 font-bold hover:underline cursor-pointer">Deselect All</button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                  {ALL_MODULES.map(m => {
                    const isChecked = formData.permissions?.includes(m.id);
                    return (
                      <button 
                        type="button"
                        key={m.id}
                        onClick={() => handleToggleModule(m.id)}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-left cursor-pointer transition ${
                          isChecked 
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-slate-800 dark:border-emerald-600 dark:text-emerald-300 font-bold' 
                            : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 font-medium'
                        }`}>
                        {isChecked ? <CheckSquare size={16} className="text-emerald-600" /> : <Square size={16} className="text-slate-400" />}
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer">
                  {loading ? 'Saving...' : editingStaffId ? 'Update Staff Permissions' : 'Create Staff Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}