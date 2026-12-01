import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Truck, Search, CheckCircle2, XCircle, Phone, MapPin, MessageSquare, 
  Clock, Package 
} from 'lucide-react';

export default function DeliveryPage() {
  const [deliveries, setDeliveries] = useState([]);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [activeTab, setActiveTab] = useState('All Active');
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

  const fetchDeliveries = () => {
    // Fetching orders that are approved/processing/dispatched/delivered (Excluding pending online orders)
    API.get('/online-orders?status=approved,processing,dispatched,delivered,completed')
      .then(res => {
        let dataList = [];
        if (Array.isArray(res.data)) {
          dataList = res.data;
        } else if (res.data && Array.isArray(res.data.data)) {
          dataList = res.data.data;
        }
        
        // Ensure pending orders do not show up on the delivery page
        const activeDeliveries = dataList.filter(item => {
          const st = String(item.status || '').toLowerCase();
          return st !== 'online_pending' && st !== 'pending';
        });

        setDeliveries(activeDeliveries);
        if (activeDeliveries.length > 0) {
          setSelectedDelivery(prev => {
            if (!prev) return activeDeliveries[0];
            const found = activeDeliveries.find(d => d.id === prev.id);
            return found || activeDeliveries[0];
          });
        }
      })
      .catch(err => {
        console.error('Error fetching deliveries:', err);
      });
  };

  useEffect(() => {
    fetchDeliveries();
  }, []);

  const updateStatus = (id, status) => {
    API.put(`/online-orders/${id}/status`, { status })
      .then(res => {
        fetchDeliveries();
        if (res.data && res.data.data) {
          setSelectedDelivery(res.data.data);
        }
      })
      .catch(() => alert('Failed to update status'));
  };

  const getStatus = (item) => String(item.status || '').toLowerCase();

  const isDelivered = (s) => ['delivered', 'completed'].includes(s);
  const isInTransit = (s) => ['approved', 'processing', 'dispatched', 'in_transit'].includes(s);
  const isCancelled = (s) => ['cancelled', 'canceled'].includes(s);

  const filteredDeliveries = deliveries.filter(item => {
    const inv = (item.invoice_number || '').toLowerCase();
    const cust = (item.customer_name || '').toLowerCase();
    const phone = (item.customer_phone || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = inv.includes(q) || cust.includes(q) || phone.includes(q);
    if (!matchesSearch) return false;

    const st = getStatus(item);
    if (activeTab === 'In Transit') return isInTransit(st);
    if (activeTab === 'Delivered') return isDelivered(st);
    if (activeTab === 'Cancelled') return isCancelled(st);

    return true;
  });

  const activeValue = deliveries.filter(d => !isDelivered(getStatus(d))).reduce((acc, c) => acc + parseFloat(c.total_amount || 0), 0);
  const inTransitCount = deliveries.filter(d => isInTransit(getStatus(d))).length;
  const deliveredCount = deliveries.filter(d => isDelivered(getStatus(d))).length;
  const cancelledCount = deliveries.filter(d => isCancelled(getStatus(d))).length;

  return (
    <div className="space-y-6 pb-8 font-sans">
      
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-lg text-emerald-600">
            <Truck size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Delivery Management</h2>
            <p className="text-[11px] text-slate-400">Rider assignment, live tracking, and delivery progress status for approved orders</p>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-slate-700 px-3 py-1 rounded-lg">Live Delivery Queue</span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Active Value</p>
          <h3 className="text-sm font-bold mt-1 text-emerald-600">{currency} {activeValue.toLocaleString()}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-blue-600 uppercase">In Transit / Approved</p>
          <h3 className="text-base font-bold mt-1 text-slate-800 dark:text-slate-100">{inTransitCount}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-emerald-600 uppercase">Delivered</p>
          <h3 className="text-base font-bold mt-1 text-slate-800 dark:text-slate-100">{deliveredCount}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-rose-600 uppercase">Cancelled</p>
          <h3 className="text-base font-bold mt-1 text-slate-800 dark:text-slate-100">{cancelledCount}</h3>
        </div>
      </div>

      {/* Filter Tabs Bar */}
      <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center text-xs">
        <div className="flex gap-2">
          {['All Active', 'In Transit', 'Delivered', 'Cancelled'].map(tab => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${activeTab === tab ? 'bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-2 gap-6">
        
        {/* Left Column: Delivery List */}
        <div className="space-y-4">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-3 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search order #, customer, phone..." 
              className="w-full pl-10 pr-3 py-2 border rounded-xl text-xs bg-white dark:bg-slate-800 dark:border-slate-700 focus:outline-none" 
            />
          </div>

          <div className="space-y-3 max-h-[calc(100vh-340px)] overflow-y-auto pr-1">
            {filteredDeliveries.length === 0 ? (
              <div className="text-center py-20 bg-white dark:bg-slate-800 border rounded-xl text-slate-400">
                <Truck size={32} className="mx-auto mb-2 text-emerald-600 opacity-40" />
                <p className="text-xs font-bold">No approved delivery orders found</p>
                <p className="text-[10px] text-slate-400 mt-1">Approve orders from Online Orders Queue to display here</p>
              </div>
            ) : (
              filteredDeliveries.map(item => (
                <div 
                  key={item.id}
                  onClick={() => setSelectedDelivery(item)}
                  className={`p-4 rounded-xl border cursor-pointer transition bg-white dark:bg-slate-800 ${selectedDelivery?.id === item.id ? 'border-emerald-600 ring-1 ring-emerald-600 shadow-md' : 'border-slate-200 dark:border-slate-700'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-emerald-600 font-mono">{item.invoice_number}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${isDelivered(getStatus(item)) ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                          {item.status}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 mt-1">{item.customer_name || 'Customer'}</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                        <Phone size={11} /> {item.customer_phone || '+971 50 000 0000'}
                      </p>
                    </div>
                    <span className="font-bold text-xs text-emerald-600">{currency} {parseFloat(item.total_amount || 0).toFixed(2)}</span>
                  </div>

                  <div className="mt-3 pt-3 border-t dark:border-slate-700 flex justify-between items-center text-xs">
                    <span className="text-[10px] text-slate-400 font-mono">{item.shipping_address || 'Dubai, UAE'}</span>
                    <div className="flex gap-1.5">
                      {!isDelivered(getStatus(item)) && (
                        <button onClick={(e) => { e.stopPropagation(); updateStatus(item.id, 'delivered'); }} className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-[11px] font-bold hover:bg-emerald-600 hover:text-white transition cursor-pointer">Delivered</button>
                      )}
                      <button onClick={(e) => { e.stopPropagation(); updateStatus(item.id, 'cancelled'); }} className="px-2.5 py-1 bg-rose-50 text-rose-700 rounded-lg text-[11px] font-bold hover:bg-rose-600 hover:text-white transition cursor-pointer">Cancel</button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Selected Delivery Detail */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between">
          {selectedDelivery ? (
            <div className="space-y-4">
              <div className="flex justify-between items-start border-b pb-4 dark:border-slate-700">
                <div>
                  <h3 className="font-bold text-base text-emerald-600 font-mono">{selectedDelivery.invoice_number}</h3>
                  <p className="text-[11px] text-slate-400">Placed: {selectedDelivery.created_at ? new Date(selectedDelivery.created_at).toLocaleString() : 'N/A'}</p>
                </div>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-bold uppercase">{selectedDelivery.status}</span>
              </div>

              {/* Customer & Route Card */}
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
                <p className="font-bold text-slate-400 uppercase text-[10px]">Customer & Route</p>
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{selectedDelivery.customer_name || 'Customer'}</h4>
                <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"><Phone size={13} className="text-emerald-600" /> {selectedDelivery.customer_phone || '+971 50 111 2222'}</p>
                <p className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200"><MapPin size={13} className="text-emerald-600" /> {selectedDelivery.shipping_address || 'Dubai Marina, UAE'}</p>
                
                <div className="flex gap-2 pt-2">
                  <button onClick={() => window.open(`https://wa.me/${selectedDelivery.customer_phone}`)} className="flex-1 bg-emerald-50 text-emerald-700 border border-emerald-200 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 text-[11px] cursor-pointer"><MessageSquare size={13} /> WhatsApp</button>
                  <button onClick={() => window.open(`tel:${selectedDelivery.customer_phone}`)} className="flex-1 border py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><Phone size={13} /> Call</button>
                </div>
              </div>

              {/* Rider Actions Big Buttons */}
              <div className="space-y-2">
                <p className="font-bold text-slate-400 uppercase text-[10px]">Rider Actions</p>
                <button 
                  type="button"
                  onClick={() => updateStatus(selectedDelivery.id, 'delivered')}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white p-3.5 rounded-xl font-bold flex flex-col items-center justify-center shadow-xs cursor-pointer transition">
                  <span className="flex items-center gap-1.5 text-sm"><CheckCircle2 size={18} /> MARK DELIVERED</span>
                  <span className="text-[10px] font-normal opacity-90 mt-0.5">Customer received the order</span>
                </button>
                <button 
                  type="button"
                  onClick={() => updateStatus(selectedDelivery.id, 'cancelled')}
                  className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 p-3 rounded-xl font-bold flex flex-col items-center justify-center cursor-pointer transition">
                  <span className="flex items-center gap-1.5 text-xs"><XCircle size={16} /> CANCEL & RESTOCK</span>
                  <span className="text-[10px] font-normal opacity-80 mt-0.5">Could not deliver - return to shop</span>
                </button>
              </div>

            </div>
          ) : (
            <div className="text-center py-32 text-slate-400">
              <Truck size={36} className="mx-auto mb-2 opacity-30 text-emerald-600" />
              <p className="text-xs font-semibold">Select a delivery order from the left list</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}