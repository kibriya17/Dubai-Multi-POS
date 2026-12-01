import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  AlertTriangle, Wrench, Package, Plus, X, CheckCircle2, Search, RefreshCw, ShieldAlert, Check, AlertCircle 
} from 'lucide-react';

export default function MaintenanceStockPage() {
  const [maintenanceItems, setMaintenanceItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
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

  // Maintenance Form State
  const [form, setForm] = useState({
    productId: '',
    quantity: 1,
    defectType: 'Hardware Fault',
    repairStatus: 'Under Repair',
    branchId: '',
    estimatedCost: '',
    technicianNotes: ''
  });

  // Safe Helper to extract array from API response
  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.branches)) return res.data.branches;
    if (Array.isArray(res.data?.products)) return res.data.products;
    return [];
  };

  // 1. Fetch Maintenance Logs, Products, & Branches from Database
  const fetchAllData = () => {
    setTableLoading(true);
    setErrorMsg('');

    // Fetch Maintenance Logs
    API.get('/maintenance-stock')
      .then(res => {
        setMaintenanceItems(extractArray(res));
      })
      .catch(err => {
        console.error('Error fetching maintenance records:', err);
        setMaintenanceItems([]);
      })
      .finally(() => setTableLoading(false));

    // Fetch Products
    API.get('/products')
      .then(res => {
        setProducts(extractArray(res));
      })
      .catch(err => console.error('Error fetching products:', err));

    // Fetch Branches
    API.get('/branches')
      .then(res => {
        const branchList = extractArray(res);
        setBranches(branchList);
        if (branchList.length > 0) {
          setForm(prev => ({
            ...prev,
            branchId: prev.branchId || String(branchList[0].id || branchList[0].name)
          }));
        }
      })
      .catch(err => console.error('Error fetching branches:', err));
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Selected Product details for loss calculation
  const selectedProdObj = products.find(p => String(p.id) === String(form.productId));

  // 2. Submit Defective Item Log to Database
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.productId || !form.quantity) {
      setErrorMsg('Please select a product and enter quantity.');
      return;
    }

    const qty = parseInt(form.quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setErrorMsg('Quantity must be a valid number greater than 0.');
      return;
    }

    const unitPrice = parseFloat(selectedProdObj?.price || 0);
    const calculatedLoss = unitPrice * qty;
    const selectedBranchObj = branches.find(b => String(b.id) === String(form.branchId) || b.name === form.branchId);

    setLoading(true);
    setErrorMsg('');

    const payload = {
      product_id: form.productId,
      productId: form.productId,
      product_name: selectedProdObj?.name || 'Damaged Product',
      sku: selectedProdObj?.sku || 'SKU-NONE',
      quantity: qty,
      qty: qty,
      defect_type: form.defectType,
      defect: form.defectType,
      repair_status: form.repairStatus,
      status: form.repairStatus,
      branch_id: selectedBranchObj?.id || form.branchId,
      branch: selectedBranchObj?.name || form.branchId,
      estimated_cost: parseFloat(form.estimatedCost || 0),
      loss_value: calculatedLoss,
      technician_notes: form.technicianNotes,
      notes: form.technicianNotes
    };

    API.post('/maintenance-stock', payload)
      .then(() => {
        setLoading(false);
        setIsModalOpen(false);
        setSuccessMsg('Defective item successfully logged in database!');
        
        fetchAllData();

        setForm({
          productId: '',
          quantity: 1,
          defectType: 'Hardware Fault',
          repairStatus: 'Under Repair',
          branchId: branches[0]?.id || branches[0]?.name || '',
          estimatedCost: '',
          technicianNotes: ''
        });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to save maintenance log to database.');
      });
  };

  // 3. Update Status (Repaired / Restocked / Returned)
  const handleUpdateStatus = (id, newStatus) => {
    setLoading(true);
    API.put(`/maintenance-stock/${id}`, { status: newStatus, repair_status: newStatus })
      .then(() => {
        setLoading(false);
        setSuccessMsg(`Status updated to ${newStatus}!`);
        fetchAllData();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => {
        API.patch(`/maintenance-stock/${id}`, { status: newStatus, repair_status: newStatus })
          .then(() => {
            setLoading(false);
            setSuccessMsg(`Status updated to ${newStatus}!`);
            fetchAllData();
            setTimeout(() => setSuccessMsg(''), 4000);
          })
          .catch(err => {
            setLoading(false);
            alert(err.response?.data?.message || 'Failed to update repair status.');
          });
      });
  };

  // KPI Calculations
  const totalFaultyUnits = maintenanceItems.reduce((acc, item) => acc + parseInt(item.qty || item.quantity || 0, 10), 0);
  const totalLossValue = maintenanceItems.reduce((acc, item) => acc + parseFloat(item.loss_value || item.lossValue || 0), 0);
  const underRepairCount = maintenanceItems.filter(i => (i.status || i.repair_status || '').toLowerCase() === 'under repair').length;

  // Filtered Items
  const filteredItems = maintenanceItems.filter(item => {
    const pName = (item.product_name || item.productName || item.product?.name || '').toLowerCase();
    const defect = (item.defect || item.defect_type || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    return pName.includes(q) || defect.includes(q);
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

      {/* Header Card */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-amber-50 dark:bg-slate-700 p-2.5 rounded-xl text-amber-600 border border-amber-100 dark:border-slate-600">
            <Wrench size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Maintenance & Damaged Stock
            </h2>
            <p className="text-[11px] text-slate-400">
              Track faulty items, repair workflows, warranty claims, and loss valuation connected to database
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={fetchAllData}
            className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Refresh Database Records">
            <RefreshCw size={15} className={tableLoading ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={() => { setIsModalOpen(true); setErrorMsg(''); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Log Defective Item
          </button>
        </div>
      </div>

      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Faulty Units</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">{totalFaultyUnits} Units</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Under Repair</p>
          <h3 className="text-xl font-bold mt-1 text-amber-600">{underRepairCount} Items</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Estimated Loss ({currency})</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">{currency} {totalLossValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
        </div>
      </div>

      {/* Maintenance Logs Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Maintenance & Damage Logs
          </h3>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search product or defect..." 
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
            />
          </div>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Product Item</th>
              <th className="p-3.5">Branch</th>
              <th className="p-3.5">Defect Type</th>
              <th className="p-3.5">Qty</th>
              <th className="p-3.5">Loss Value ({currency})</th>
              <th className="p-3.5">Repair Status</th>
              <th className="p-3.5 text-center">Action</th>
              <th className="p-3.5 text-right">Date Logged</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center py-16 text-slate-400">
                  <ShieldAlert size={36} className="mx-auto mb-2 opacity-40 text-amber-600" />
                  <p className="font-bold">No maintenance or damaged stock records found in database</p>
                  <p className="text-[10px] mt-1">Click "Log Defective Item" to record faulty stock.</p>
                </td>
              </tr>
            ) : (
              filteredItems.map(item => {
                const statusStr = item.status || item.repair_status || 'Under Repair';
                const isRepaired = statusStr.toLowerCase() === 'repaired' || statusStr.toLowerCase() === 'repaired & restocked';
                const lossVal = parseFloat(item.loss_value || item.lossValue || 0);

                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5">
                      <p className="font-bold text-slate-800 dark:text-slate-100">
                        {item.product_name || item.productName || item.product?.name || 'Damaged Product'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        SKU: {item.sku || item.product?.sku || 'N/A'}
                      </p>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300 font-semibold">
                      {item.branch || item.branch_name || 'Main Branch'}
                    </td>
                    <td className="p-3.5 font-semibold text-rose-600">
                      {item.defect || item.defect_type || 'Hardware Fault'}
                    </td>
                    <td className="p-3.5 font-bold text-slate-800 dark:text-slate-100">
                      {item.qty || item.quantity || 1} units
                    </td>
                    <td className="p-3.5 font-bold text-indigo-600">
                      {currency} {lossVal.toFixed(2)}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-md text-[9px] font-bold uppercase ${
                        isRepaired 
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40' 
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40'
                      }`}>
                        {statusStr}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      {!isRepaired ? (
                        <button 
                          onClick={() => handleUpdateStatus(item.id, 'Repaired & Restocked')}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg font-bold transition flex items-center gap-1 mx-auto text-[10px] cursor-pointer">
                          <Check size={12} /> Mark Repaired
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-semibold">Restocked</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right text-slate-400 font-mono text-[10px]">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : (item.date || 'Today')}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal: Log Defective Item */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <AlertTriangle size={16} className="text-amber-600" /> Log Defective / Damaged Item
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Select Product *</label>
                <select 
                  required 
                  value={form.productId} 
                  onChange={e => setForm({...form, productId: e.target.value})} 
                  className="w-full px-3 py-2.5 border rounded-xl font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 cursor-pointer">
                  <option value="">-- Choose Product Item from DB --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock || 0})</option>
                  ))}
                </select>
                {selectedProdObj && (
                  <p className="text-[10px] text-slate-400 font-semibold mt-1">
                    Unit Valuation: {currency} {parseFloat(selectedProdObj.price || 0).toFixed(2)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Quantity *</label>
                  <input 
                    type="number" 
                    min="1" 
                    required 
                    value={form.quantity} 
                    onChange={e => setForm({...form, quantity: e.target.value})} 
                    className="w-full px-3 py-2 border rounded-xl font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:outline-none" 
                  />
                </div>
               
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Defect / Damage Type *</label>
                  <select 
                    value={form.defectType} 
                    onChange={e => setForm({...form, defectType: e.target.value})} 
                    className="w-full px-3 py-2 border rounded-xl font-semibold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:outline-none cursor-pointer">
                    <option value="Hardware Fault">Hardware Fault</option>
                    <option value="Screen / Glass Damage">Screen / Glass Damage</option>
                    <option value="Battery Degradation">Battery Degradation</option>
                    <option value="Warehouse Scratch / Dent">Warehouse Scratch / Dent</option>
                    <option value="Dead on Arrival (DOA)">Dead on Arrival (DOA)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Repair Status *</label>
                  <select 
                    value={form.repairStatus} 
                    onChange={e => setForm({...form, repairStatus: e.target.value})} 
                    className="w-full px-3 py-2 border rounded-xl font-bold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:outline-none cursor-pointer">
                    <option value="Under Repair">Under Repair</option>
                    <option value="Repaired & Restocked">Repaired & Restocked</option>
                    <option value="Return to Supplier">Return to Supplier</option>
                    <option value="Scrapped / Written Off">Scrapped / Written Off</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Technician Remarks / Notes</label>
                <textarea 
                  rows="2" 
                  value={form.technicianNotes} 
                  onChange={e => setForm({...form, technicianNotes: e.target.value})} 
                  placeholder="Diagnostic details..." 
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:outline-none text-slate-800 dark:text-slate-100">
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
                  {loading ? 'Saving to Database...' : 'Save Maintenance Log'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}