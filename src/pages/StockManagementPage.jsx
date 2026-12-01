import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Archive, Search, Plus, Minus, AlertTriangle, Layers, CheckCircle2, X, Package, RefreshCw, AlertCircle 
} from 'lucide-react';

export default function StockManagementPage() {
  const [stockItems, setStockItems] = useState([]);
  const [branches, setBranches] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  
  // Adjustment Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [adjustmentType, setAdjustmentType] = useState('add'); // add or remove
  const [adjQuantity, setAdjQuantity] = useState('');
  const [adjReason, setAdjReason] = useState('Restock from Supplier');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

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

  // Helper for safe array extraction
  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.products)) return res.data.products;
    if (Array.isArray(res.data?.branches)) return res.data.branches;
    return [];
  };

  // Fetch real database stock and branches
  const fetchStockAndBranches = () => {
    setLoading(true);
    setErrorMsg('');

    // 1. Fetch Products
    API.get('/products')
      .then(res => {
        setStockItems(extractArray(res));
      })
      .catch(err => {
        console.error('Error fetching stock:', err);
        setErrorMsg('Failed to load products from database.');
        setStockItems([]);
      });

    // 2. Fetch Branches
    API.get('/branches')
      .then(res => {
        setBranches(extractArray(res));
      })
      .catch(err => {
        console.error('Error fetching branches:', err);
        setBranches([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStockAndBranches();
  }, []);

  const handleOpenModal = (product, type) => {
    setCurrentProduct(product);
    setAdjustmentType(type);
    setAdjQuantity('');
    setIsModalOpen(true);
  };

  // Stock Adjustment API Call (PUT / PATCH)
  const handleStockAdjustment = (e) => {
    e.preventDefault();
    if (!adjQuantity || parseInt(adjQuantity, 10) <= 0) return;

    const qty = parseInt(adjQuantity, 10);
    const currentStock = parseInt(currentProduct.stock || 0, 10);
    const newStock = adjustmentType === 'add' 
      ? currentStock + qty 
      : Math.max(0, currentStock - qty);

    setModalLoading(true);

    const payload = { 
      ...currentProduct, 
      stock: newStock,
      quantity: newStock,
      adjustment_type: adjustmentType,
      adjustment_qty: qty,
      reason: adjReason
    };

    API.put(`/products/${currentProduct.id}`, payload)
      .then(() => {
        setModalLoading(false);
        setIsModalOpen(false);
        setSuccessMsg(`Stock successfully ${adjustmentType === 'add' ? 'increased (+)' : 'reduced (-)'} for ${currentProduct.name}!`);
        fetchStockAndBranches();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => {
        // Fallback to PATCH if PUT is restricted by backend route
        API.patch(`/products/${currentProduct.id}`, { stock: newStock })
          .then(() => {
            setModalLoading(false);
            setIsModalOpen(false);
            setSuccessMsg(`Stock successfully updated in database!`);
            fetchStockAndBranches();
            setTimeout(() => setSuccessMsg(''), 4000);
          })
          .catch(err => {
            setModalLoading(false);
            alert(err.response?.data?.message || 'Failed to update stock adjustment in database.');
          });
      });
  };

  // Extract dynamic categories from actual product list
  const availableCategories = ['All', ...new Set(stockItems.map(item => item.category).filter(Boolean))];

  // Filtering Logic (Branch + Category + Search Query)
  const filteredStock = stockItems.filter(item => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = (item.name || '').toLowerCase().includes(query) || 
                          (item.sku && item.sku.toLowerCase().includes(query)) ||
                          (item.barcode && item.barcode.toLowerCase().includes(query));
    
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    
    const matchesBranch = selectedBranch === 'All' || 
                          String(item.branch_id || item.branch || '') === String(selectedBranch) ||
                          item.branch_name === selectedBranch;

    return matchesSearch && matchesCategory && matchesBranch;
  });

  // Dynamic KPI Calculations based on real database records
  const totalSkus = filteredStock.length;
  const totalUnits = filteredStock.reduce((acc, item) => acc + parseInt(item.stock || 0, 10), 0);
  const totalValuation = filteredStock.reduce((acc, item) => acc + (parseFloat(item.price || 0) * parseInt(item.stock || 0, 10)), 0);
  const lowStockAlerts = filteredStock.filter(item => parseInt(item.stock || 0, 10) <= 5).length;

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

      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600">
            <Archive size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Stock & Inventory Management
            </h2>
            <p className="text-[11px] text-slate-400">
              Multi-branch warehouse stock levels, adjustments, and audit tracking
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={fetchStockAndBranches}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Stock Data">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Real Dynamic Branches Dropdown */}
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-700 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600">
            <Layers size={15} className="text-emerald-600" />
            <select 
              value={selectedBranch} 
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="text-xs font-bold bg-transparent focus:outline-none cursor-pointer text-emerald-700 dark:text-emerald-400">
              <option value="All">All Database Branches</option>
              {branches.map(b => (
                <option key={b.id || b.name} value={b.id || b.name}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total SKUs</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{totalSkus}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Units in Stock</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">{totalUnits} units</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Valuation</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">{currency} {totalValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Low Stock Alerts</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">{lowStockAlerts} items</h3>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex gap-3 items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-3 text-slate-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product name, SKU, or barcode..." 
            className="w-full pl-10 pr-3 py-2 border rounded-xl text-xs bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:outline-none" 
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {availableCategories.map(cat => (
            <button 
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                selectedCategory === cat 
                  ? 'bg-emerald-600 text-white shadow-xs' 
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Items Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Product Details</th>
              <th className="p-3.5">Branch</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Current Stock</th>
              <th className="p-3.5">Unit Price ({currency})</th>
              <th className="p-3.5 text-right">Stock Adjustments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredStock.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-16 text-slate-400">
                  <Package size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No stock items found in database</p>
                </td>
              </tr>
            ) : (
              filteredStock.map(item => {
                const stockVal = parseInt(item.stock || 0, 10);
                const isLow = stockVal <= 5;
                const branchObj = branches.find(b => String(b.id) === String(item.branch_id || item.branch));
                const branchDisplay = branchObj ? branchObj.name : (item.branch_name || item.branch || selectedBranch);

                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{item.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">SKU: {item.sku || 'N/A'}</p>
                    </td>
                    <td className="p-3.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      {branchDisplay}
                    </td>
                    <td className="p-3.5">
                      <span className="bg-purple-50 text-purple-700 dark:bg-slate-700 dark:text-purple-300 px-2.5 py-1 rounded-md text-[10px] font-bold">
                        {item.category || 'General'}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold">
                      <span className={!isLow ? 'text-emerald-600' : 'text-rose-600 flex items-center gap-1'}>
                        {isLow && <AlertTriangle size={13} />} {stockVal} units
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-indigo-600">
                      {currency} {parseFloat(item.price || 0).toFixed(2)}
                    </td>
                    <td className="p-3.5 text-right space-x-2">
                      <button 
                        onClick={() => handleOpenModal(item, 'add')}
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:bg-slate-700 dark:text-emerald-400 rounded-lg text-[11px] font-bold transition cursor-pointer">
                        + Stock In
                      </button>
                      <button 
                        onClick={() => handleOpenModal(item, 'remove')}
                        className="px-3 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white dark:bg-slate-700 dark:text-rose-400 rounded-lg text-[11px] font-bold transition cursor-pointer">
                        - Stock Out
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Stock Adjustment Modal */}
      {isModalOpen && currentProduct && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-emerald-600">Inventory Adjustment</p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                  {adjustmentType === 'add' ? 'Stock In (Restock)' : 'Stock Out (Reduction)'}
                </h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            
            <form onSubmit={handleStockAdjustment} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1">
                <p className="font-bold text-slate-800 dark:text-slate-100">{currentProduct.name}</p>
                <p className="text-[10px] text-slate-400">
                  Current Database Stock: <span className="font-bold text-emerald-600">{currentProduct.stock || 0} units</span>
                </p>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">
                  Quantity to {adjustmentType === 'add' ? 'Add' : 'Remove'} *
                </label>
                <input 
                  type="number" 
                  min="1" 
                  required 
                  value={adjQuantity} 
                  onChange={e => setAdjQuantity(e.target.value)} 
                  placeholder="Enter adjustment quantity..." 
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-bold focus:outline-none focus:border-emerald-500 text-slate-800 dark:text-slate-100" 
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Reason / Note</label>
                <select 
                  value={adjReason} 
                  onChange={e => setAdjReason(e.target.value)} 
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-semibold focus:outline-none text-slate-800 dark:text-slate-100">
                  <option value="Restock from Supplier">Restock from Supplier</option>
                  <option value="Branch Transfer">Branch Transfer</option>
                  <option value="Stock Audit Correction">Stock Audit Correction</option>
                  <option value="Damaged / Defective Item">Damaged / Defective Item</option>
                </select>
              </div>

              <div className="pt-4 border-t dark:border-slate-700 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold cursor-pointer">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={modalLoading}
                  className={`px-5 py-2 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50 ${
                    adjustmentType === 'add' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}>
                  {modalLoading ? 'Updating DB...' : `Confirm ${adjustmentType === 'add' ? 'Stock In' : 'Stock Out'}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}