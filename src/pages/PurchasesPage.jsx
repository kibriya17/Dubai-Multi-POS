import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Truck, Plus, FileText, Printer, CheckCircle2, X, Search, DollarSign, Package, Calendar, RefreshCw, AlertCircle, CreditCard, Wallet 
} from 'lucide-react';

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [branches, setBranches] = useState([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedPO, setSelectedPO] = useState(null);
  const [payNowAmount, setPayNowAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  const [loading, setLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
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

  // Purchase Form State
  const [form, setForm] = useState({
    poNumber: `PO-${Math.floor(1000 + Math.random() * 9000)}`,
    supplierName: '',
    branchId: '',
    productId: '',
    quantity: 1,
    unitCost: '',
    paymentStatus: 'Paid',
    paidAmount: '',
    notes: ''
  });

  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.branches)) return res.data.branches;
    if (Array.isArray(res.data?.products)) return res.data.products;
    return [];
  };

  const fetchAllData = () => {
    setTableLoading(true);
    setErrorMsg('');

    API.get('/purchases')
      .then(res => setPurchases(extractArray(res)))
      .catch(err => {
        console.error('Error fetching purchases:', err);
        setPurchases([]);
      })
      .finally(() => setTableLoading(false));

    API.get('/products')
      .then(res => setProducts(extractArray(res)))
      .catch(err => console.error('Error fetching products:', err));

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

  const handleProductChange = (e) => {
    const prodId = e.target.value;
    const selected = products.find(p => String(p.id) === String(prodId));
    setForm(prev => ({
      ...prev,
      productId: prodId,
      unitCost: selected ? (selected.cost || selected.price * 0.7 || 100) : ''
    }));
  };

  // Create Purchase Order
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.productId || !form.quantity || !form.unitCost || !form.supplierName) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    const qty = parseInt(form.quantity, 10);
    const cost = parseFloat(form.unitCost);
    if (isNaN(qty) || qty <= 0 || isNaN(cost) || cost <= 0) {
      setErrorMsg('Quantity and Unit Cost must be valid numbers.');
      return;
    }

    const selectedProd = products.find(p => String(p.id) === String(form.productId));
    const selectedBranchObj = branches.find(b => String(b.id) === String(form.branchId) || b.name === form.branchId);
    
    const subtotal = cost * qty;
    const vat = subtotal * 0.05;
    const totalAmount = subtotal + vat;
    const initialPaid = form.paymentStatus === 'Paid' ? totalAmount : (parseFloat(form.paidAmount) || 0);

    setLoading(true);
    setErrorMsg('');

    const payload = {
      po_number: form.poNumber,
      supplier_name: form.supplierName,
      branch: selectedBranchObj?.name || form.branchId || 'Dubai Main Branch',
      product_id: form.productId,
      product_name: selectedProd?.name || 'Item',
      quantity: qty,
      unit_cost: cost,
      subtotal: subtotal,
      vat: vat,
      total_amount: totalAmount,
      paid_amount: initialPaid,
      due_amount: Math.max(0, totalAmount - initialPaid),
      payment_status: form.paymentStatus,
      notes: form.notes
    };

    API.post('/purchases', payload)
      .then(() => {
        setLoading(false);
        setIsModalOpen(false);
        setSuccessMsg('Purchase Order created and inventory restocked successfully!');
        fetchAllData();

        setForm({
          poNumber: `PO-${Math.floor(1000 + Math.random() * 9000)}`,
          supplierName: '',
          branchId: branches[0]?.id || branches[0]?.name || '',
          productId: '',
          quantity: 1,
          unitCost: '',
          paymentStatus: 'Paid',
          paidAmount: '',
          notes: ''
        });
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        setErrorMsg(err.response?.data?.message || 'Failed to create Purchase Order.');
      });
  };

  // Open Payment Popup Modal
  const handleOpenPayModal = (po) => {
    setSelectedPO(po);
    const total = parseFloat(po.total_amount || po.total || 0);
    const alreadyPaid = parseFloat(po.paid_amount ?? (po.payment_status === 'Paid' ? total : 0));
    const due = Math.max(0, total - alreadyPaid);

    setPayNowAmount(due.toString());
    setIsPayModalOpen(true);
  };

  // Submit Payment / Settlement
  const handlePaySubmit = (e) => {
    e.preventDefault();
    if (!selectedPO || !payNowAmount || parseFloat(payNowAmount) <= 0) {
      alert('Please enter a valid amount to pay.');
      return;
    }

    setPayLoading(true);

    const payload = {
      paying_now: parseFloat(payNowAmount),
      payment_method: paymentMethod
    };

    API.put(`/purchases/${selectedPO.id}`, payload)
      .then(() => {
        setPayLoading(false);
        setIsPayModalOpen(false);
        setSuccessMsg(`Payment of ${currency} ${parseFloat(payNowAmount).toFixed(2)} recorded for ${selectedPO.po_number || selectedPO.poNumber}!`);
        fetchAllData();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setPayLoading(false);
        API.patch(`/purchases/${selectedPO.id}`, payload)
          .then(() => {
            setPayLoading(false);
            setIsPayModalOpen(false);
            setSuccessMsg(`Payment updated for ${selectedPO.po_number || selectedPO.poNumber}!`);
            fetchAllData();
            setTimeout(() => setSuccessMsg(''), 4000);
          })
          .catch(error => {
            setPayLoading(false);
            alert(error.response?.data?.message || 'Failed to update payment');
          });
      });
  };

  // KPI Calculations
  const totalSpent = purchases.reduce((acc, p) => acc + parseFloat(p.total_amount || p.total || 0), 0);
  const paidCount = purchases.filter(p => (p.payment_status || p.status || '').toLowerCase() === 'paid').length;
  const unpaidCount = purchases.filter(p => ['unpaid', 'partial'].includes((p.payment_status || p.status || '').toLowerCase())).length;

  const filteredPurchases = purchases.filter(p => {
    const poNum = (p.po_number || p.poNumber || '').toLowerCase();
    const supp = (p.supplier_name || p.supplier || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    return poNum.includes(q) || supp.includes(q);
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
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-xl text-emerald-600 border border-emerald-100 dark:border-slate-600">
            <Truck size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Purchases & Supplier Orders
            </h2>
            <p className="text-[11px] text-slate-400">
              Manage real supplier restocking, credit payments, and tax invoices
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
            <Plus size={16} /> Create Purchase Order
          </button>
        </div>
      </div>

      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Purchases</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{purchases.length} Orders</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Spent ({currency})</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">
            {currency} {totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Payment Status</p>
          <div className="flex gap-4 mt-2 text-xs font-bold">
            <span className="text-emerald-600 bg-emerald-50 dark:bg-slate-700 px-2.5 py-1 rounded-lg">Paid: {paidCount}</span>
            <span className="text-rose-600 bg-rose-50 dark:bg-slate-700 px-2.5 py-1 rounded-lg">Pending/Credit: {unpaidCount}</span>
          </div>
        </div>
      </div>

      {/* Purchases Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <h3 className="font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Real Purchase Orders History
          </h3>
          <div className="relative w-64">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search PO # or supplier..." 
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none" 
            />
          </div>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">PO Number</th>
              <th className="p-3.5">Supplier Name</th>
              <th className="p-3.5">Branch</th>
              <th className="p-3.5">Product & Qty</th>
              <th className="p-3.5">Total Amount</th>
              <th className="p-3.5">Payment Details</th>
              <th className="p-3.5 text-center">Action</th>
              <th className="p-3.5 text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {filteredPurchases.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center py-16 text-slate-400">
                  <Package size={36} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                  <p className="font-bold">No purchase orders found in database</p>
                </td>
              </tr>
            ) : (
              filteredPurchases.map(po => {
                const totalVal = parseFloat(po.total_amount || po.total || 0);
                const statusStr = po.payment_status || po.status || 'Paid';
                const isPaid = statusStr.toLowerCase() === 'paid';

                const paidVal = parseFloat(po.paid_amount ?? (isPaid ? totalVal : 0));
                const dueVal = Math.max(0, totalVal - paidVal);

                return (
                  <tr key={po.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                    <td className="p-3.5 font-bold text-emerald-600 font-mono">
                      {po.po_number || po.poNumber}
                    </td>
                    <td className="p-3.5 font-bold text-slate-800 dark:text-slate-100">
                      {po.supplier_name || po.supplier}
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300 font-semibold">
                      {po.branch || po.branch_name || 'Main Branch'}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">{po.product_name || po.product?.name || 'Restock Item'}</p>
                      <p className="text-[10px] text-slate-400">{po.quantity || po.qty} units @ {currency} {parseFloat(po.unit_cost || po.unitCost || 0).toFixed(2)}</p>
                    </td>
                    <td className="p-3.5 font-bold text-slate-800 dark:text-slate-100">
                      {currency} {totalVal.toFixed(2)}
                      <span className="block text-[9px] text-slate-400 font-normal">Incl. VAT</span>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase inline-block mb-1 ${
                        isPaid ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40'
                      }`}>
                        {statusStr}
                      </span>
                      {!isPaid && (
                        <p className="text-[10px] font-semibold text-rose-600">
                          Due: {currency} {dueVal.toFixed(2)}
                        </p>
                      )}
                    </td>
                    <td className="p-3.5 text-center">
                      {!isPaid ? (
                        <button 
                          onClick={() => handleOpenPayModal(po)}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[10px] transition flex items-center gap-1 mx-auto shadow-xs cursor-pointer">
                          <Wallet size={12} /> Pay Credit
                        </button>
                      ) : (
                        <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5 justify-center">
                          <CheckCircle2 size={12} /> Settled
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right text-slate-400 font-mono text-[10px]">
                      {po.created_at ? new Date(po.created_at).toLocaleDateString() : (po.date || 'Today')}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* --- MODAL 1: CREATE PURCHASE ORDER --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <Truck size={16} className="text-emerald-600" /> New Purchase Order (Restock)
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-5 space-y-3 text-xs">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">PO Number *</label>
                  <input 
                    type="text" 
                    required 
                    value={form.poNumber} 
                    onChange={e => setForm({...form, poNumber: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 font-mono font-bold focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Supplier Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={form.supplierName} 
                    onChange={e => setForm({...form, supplierName: e.target.value})} 
                    placeholder="e.g. Supplier Name" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 focus:outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Destination Branch *</label>
                <select 
                  value={form.branchId} 
                  onChange={e => setForm({...form, branchId: e.target.value})} 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none cursor-pointer">
                  {branches.length > 0 ? (
                    branches.map(b => (
                      <option key={b.id || b.name} value={b.id || b.name}>{b.name}</option>
                    ))
                  ) : (
                    <option value="Main Branch">Main Branch</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Select Product *</label>
                <select 
                  required 
                  value={form.productId} 
                  onChange={handleProductChange} 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none cursor-pointer">
                  <option value="">-- Choose Product Item --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Current Stock: {p.stock || 0})</option>
                  ))}
                </select>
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
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Unit Cost ({currency}) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required 
                    value={form.unitCost} 
                    onChange={e => setForm({...form, unitCost: e.target.value})} 
                    placeholder="100" 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Payment Status *</label>
                  <select 
                    value={form.paymentStatus} 
                    onChange={e => setForm({...form, paymentStatus: e.target.value})} 
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none cursor-pointer">
                    <option value="Paid">Paid Full</option>
                    <option value="Unpaid">Unpaid (Credit)</option>
                    <option value="Partial">Partial Payment</option>
                  </select>
                </div>
                {form.paymentStatus === 'Partial' && (
                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Amount Paid ({currency})</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      value={form.paidAmount} 
                      onChange={e => setForm({...form, paidAmount: e.target.value})} 
                      placeholder="0.00" 
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none" 
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Remarks / Notes</label>
                <textarea 
                  rows="2" 
                  value={form.notes} 
                  onChange={e => setForm({...form, notes: e.target.value})} 
                  placeholder="Supplier delivery notes..." 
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
                  {loading ? 'Saving Purchase...' : 'Save Purchase Order'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: PAY CREDIT / SETTLEMENT POPUP --- */}
      {isPayModalOpen && selectedPO && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-emerald-600">Credit Settlement</p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <CreditCard size={16} className="text-emerald-600" /> Pay Supplier ({selectedPO.po_number || selectedPO.poNumber})
                </h3>
              </div>
              <button onClick={() => setIsPayModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>

            <form onSubmit={handlePaySubmit} className="p-5 space-y-4 text-xs">
              
              {/* Summary Box */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Supplier:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">{selectedPO.supplier_name || selectedPO.supplier}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-semibold">Total Order Amount:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {currency} {parseFloat(selectedPO.total_amount || selectedPO.total || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1">
                  <span className="text-slate-400 font-semibold">Already Paid:</span>
                  <span className="font-bold text-emerald-600">
                    {currency} {parseFloat(selectedPO.paid_amount ?? (selectedPO.payment_status === 'Paid' ? selectedPO.total_amount : 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-1 text-sm font-bold">
                  <span className="text-rose-600">Remaining Credit Due:</span>
                  <span className="text-rose-600">
                    {currency} {Math.max(0, parseFloat(selectedPO.total_amount || selectedPO.total || 0) - parseFloat(selectedPO.paid_amount ?? (selectedPO.payment_status === 'Paid' ? selectedPO.total_amount : 0))).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Payment Input */}
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Amount to Pay Now ({currency}) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  min="0.01"
                  required 
                  value={payNowAmount} 
                  onChange={e => setPayNowAmount(e.target.value)} 
                  className="w-full px-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm bg-white dark:bg-slate-900 focus:outline-none focus:border-emerald-500 text-emerald-600" 
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Payment Method *</label>
                <select 
                  value={paymentMethod} 
                  onChange={e => setPaymentMethod(e.target.value)} 
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 focus:outline-none cursor-pointer">
                  <option value="Cash">Cash Handover</option>
                  <option value="Bank Transfer">Bank Wire Transfer</option>
                  <option value="Card">Corporate Credit Card</option>
                  <option value="Cheque">Company Cheque</option>
                </select>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t dark:border-slate-700 flex justify-end gap-2">
                <button 
                  type="button" 
                  onClick={() => setIsPayModalOpen(false)} 
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={payLoading} 
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5">
                  <CheckCircle2 size={15} /> {payLoading ? 'Updating DB...' : 'Confirm Payment'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}