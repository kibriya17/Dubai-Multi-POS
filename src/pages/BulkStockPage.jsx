import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { PackagePlus, TrendingUp, DollarSign, CheckCircle2, AlertCircle, ShoppingCart, Edit3, Trash2, X } from 'lucide-react';

export default function BulkStockPage({ selectedBranch, selectedBranchId }) {
  const [bulkList, setBulkList] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Global Currency State synced with Settings & localStorage
  const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'AED');

  // Branch filter state for Super Admin / All Branches view
  const [filterBranchId, setFilterBranchId] = useState('');

  const currentBranchName = selectedBranch || localStorage.getItem('branch') || localStorage.getItem('selected_branch') || '';
  const currentBranchId = selectedBranchId || localStorage.getItem('branch_id') || localStorage.getItem('selected_branch_id') || '';

  const upperName = String(currentBranchName).trim().toUpperCase();
  const isAllBranchesView =
    upperName === 'ALL BRANCHES (UAE)' ||
    upperName === 'ALL' ||
    upperName === 'ALL BRANCHES' ||
    upperName === 'SUPER ADMIN' ||
    upperName === 'ADMIN' ||
    (!currentBranchId && !currentBranchName);

  const [formData, setFormData] = useState({
    item_name: '',
    quantity: '',
    total_purchasing_price: '',
    total_selling_price: '',
    supplier_name: '',
    branch_id: '',
    purchase_date: new Date().toISOString().split('T')[0]
  });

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

  const fetchBranchesAndStock = () => {
    setLoading(true);
    
    API.get('/branches')
      .then(branchRes => {
        let bList = Array.isArray(branchRes.data) ? branchRes.data : branchRes.data?.data || [];
        setBranches(bList);

        let activeBranchHeader = currentBranchId;
        if (isAllBranchesView && filterBranchId) {
          activeBranchHeader = filterBranchId;
        }

        return API.get('/bulk-stocks', { 
          headers: { 'X-Branch-Id': activeBranchHeader },
          params: { branch_id: activeBranchHeader }
        });
      })
      .then(stockRes => {
        if (stockRes.data && stockRes.data.success) {
          setBulkList(stockRes.data.data);
        }
      })
      .catch(err => {
        console.error('Error loading bulk stock:', err);
        setErrorMsg('Failed to load bulk stock records.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBranchesAndStock();
  }, [currentBranchName, currentBranchId, selectedBranch, selectedBranchId, filterBranchId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    const qty = Number(formData.quantity) || 1;
    const totalBuy = Number(formData.total_purchasing_price) || 0;
    const totalSell = Number(formData.total_selling_price) || 0;

    let targetBranchId = currentBranchId;
    if (isAllBranchesView) {
      targetBranchId = formData.branch_id || (branches.length > 0 ? branches[0].id : '');
    }

    const payload = {
      item_name: formData.item_name,
      quantity: qty,
      purchasing_price: totalBuy / qty,
      selling_price: totalSell / qty,
      supplier_name: formData.supplier_name,
      purchase_date: formData.purchase_date,
      branch_id: targetBranchId
    };

    const apiCall = editingId 
      ? API.put(`/bulk-stocks/${editingId}`, payload)
      : API.post('/bulk-stocks', payload, { headers: { 'X-Branch-Id': targetBranchId } });

    apiCall
      .then(res => {
        if (res.data && res.data.success) {
          setSuccessMsg(editingId ? 'Bulk stock updated successfully!' : 'Bulk stock recorded successfully!');
          setIsModalOpen(false);
          setEditingId(null);
          setFormData({
            item_name: '',
            quantity: '',
            total_purchasing_price: '',
            total_selling_price: '',
            supplier_name: '',
            branch_id: '',
            purchase_date: new Date().toISOString().split('T')[0]
          });
          fetchBranchesAndStock();
          setTimeout(() => setSuccessMsg(''), 4000);
        }
      })
      .catch(err => {
        setErrorMsg(err.response?.data?.message || 'Failed to save bulk stock.');
      })
      .finally(() => setLoading(false));
  };

  const handleOpenEdit = (item) => {
    setEditingId(item.id);
    const qty = Number(item.quantity) || 1;
    setFormData({
      item_name: item.item_name,
      quantity: item.quantity,
      total_purchasing_price: (Number(item.purchasing_price) * qty).toFixed(2),
      total_selling_price: (Number(item.selling_price) * qty).toFixed(2),
      supplier_name: item.supplier_name || '',
      branch_id: item.branch_id || '',
      purchase_date: item.purchase_date
    });
    setIsModalOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    let defaultBId = currentBranchId;
    if (isAllBranchesView && branches.length > 0) {
      defaultBId = filterBranchId || branches[0].id;
    }

    setFormData({
      item_name: '',
      quantity: '',
      total_purchasing_price: '',
      total_selling_price: '',
      supplier_name: '',
      branch_id: defaultBId,
      purchase_date: new Date().toISOString().split('T')[0]
    });
    setIsModalOpen(true);
  };

  const handleMarkSold = (id) => {
    if (!window.confirm('Are you sure this bulk stock is completely sold?')) return;

    API.post(`/bulk-stocks/${id}/sold`)
      .then(() => {
        setSuccessMsg('Stock marked as sold!');
        fetchBranchesAndStock();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => {
        setErrorMsg('Failed to update status.');
      });
  };

  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this bulk stock record?')) return;

    API.delete(`/bulk-stocks/${id}`)
      .then(() => {
        setSuccessMsg('Bulk stock record deleted!');
        fetchBranchesAndStock();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => {
        setErrorMsg('Failed to delete record.');
      });
  };

  const totalInvestment = bulkList.reduce((acc, item) => acc + (Number(item.purchasing_price) * Number(item.quantity)), 0);
  const totalRevenue = bulkList.reduce((acc, item) => acc + (Number(item.selling_price) * Number(item.quantity)), 0);
  const totalProfit = totalRevenue - totalInvestment;
  const activeItemsCount = bulkList.filter(item => item.status === 'In Stock').length;

  return (
    <div className="space-y-6 pb-8 font-sans">
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-2xl text-xs flex items-center gap-2 font-semibold">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs flex items-center justify-between font-semibold">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="text-rose-500 cursor-pointer">✕</button>
        </div>
      )}

      {/* Header & Branch Filter */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600">
            <PackagePlus size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Bulk Stock Purchase & Sale Manager {currentBranchName ? `(${currentBranchName})` : ''}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Manage bulk purchases, track branch filtering, and monitor profits in {currency}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {isAllBranchesView && (
            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Filter Branch:</span>
              <select 
                value={filterBranchId}
                onChange={e => setFilterBranchId(e.target.value)}
                className="px-3 py-2 border rounded-xl text-xs font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none cursor-pointer">
                <option value="">All Branches</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}

          <button 
            onClick={handleOpenAdd}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer whitespace-nowrap">
            <PackagePlus size={16} /> ADD BULK STOCK
          </button>
        </div>
      </div>

      {/* Top Query Summary Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Investment</p>
          <h3 className="text-lg font-bold text-rose-600 mt-1">{currency} {totalInvestment.toFixed(2)}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Expected Sales Revenue</p>
          <h3 className="text-lg font-bold text-emerald-600 mt-1">{currency} {totalRevenue.toFixed(2)}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Potential Profit</p>
          <h3 className="text-lg font-bold text-blue-600 mt-1">{currency} {totalProfit.toFixed(2)}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active In-Stock Lots</p>
          <h3 className="text-lg font-bold text-amber-600 mt-1">{activeItemsCount} Lots</h3>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-xl rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col">
            <div className="p-4 border-b flex justify-between items-center bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <PackagePlus size={18} className="text-emerald-600" />
                {editingId ? 'Edit Bulk Stock Record' : 'Add New Bulk Purchase'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Item / Product Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={formData.item_name}
                    onChange={e => setFormData({ ...formData, item_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none"
                    placeholder="e.g. Summer Fabric Lot"
                  />
                </div>

                {isAllBranchesView ? (
                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Assign Branch *</label>
                    <select 
                      value={formData.branch_id}
                      onChange={e => setFormData({ ...formData, branch_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none cursor-pointer">
                      <option value="">Select Branch</option>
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
                      value={currentBranchName || 'Current Branch'} 
                      className="w-full px-3 py-2 border rounded-xl font-semibold bg-slate-100 dark:bg-slate-900 dark:border-slate-700 text-emerald-600"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Total Quantity *</label>
                  <input 
                    type="number" 
                    step="any"
                    required 
                    value={formData.quantity}
                    onChange={e => setFormData({ ...formData, quantity: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none"
                    placeholder="e.g. 100"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Total Purchasing Price ({currency}) *</label>
                  <input 
                    type="number" 
                    step="any"
                    required 
                    value={formData.total_purchasing_price}
                    onChange={e => setFormData({ ...formData, total_purchasing_price: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none"
                    placeholder="e.g. 1000"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Total Selling Price ({currency}) *</label>
                  <input 
                    type="number" 
                    step="any"
                    required 
                    value={formData.total_selling_price}
                    onChange={e => setFormData({ ...formData, total_selling_price: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none"
                    placeholder="e.g. 1500"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Supplier Name</label>
                  <input 
                    type="text" 
                    value={formData.supplier_name}
                    onChange={e => setFormData({ ...formData, supplier_name: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none"
                    placeholder="Supplier Name"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Purchase Date *</label>
                  <input 
                    type="date" 
                    required 
                    value={formData.purchase_date}
                    onChange={e => setFormData({ ...formData, purchase_date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-semibold dark:bg-slate-900 dark:border-slate-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-xl font-semibold hover:bg-slate-50 cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer">
                  {loading ? 'Saving...' : editingId ? 'Update Record' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Stock Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Bulk Stock History & Status ({bulkList.length})
          </h4>
        </div>

        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900 text-slate-400 border-b border-slate-200 dark:border-slate-700 font-bold uppercase text-[10px]">
              <th className="p-3.5">Item Name & Supplier</th>
              <th className="p-3.5">Quantity</th>
              <th className="p-3.5">Total Buy Price</th>
              <th className="p-3.5">Total Sell Price</th>
              <th className="p-3.5">Per-Unit Buy</th>
              <th className="p-3.5">Per-Unit Sell</th>
              <th className="p-3.5">Total Profit</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {bulkList.length === 0 ? (
              <tr>
                <td colSpan="9" className="p-8 text-center text-slate-400 font-bold">No bulk stock records found.</td>
              </tr>
            ) : (
              bulkList.map(item => {
                const totalBuy = Number(item.purchasing_price) * Number(item.quantity);
                const totalSell = Number(item.selling_price) * Number(item.quantity);
                const profit = totalSell - totalBuy;
                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5 font-bold text-slate-800 dark:text-slate-100">
                      <div>{item.item_name}</div>
                      <div className="text-[10px] text-slate-400 font-normal">Supplier: {item.supplier_name || 'N/A'} ({item.purchase_date})</div>
                    </td>
                    <td className="p-3.5 font-semibold">{item.quantity}</td>
                    <td className="p-3.5 font-bold text-rose-600">{currency} {totalBuy.toFixed(2)}</td>
                    <td className="p-3.5 font-bold text-emerald-600">{currency} {totalSell.toFixed(2)}</td>
                    <td className="p-3.5 font-semibold text-rose-500">{currency} {Number(item.purchasing_price).toFixed(2)}</td>
                    <td className="p-3.5 font-semibold text-emerald-500">{currency} {Number(item.selling_price).toFixed(2)}</td>
                    <td className="p-3.5 font-bold text-blue-600">{currency} {profit.toFixed(2)}</td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.status === 'In Stock' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {item.status === 'In Stock' && (
                          <button 
                            onClick={() => handleMarkSold(item.id)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 rounded-lg font-bold shadow-xs cursor-pointer text-[10px]">
                            Mark Sold
                          </button>
                        )}
                        <button 
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 border rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700 cursor-pointer"
                          title="Edit">
                          <Edit3 size={14} />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 border rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 cursor-pointer"
                          title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}