import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  FileText, Search, Printer, Calendar, Download, Eye, CheckCircle2, X, Trash2, Tag 
} from 'lucide-react';

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Custom Editable Print Date State
  const [customPrintDate, setCustomPrintDate] = useState('');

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

  const fetchInvoices = () => {
    API.get('/sales') // or /invoices endpoint based on backend setup
      .then(res => {
        if (res.data && res.data.success) {
          const data = res.data.data;
          setInvoices(data);
          if (data.length > 0 && !selectedInvoice) {
            setSelectedInvoice(data[0]);
            setCustomPrintDate(data[0].created_at ? data[0].created_at.split('T')[0] : new Date().toISOString().split('T')[0]);
          }
        }
      })
      .catch(err => {
        console.error('Error fetching invoices:', err);
      });
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const handleSelectInvoice = (inv) => {
    setSelectedInvoice(inv);
    setCustomPrintDate(inv.created_at ? inv.created_at.split('T')[0] : new Date().toISOString().split('T')[0]);
  };

  // Print Invoice thermal format
  const handlePrint = () => {
    window.print();
  };

  // Calculations
  const totalInvoicesCount = invoices.length;
  const totalRevenue = invoices.reduce((acc, i) => acc + parseFloat(i.total_amount || 0), 0);
  const totalVAT = totalRevenue * 0.05; // 5% VAT

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (inv.customer_name && inv.customer_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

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

      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-lg text-emerald-600">
            <FileText size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">Invoices & Tax Billing</h2>
            <p className="text-[11px] text-slate-400">View, reprint, and customize invoice dates with tax compliance</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrint} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Printer size={15} /> Print Receipt
          </button>
        </div>
      </div>

      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Invoices</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{totalInvoicesCount}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Revenue ({currency})</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">{currency} {totalRevenue.toLocaleString()}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Collected VAT (5%)</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">{currency} {totalVAT.toLocaleString()}</h3>
        </div>
      </div>

      {/* Main Split Layout: Left List & Right Invoice Preview */}
      <div className="grid grid-cols-2 gap-6">
        
        {/* Left Column: Invoices List */}
        <div className="space-y-4">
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

          <div className="space-y-3 max-h-[calc(100vh-320px)] overflow-y-auto pr-1">
            {filteredInvoices.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-slate-800 border rounded-xl text-slate-400">
                <FileText size={32} className="mx-auto mb-2 text-emerald-600 opacity-40" />
                <p className="text-xs font-bold">No invoices generated yet</p>
                <p className="text-[10px] mt-0.5">Complete sales from POS or Online Sale to view invoices.</p>
              </div>
            ) : (
              filteredInvoices.map(inv => (
                <div 
                  key={inv.id}
                  onClick={() => handleSelectInvoice(inv)}
                  className={`p-4 rounded-xl border cursor-pointer transition bg-white dark:bg-slate-800 ${selectedInvoice?.id === inv.id ? 'border-emerald-600 ring-1 ring-emerald-600' : 'border-slate-200 dark:border-slate-700'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-emerald-600">{inv.invoice_number}</span>
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold uppercase">{inv.status || 'Paid'}</span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 mt-1">{inv.customer_name || 'Walk-in Customer'}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Date: {inv.created_at ? new Date(inv.created_at).toLocaleDateString() : 'Today'}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-xs text-emerald-600">{currency} {parseFloat(inv.total_amount || inv.total).toFixed(2)}</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">{inv.items?.length || 1} items</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Detailed Invoice Preview & Date Modifier */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between">
          {selectedInvoice ? (
            <div className="space-y-5">
              
              {/* Invoice Actions Header */}
              <div className="flex justify-between items-center pb-4 border-b dark:border-slate-700">
                <div>
                  <h3 className="font-bold text-sm uppercase text-emerald-600">Tax Invoice Preview</h3>
                  <p className="text-[11px] text-slate-400">TRN: 100394858200003</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 text-xs">
                    <Calendar size={14} className="text-slate-400" />
                    <span className="text-[10px] font-bold text-slate-400">Print Date:</span>
                    <input 
                      type="date" 
                      value={customPrintDate} 
                      onChange={e => setCustomPrintDate(e.target.value)}
                      className="px-2 py-1 border rounded text-xs font-bold bg-slate-50 dark:bg-slate-900 dark:border-slate-700" 
                    />
                  </div>
                  <button onClick={handlePrint} className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs hover:bg-emerald-700 cursor-pointer">
                    <Printer size={13} /> Print
                  </button>
                </div>
              </div>

              {/* POS Thermal Receipt Format (`#thermal-receipt`) */}
              <div id="thermal-receipt" className="bg-white text-black font-mono p-4 rounded-xl border border-slate-300 text-[11px] space-y-2 shadow-xs">
                <div className="text-center border-b border-dashed border-black pb-2">
                  <h2 className="font-black text-sm uppercase">KKTECHHUB STORE</h2>
                  <p className="text-[10px]">United Arab Emirates</p>
                  <p className="text-[10px]">TRN: 100394858200003</p>
                  <p className="font-bold text-[10px] mt-1 uppercase">Tax Invoice</p>
                </div>

                <div className="text-[10px] space-y-0.5 border-b border-dashed border-black pb-2">
                  <p><b>Inv #:</b> {selectedInvoice.invoice_number}</p>
                  <p><b>Date:</b> {customPrintDate}</p>
                  <p><b>Customer:</b> {selectedInvoice.customer_name || 'Walk-in Customer'}</p>
                  <p><b>Payment:</b> {(selectedInvoice.payment_method || 'CASH').toUpperCase()}</p>
                </div>

                <div className="border-b border-dashed border-black pb-2 space-y-1">
                  <div className="flex justify-between font-bold text-[10px]">
                    <span>Item</span>
                    <span>Qty x Price = Total</span>
                  </div>
                  {selectedInvoice.items && selectedInvoice.items.length > 0 ? (
                    selectedInvoice.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-[10px]">
                        <span className="truncate w-28">{item.product_name || item.product?.name || item.name || 'Item'}</span>
                        <span>{(item.quantity || item.qty || 1)} x {parseFloat(item.unit_price || item.price || 0).toFixed(2)} = {parseFloat(item.total || (Number(item.quantity || item.qty || 1) * Number(item.unit_price || item.price || 0))).toFixed(2)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] italic">Items list completed</p>
                  )}
                </div>

                <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-2">
                  <div className="flex justify-between"><span>Subtotal:</span><span>{currency} {parseFloat(selectedInvoice.subtotal || selectedInvoice.total_amount * 0.95 || 0).toFixed(2)}</span></div>
                  <div className="flex justify-between"><span>VAT ({selectedInvoice.vat_percentage ?? 5}%):</span><span>{currency} {parseFloat(selectedInvoice.vat_amount || selectedInvoice.total_amount * 0.05 || 0).toFixed(2)}</span></div>
                  <div className="flex justify-between font-bold text-[12px] pt-1"><span>TOTAL:</span><span>{currency} {parseFloat(selectedInvoice.total_amount || selectedInvoice.total || 0).toFixed(2)}</span></div>
                </div>

                {/* Dynamic QR Code pointing to kktechhub.com */}
                <div className="flex flex-col items-center justify-center pt-2 pb-1">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(`https://kktechhub.com/receipts/${selectedInvoice.invoice_number || selectedInvoice.id || 'INV'}`)}`} 
                    alt="Online Receipt QR Code" 
                    className="w-20 h-20 object-contain mb-1" 
                  />
                  <p className="text-[9px] text-center font-bold">Scan to view online receipt</p>
                </div>

                <div className="text-center text-[9px] pt-1 border-t border-dashed border-black">
                  <p>Thank you for shopping with us!</p>
                  <p>Software developed by KKTechHub</p>
                </div>
              </div>

            </div>
          ) : (
            <div className="text-center py-32 text-slate-400">
              <FileText size={36} className="mx-auto mb-2 opacity-30 text-emerald-600" />
              <p className="text-xs font-semibold">Select an invoice from the left list to view & reprint</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}