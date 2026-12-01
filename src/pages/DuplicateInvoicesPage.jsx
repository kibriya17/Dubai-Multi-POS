import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  FileText, Search, Printer, Calendar, CheckCircle2, AlertCircle, Copy, Trash2, X, Plus 
} from 'lucide-react';

export default function DuplicateInvoicesPage({ selectedBranch, selectedBranchId }) {
  const [invoices, setInvoices] = useState([]);
  const [savedDuplicates, setSavedDuplicates] = useState([]);
  
  // View Mode: 'original_list' vs 'duplicate_list'
  const [activeSubTab, setActiveSubTab] = useState('original_list'); 

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedSavedDuplicate, setSelectedSavedDuplicate] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Custom editable fields
  const [customCompanyName, setCustomCompanyName] = useState('CITY MOBILE & ELECTRONICS');
  const [customAddress, setCustomAddress] = useState('Dubai, United Arab Emirates');
  const [customTRN, setCustomTRN] = useState('100394858200003');
  const [customPrintDate, setCustomPrintDate] = useState('');
  const [customCustomerName, setCustomCustomerName] = useState('');
  const [vatPercent, setVatPercent] = useState(5); // Editable VAT Percent
  const [editableItems, setEditableItems] = useState([]);
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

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

  const currentBranchId = selectedBranchId || localStorage.getItem('branch_id') || localStorage.getItem('selected_branch_id') || '';

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      API.get('/sales', { headers: { 'X-Branch-Id': currentBranchId } }),
      API.get('/duplicate-invoices', { headers: { 'X-Branch-Id': currentBranchId } })
    ])
      .then(([salesRes, dupRes]) => {
        if (salesRes.data && salesRes.data.success) {
          const data = salesRes.data.data;
          setInvoices(data);
          if (data.length > 0 && !selectedInvoice) {
            handleSelectOriginalInvoice(data[0]);
          }
        }
        if (dupRes.data && dupRes.data.success) {
          setSavedDuplicates(dupRes.data.data);
        }
      })
      .catch(err => {
        console.error('Error loading invoices:', err);
        setErrorMsg('Failed to fetch invoice records.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [currentBranchId]);

  const handleSelectOriginalInvoice = (inv) => {
    setActiveSubTab('original_list');
    setSelectedInvoice(inv);
    setSelectedSavedDuplicate(null);
    setCustomPrintDate(inv.created_at ? inv.created_at.split('T')[0] : new Date().toISOString().split('T')[0]);
    setCustomCustomerName(inv.customer_name || 'Walk-in Customer');
    setVatPercent(inv.vat_percentage !== undefined ? inv.vat_percentage : 5);
    
    const mappedItems = (inv.items || []).map(it => ({
      name: it.product_name || it.product?.name || it.name || 'Product Item',
      quantity: Number(it.quantity || it.qty || 1),
      price: Number(it.unit_price || it.price || 0)
    }));
    setEditableItems(mappedItems);
  };

  const handleSelectSavedDuplicate = (dup) => {
    setActiveSubTab('duplicate_list');
    setSelectedSavedDuplicate(dup);
    setSelectedInvoice(null);
    setCustomPrintDate(dup.print_date || (dup.created_at ? dup.created_at.split('T')[0] : new Date().toISOString().split('T')[0]));
    setCustomCustomerName(dup.customer_name || 'Walk-in Customer');
    setCustomCompanyName(dup.company_name || 'CITY MOBILE & ELECTRONICS');
    setCustomAddress(dup.address || 'Dubai, United Arab Emirates');
    setCustomTRN(dup.trn || '100394858200003');
    setVatPercent(dup.vat_percentage !== undefined ? dup.vat_percentage : 5);

    let parsedItems = dup.items;
    if (typeof parsedItems === 'string') {
      try { parsedItems = JSON.parse(parsedItems); } catch (e) { parsedItems = []; }
    }
    setEditableItems(Array.isArray(parsedItems) ? parsedItems : []);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...editableItems];
    updated[index][field] = value;
    setEditableItems(updated);
  };

  const handleAddItem = () => {
    setEditableItems([...editableItems, { name: '', quantity: 1, price: 0 }]);
  };

  const handleRemoveItem = (index) => {
    setEditableItems(editableItems.filter((_, i) => i !== index));
  };

  const duplicateSubtotal = editableItems.reduce((acc, it) => acc + (Number(it.quantity) * Number(it.price)), 0);
  const duplicateVAT = duplicateSubtotal * ((parseFloat(vatPercent) || 0) / 100); 
  const duplicateTotal = duplicateSubtotal + duplicateVAT;

  const originalTotalAmount = parseFloat(selectedInvoice?.total_amount || selectedInvoice?.total || 0);

  const handleSaveDuplicate = () => {
    if (!selectedInvoice) return;
    setLoading(true);

    const payload = {
      branch_id: currentBranchId,
      invoice_number: selectedInvoice.invoice_number + '-DUP',
      customer_name: customCustomerName,
      original_total: originalTotalAmount,
      duplicate_total: duplicateTotal,
      vat_percentage: parseFloat(vatPercent || 0),
      vat_amount: duplicateVAT,
      items: editableItems,
      company_name: customCompanyName,
      address: customAddress,
      trn: customTRN,
      print_date: customPrintDate
    };

    API.post('/duplicate-invoices', payload)
      .then(res => {
        if (res.data && res.data.success) {
          setSuccessMsg('Duplicate invoice saved securely!');
          fetchData();
          setTimeout(() => setSuccessMsg(''), 4000);
        }
      })
      .catch(err => {
        setErrorMsg('Failed to save duplicate invoice.');
      })
      .finally(() => setLoading(false));
  };

  const handleDeleteDuplicate = (id) => {
    if (!window.confirm('Are you sure you want to delete this saved duplicate record?')) return;
    API.delete(`/duplicate-invoices/${id}`)
      .then(() => {
        setSuccessMsg('Duplicate record deleted.');
        fetchData();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(() => setErrorMsg('Failed to delete record.'));
  };

  const filteredInvoices = invoices.filter(inv => {
    return inv.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
           (inv.customer_name && inv.customer_name.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  const filteredDuplicates = savedDuplicates.filter(dup => {
    return dup.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
           (dup.customer_name && dup.customer_name.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  const totalOriginalSum = invoices.reduce((acc, i) => acc + parseFloat(i.total_amount || i.total || 0), 0);
  const totalDuplicateSum = savedDuplicates.reduce((acc, i) => acc + parseFloat(i.duplicate_total || 0), 0);

  return (
    <div className="space-y-6 pb-8 font-sans">
      
      {/* POS Style Thermal Receipt Print CSS Rule */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #thermal-receipt, #thermal-receipt * {
            visibility: visible;
          }
          #thermal-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
            background: #fff !important;
            color: #000 !important;
            font-family: 'Courier New', Courier, monospace !important;
            padding: 8px;
            font-size: 11px;
          }
        }
      `}</style>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs flex items-center gap-2 font-semibold">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs flex items-center justify-between font-semibold">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="text-rose-500 cursor-pointer">✕</button>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-amber-50 dark:bg-slate-700 p-2.5 rounded-lg text-amber-600">
            <Copy size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">Custom & Duplicate Invoices Manager</h2>
            <p className="text-[11px] text-slate-400">Generate, customize, and print thermal duplicate copies securely</p>
          </div>
        </div>
        <div className="flex gap-2">
          {activeSubTab === 'original_list' && (
            <button onClick={handleSaveDuplicate} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
              <Copy size={15} /> Save Duplicate Record
            </button>
          )}
          <button onClick={() => window.print()} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Printer size={15} /> Print Receipt
          </button>
        </div>
      </div>

      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Original Invoices</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{invoices.length}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Saved Duplicate Count</p>
          <h3 className="text-xl font-bold mt-1 text-amber-600">{savedDuplicates.length}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Original Value ({currency})</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">{currency} {totalOriginalSum.toLocaleString()}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Saved Duplicate Total ({currency})</p>
          <h3 className="text-xl font-bold mt-1 text-blue-600">{currency} {totalDuplicateSum.toLocaleString()}</h3>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-2 gap-6">
        
        {/* Left Column: Toggle between Original Invoices List & Saved Duplicate List */}
        <div className="space-y-4">
          <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
            <button 
              onClick={() => {
                setActiveSubTab('original_list');
                if (invoices.length > 0) handleSelectOriginalInvoice(invoices[0]);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${activeSubTab === 'original_list' ? 'bg-white dark:bg-slate-800 text-amber-600 shadow-xs' : 'text-slate-500'}`}>
              Original Invoices ({invoices.length})
            </button>
            <button 
              onClick={() => {
                setActiveSubTab('duplicate_list');
                if (savedDuplicates.length > 0) handleSelectSavedDuplicate(savedDuplicates[0]);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${activeSubTab === 'duplicate_list' ? 'bg-white dark:bg-slate-800 text-amber-600 shadow-xs' : 'text-slate-500'}`}>
              Saved Duplicates ({savedDuplicates.length})
            </button>
          </div>

          <div className="relative">
            <Search size={15} className="absolute left-3 top-3 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search invoice #, customer name..." 
              className="w-full pl-9 pr-3 py-2 border rounded-xl text-xs bg-white dark:bg-slate-800 dark:border-slate-700 focus:outline-none" 
            />
          </div>

          <div className="space-y-3 max-h-[calc(100vh-360px)] overflow-y-auto pr-1">
            {activeSubTab === 'original_list' ? (
              filteredInvoices.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 border rounded-xl text-slate-400">
                  <FileText size={32} className="mx-auto mb-2 text-amber-600 opacity-40" />
                  <p className="text-xs font-bold">No original invoices found</p>
                </div>
              ) : (
                filteredInvoices.map(inv => (
                  <div 
                    key={inv.id}
                    onClick={() => handleSelectOriginalInvoice(inv)}
                    className={`p-4 rounded-xl border cursor-pointer transition bg-white dark:bg-slate-800 ${selectedInvoice?.id === inv.id ? 'border-amber-600 ring-1 ring-amber-600' : 'border-slate-200 dark:border-slate-700'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-amber-600">{inv.invoice_number}</span>
                          <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold uppercase">Original</span>
                        </div>
                        <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 mt-1">{inv.customer_name || 'Walk-in Customer'}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Date: {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : 'Today'}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-xs text-emerald-600">{currency} {parseFloat(inv.total_amount || inv.total || 0).toFixed(2)}</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{inv.items?.length || 1} items</p>
                      </div>
                    </div>
                  </div>
                ))
              )
            ) : (
              filteredDuplicates.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 border rounded-xl text-slate-400">
                  <FileText size={32} className="mx-auto mb-2 text-blue-600 opacity-40" />
                  <p className="text-xs font-bold">No saved duplicate records found</p>
                </div>
              ) : (
                filteredDuplicates.map(dup => (
                  <div 
                    key={dup.id}
                    onClick={() => handleSelectSavedDuplicate(dup)}
                    className={`p-4 rounded-xl border cursor-pointer transition bg-white dark:bg-slate-800 ${selectedSavedDuplicate?.id === dup.id ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200 dark:border-slate-700'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-blue-600">{dup.invoice_number}</span>
                          <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold uppercase">Duplicate</span>
                        </div>
                        <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 mt-1">{dup.customer_name || 'Walk-in Customer'}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Date: {dup.print_date || (dup.created_at ? dup.created_at.split('T')[0] : 'Today')}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-xs text-blue-600">{currency} {parseFloat(dup.duplicate_total || 0).toFixed(2)}</span>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteDuplicate(dup.id); }} className="text-rose-500 hover:text-rose-700 mt-2 block ml-auto cursor-pointer">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Right Column: Editable Customizer & POS Thermal Receipt Preview */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between">
          {(selectedInvoice || selectedSavedDuplicate) ? (
            <div className="space-y-5">
              
              <div className="flex justify-between items-center pb-4 border-b dark:border-slate-700">
                <div>
                  <h3 className="font-bold text-sm uppercase text-amber-600">
                    {activeSubTab === 'original_list' ? 'Duplicate Customizer & Preview' : 'Saved Duplicate View'}
                  </h3>
                  <p className="text-[11px] text-slate-400">Edit details below and print receipt</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-xs">
                    <Calendar size={14} className="text-slate-400" />
                    <input 
                      type="date" 
                      value={customPrintDate} 
                      onChange={e => setCustomPrintDate(e.target.value)}
                      className="px-2 py-1 border rounded text-xs font-bold bg-slate-50 dark:bg-slate-900 dark:border-slate-700" 
                    />
                  </div>
                </div>
              </div>

              {/* Editable Form Controls */}
              {activeSubTab === 'original_list' && (
                <div className="space-y-3 bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase">Company Name:</label>
                      <input type="text" value={customCompanyName} onChange={e => setCustomCompanyName(e.target.value)} className="w-full px-2 py-1 border rounded text-xs font-semibold bg-white dark:bg-slate-800" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase">TRN Number:</label>
                      <input type="text" value={customTRN} onChange={e => setCustomTRN(e.target.value)} className="w-full px-2 py-1 border rounded text-xs font-semibold bg-white dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase">Address / Branch:</label>
                      <input type="text" value={customAddress} onChange={e => setCustomAddress(e.target.value)} className="w-full px-2 py-1 border rounded text-xs font-semibold bg-white dark:bg-slate-800" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase">VAT %:</label>
                      <input type="number" min="0" max="100" value={vatPercent} onChange={e => setVatPercent(e.target.value)} className="w-full px-2 py-1 border rounded text-xs font-semibold bg-white dark:bg-slate-800 font-bold" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t dark:border-slate-700">
                    <span className="font-bold text-[11px] uppercase text-slate-500">Customer Name:</span>
                    <input type="text" value={customCustomerName} onChange={e => setCustomCustomerName(e.target.value)} className="px-2 py-1 border rounded text-xs font-semibold bg-white dark:bg-slate-800 w-48" />
                  </div>

                  <div className="space-y-2 pt-2 border-t dark:border-slate-700">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[11px] uppercase text-slate-500">Exact Items & Prices:</span>
                      <button type="button" onClick={handleAddItem} className="bg-emerald-600 text-white px-2 py-1 rounded font-bold text-[10px] cursor-pointer">+ Add Row</button>
                    </div>

                    {editableItems.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input type="text" value={item.name} onChange={e => handleItemChange(idx, 'name', e.target.value)} className="col-span-5 px-2 py-1 border rounded text-xs bg-white dark:bg-slate-800 font-sans" placeholder="Product Name" />
                        <input type="number" value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', e.target.value)} className="col-span-2 px-2 py-1 border rounded text-xs bg-white dark:bg-slate-800 text-center" placeholder="Qty" />
                        <input type="number" value={item.price} onChange={e => handleItemChange(idx, 'price', e.target.value)} className="col-span-4 px-2 py-1 border rounded text-xs bg-white dark:bg-slate-800 text-right font-bold text-amber-600" placeholder={`Price ${currency}`} />
                        <button type="button" onClick={() => handleRemoveItem(idx)} className="col-span-1 text-rose-500 hover:text-rose-700 text-center cursor-pointer">✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* POS Thermal Receipt Format (`#thermal-receipt`) */}
              <div id="thermal-receipt" className="bg-white text-black font-mono p-4 rounded-xl border border-slate-300 text-[11px] space-y-2 shadow-xs">
                <div className="text-center border-b border-dashed border-black pb-2">
                  <h2 className="font-black text-sm uppercase">{customCompanyName}</h2>
                  <p className="text-[10px]">{customAddress}</p>
                  <p className="text-[10px]">TRN: {customTRN}</p>
                  <p className="font-bold text-[10px] mt-1 uppercase text-amber-700">Tax Invoice (Duplicate Copy)</p>
                </div>

                <div className="text-[10px] space-y-0.5 border-b border-dashed border-black pb-2">
                  <p><b>Inv #:</b> {activeSubTab === 'original_list' ? ((selectedInvoice?.invoice_number || 'INV') + '-DUP') : (selectedSavedDuplicate?.invoice_number || 'INV')}</p>
                  <p><b>Date:</b> {customPrintDate}</p>
                  <p><b>Customer:</b> {customCustomerName}</p>
                  <p><b>Copy Type:</b> DUPLICATE</p>
                </div>

                <div className="border-b border-dashed border-black pb-2 space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>Item</span>
                    <span>Qty x Price = Total</span>
                  </div>
                  {editableItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-[10px]">
                      <span className="truncate w-28">{item.name}</span>
                      <span>{item.quantity} x {parseFloat(item.price || 0).toFixed(2)} = {(Number(item.quantity || 0) * Number(item.price || 0)).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-2">
                  <div className="flex justify-between"><span>Subtotal:</span><span>{currency} {duplicateSubtotal.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>VAT ({vatPercent || 0}%):</span><span>{currency} {duplicateVAT.toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-[12px] pt-1"><span>TOTAL:</span><span>{currency} {duplicateTotal.toFixed(2)}</span></div>
                </div>

                {/* Dynamic QR Code pointing to kktechhub.com */}
                <div className="flex flex-col items-center justify-center pt-2 pb-1">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(`https://kktechhub.com/receipts/${activeSubTab === 'original_list' ? (selectedInvoice?.invoice_number || selectedInvoice?.id || 'DUP') : (selectedSavedDuplicate?.invoice_number || selectedSavedDuplicate?.id || 'DUP')}`)}`} 
                    alt="Online Receipt QR Code" 
                    className="w-20 h-20 object-contain mb-1" 
                  />
                  <p className="text-[9px] text-center font-bold">Scan to view online receipt</p>
                </div>

                <div className="text-center text-[9px] pt-1 border-t border-dashed border-black">
                  <p>Thank you for shopping with {customCompanyName}!</p>
                  <p>Software developed by KKTechHub</p>
                </div>
              </div>

            </div>
          ) : (
            <div className="text-center py-32 text-slate-400">
              <FileText size={36} className="mx-auto mb-2 opacity-30 text-amber-600" />
              <p className="text-xs font-semibold">Select an invoice from the left list to view or print duplicate</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}