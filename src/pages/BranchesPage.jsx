import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Building2, Plus, Search, Edit, Trash2, X, CheckCircle2, MapPin, Phone 
} from 'lucide-react';

export default function BranchesPage() {
  const [branches, setBranches] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modals State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    status: 'active'
  });

  // Safe Helper: API response se array safely extract karega
  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.branches)) return res.data.branches;
    if (Array.isArray(res.branches)) return res.branches;
    return [];
  };

  // Fetch Branches safely
  const fetchBranches = () => {
    setLoading(true);
    setError('');

    API.get('/branches')
      .catch(() => API.get('/stores'))
      .then(res => {
        setLoading(false);
        const bList = extractArray(res);
        setBranches(bList);
      })
      .catch(err => {
        console.error('Error fetching branches from database:', err);
        setLoading(false);
        setError('Failed to load branches from server database.');
        setBranches([]);
      });
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  // Form Input Handler
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Open Add/Edit Modal
  const handleOpenModal = (branch = null) => {
    if (branch) {
      setEditingBranch(branch);
      setFormData({
        name: branch.name || '',
        code: branch.code || '',
        address: branch.address || branch.location || '',
        phone: branch.phone || '',
        status: branch.status || 'active'
      });
    } else {
      setEditingBranch(null);
      setFormData({
        name: '',
        code: '',
        address: '',
        phone: '',
        status: 'active'
      });
    }
    setIsModalOpen(true);
  };

  // Save / Update Branch in Backend
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Branch name is required!');
      return;
    }

    setLoading(true);
    setError('');

    const request = editingBranch
      ? API.put(`/branches/${editingBranch.id}`, formData)
      : API.post('/branches', formData);

    request
      .then(() => {
        setLoading(false);
        setSuccessMsg(editingBranch ? 'Branch updated successfully!' : 'Branch created successfully!');
        setIsModalOpen(false);
        fetchBranches();
        window.dispatchEvent(new Event('branchUpdated'));
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        const errMsg = err.response?.data?.message || 'Failed to save branch to database';
        alert(errMsg);
        setError(errMsg);
      });
  };

  // Delete Branch
  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this branch?')) return;

    setLoading(true);
    API.delete(`/branches/${id}`)
      .then(() => {
        setLoading(false);
        setSuccessMsg('Branch deleted successfully!');
        fetchBranches();
        window.dispatchEvent(new Event('branchUpdated'));
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to delete branch');
      });
  };

  // Crash-proof array filter
  const safeBranches = Array.isArray(branches) ? branches : [];
  const filteredBranches = safeBranches.filter(b => {
    const name = b.name ? String(b.name).toLowerCase() : '';
    const code = b.code ? String(b.code).toLowerCase() : '';
    const address = (b.address || b.location) ? String(b.address || b.location).toLowerCase() : '';
    const q = searchQuery.toLowerCase();
    return name.includes(q) || code.includes(q) || address.includes(q);
  });

  return (
    <div className="space-y-4 pb-8 font-sans">
      
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-amber-50 dark:bg-slate-700/50 p-2.5 rounded-xl text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-slate-600/50">
            <Building2 size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Branches & Stores Management
            </h2>
            <p className="text-[11px] text-slate-400">Manage store locations and branch isolation</p>
          </div>
        </div>
        <button 
          onClick={() => handleOpenModal(null)}
          className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs">
          <Plus size={16} /> Add New Branch
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-3 rounded-xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 p-3 rounded-xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          {error}
        </div>
      )}

      {/* Search Bar */}
      <div className="flex justify-between items-center bg-white dark:bg-slate-800/90 backdrop-blur-md p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search branch name, code, or address..." 
            className="w-full pl-10 pr-3.5 py-1.5 border rounded-xl text-xs font-bold bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
          />
        </div>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
          Total Branches: {filteredBranches.length}
        </span>
      </div>

      {/* Branches List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && safeBranches.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-400 font-bold text-xs">
            Loading branches from database...
          </div>
        ) : filteredBranches.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-400 border border-dashed rounded-2xl bg-white dark:bg-slate-800/90 dark:border-slate-700/80">
            <Building2 size={36} className="mx-auto mb-2 opacity-40 text-amber-600" />
            <p className="text-xs font-bold">No branches found in database</p>
          </div>
        ) : (
          filteredBranches.map(branch => (
            <div 
              key={branch.id || Math.random()} 
              className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between space-y-3">
              
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-0.5 rounded-md border border-amber-200 dark:border-amber-800/50">
                    {branch.code || `BR-${branch.id}`}
                  </span>
                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${branch.status === 'inactive' ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'}`}>
                    {branch.status || 'active'}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{branch.name}</h3>

                <div className="space-y-1.5 mt-3 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-slate-400 shrink-0" />
                    <span className="line-clamp-1">{branch.address || branch.location || 'No address provided'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400 shrink-0" />
                    <span>{branch.phone || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700/80 flex justify-end gap-2">
                <button 
                  onClick={() => handleOpenModal(branch)} 
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700/50 rounded-lg transition cursor-pointer">
                  <Edit size={16} />
                </button>
                <button 
                  onClick={() => handleDelete(branch.id)} 
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-700/50 rounded-lg transition cursor-pointer">
                  <Trash2 size={16} />
                </button>
              </div>

            </div>
          ))
        )}
      </div>

      {/* Modal: Add/Edit Branch */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 uppercase">
                {editingBranch ? 'Edit Branch Details' : 'Add New Branch'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Branch Name *</label>
                <input 
                  type="text" 
                  name="name"
                  required 
                  value={formData.name} 
                  onChange={handleInputChange} 
                  placeholder="e.g. Dubai Main Branch" 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Branch Code</label>
                <input 
                  type="text" 
                  name="code"
                  value={formData.code} 
                  onChange={handleInputChange} 
                  placeholder="e.g. BR-001" 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Address / Location</label>
                <input 
                  type="text" 
                  name="address"
                  value={formData.address} 
                  onChange={handleInputChange} 
                  placeholder="e.g. Deira, Dubai, UAE" 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Phone Number</label>
                <input 
                  type="text" 
                  name="phone"
                  value={formData.phone} 
                  onChange={handleInputChange} 
                  placeholder="+971 4 123 4567" 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Status</label>
                <select 
                  name="status"
                  value={formData.status} 
                  onChange={handleInputChange} 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none cursor-pointer">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t dark:border-slate-700">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50">
                  {loading ? 'Saving...' : 'Save Branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}