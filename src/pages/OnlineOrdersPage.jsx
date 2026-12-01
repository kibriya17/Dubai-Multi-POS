import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Truck, Search, CheckCircle2, Clock, XCircle, ShoppingBag, Phone, MapPin, Tag, RefreshCw 
} from 'lucide-react';

export default function OnlineOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

  const fetchOnlineOrders = () => {
    setLoading(true);
    setErrorMessage('');
    
    API.get('/online-orders')
      .then(res => {
        setLoading(false);

        let dataList = [];
        if (Array.isArray(res.data)) {
          dataList = res.data;
        } else if (res.data && Array.isArray(res.data.data)) {
          dataList = res.data.data;
        }

        setOrders(dataList);
        if (dataList.length > 0) {
          setSelectedOrder(prev => {
            if (!prev) return dataList[0];
            const found = dataList.find(o => o.id === prev.id);
            return found || dataList[0];
          });
        }
      })
      .catch(err => {
        setLoading(false);
        setErrorMessage(err.response?.data?.message || err.message || 'Failed to connect to backend server');
      });
  };

  useEffect(() => {
    fetchOnlineOrders();
  }, []);

  const updateOrderStatus = (orderId, newStatus) => {
    setLoading(true);
    API.put(`/online-orders/${orderId}/status`, { status: newStatus })
      .then((res) => {
        setLoading(false);
        fetchOnlineOrders();
        if (res.data && res.data.data) {
          setSelectedOrder(res.data.data);
        }
      })
      .catch(err => {
        setLoading(false);
        alert('Status update error: ' + (err.response?.data?.message || err.message));
      });
  };

  const getStatus = (order) => {
    if (!order || !order.status) return 'online_pending';
    return String(order.status).toLowerCase();
  };

  const isPending = (s) => ['online_pending', 'pending'].includes(s);
  const isDelivered = (s) => ['delivered', 'completed'].includes(s);
  const isApproved = (s) => ['approved', 'approve_paid', 'paid', 'processing', 'dispatched'].includes(s);
  const isCancelled = (s) => ['cancelled', 'canceled'].includes(s);

  const pendingCount = orders.filter(o => isPending(getStatus(o))).length;
  const deliveredCount = orders.filter(o => isDelivered(getStatus(o))).length;
  const approvedCount = orders.filter(o => isApproved(getStatus(o))).length;
  const cancelledCount = orders.filter(o => isCancelled(getStatus(o))).length;

  const awaitingValue = orders.filter(o => isPending(getStatus(o))).reduce((a, c) => a + parseFloat(c.total_amount || 0), 0);
  const approvedRevenue = orders.filter(o => isApproved(getStatus(o)) || isDelivered(getStatus(o))).reduce((a, c) => a + parseFloat(c.total_amount || 0), 0);

  const filteredOrders = orders.filter(o => {
    const inv = (o.invoice_number || o.custom_invoice_number || '').toLowerCase();
    const cust = (o.customer_name || '').toLowerCase();
    const phone = (o.customer_phone || '').toLowerCase();
    const q = searchQuery.toLowerCase();

    const matchesSearch = inv.includes(q) || cust.includes(q) || phone.includes(q);
    if (!matchesSearch) return false;

    const st = getStatus(o);
    if (activeTab === 'Pending') return isPending(st);
    if (activeTab === 'Approved') return isApproved(st);
    if (activeTab === 'Delivered') return isDelivered(st);
    if (activeTab === 'Cancelled') return isCancelled(st);
    
    return true;
  });

  return (
    <div className="space-y-6 pb-8 font-sans">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-purple-50 dark:bg-slate-700 p-2.5 rounded-xl text-purple-600">
            <Truck size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Online Orders Queue</h2>
            <p className="text-[11px] text-slate-400">Manage online orders queue, delivery tracking, and approvals</p>
          </div>
        </div>
        <button 
          onClick={fetchOnlineOrders} 
          className="text-xs font-bold text-purple-600 bg-purple-50 hover:bg-purple-100 dark:bg-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-bold">
          API Error: {errorMessage}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-6 gap-3">
        <div onClick={() => setActiveTab('Pending')} className={`p-3.5 rounded-2xl border cursor-pointer transition ${activeTab === 'Pending' ? 'bg-amber-50 border-amber-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
          <p className="text-[10px] font-bold text-amber-600 uppercase">Pending</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{pendingCount}</h3>
        </div>
        <div onClick={() => setActiveTab('Approved')} className={`p-3.5 rounded-2xl border cursor-pointer transition ${activeTab === 'Approved' ? 'bg-purple-50 border-purple-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
          <p className="text-[10px] font-bold text-purple-600 uppercase">Approved</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{approvedCount}</h3>
        </div>
        <div onClick={() => setActiveTab('Delivered')} className={`p-3.5 rounded-2xl border cursor-pointer transition ${activeTab === 'Delivered' ? 'bg-emerald-50 border-emerald-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
          <p className="text-[10px] font-bold text-emerald-600 uppercase">Delivered</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{deliveredCount}</h3>
        </div>
        <div onClick={() => setActiveTab('Cancelled')} className={`p-3.5 rounded-2xl border cursor-pointer transition ${activeTab === 'Cancelled' ? 'bg-rose-50 border-rose-300' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'}`}>
          <p className="text-[10px] font-bold text-rose-600 uppercase">Cancelled</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{cancelledCount}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Awaiting Value</p>
          <h3 className="text-xs font-bold mt-1 text-amber-600">{currency} {awaitingValue.toFixed(2)}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
          <p className="text-[10px] font-bold text-slate-400 uppercase">Approved Rev.</p>
          <h3 className="text-xs font-bold mt-1 text-emerald-600">{currency} {approvedRevenue.toFixed(2)}</h3>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b dark:border-slate-700 pb-2">
        {['All', 'Pending', 'Approved', 'Delivered', 'Cancelled'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${activeTab === tab ? 'bg-purple-600 text-white shadow-xs' : 'bg-white dark:bg-slate-800 border text-slate-600 dark:border-slate-700 hover:bg-slate-100'}`}
          >
            {tab} ({tab === 'All' ? orders.length : orders.filter(o => {
              const st = getStatus(o);
              return tab === 'Pending' ? isPending(st) : tab === 'Approved' ? isApproved(st) : tab === 'Delivered' ? isDelivered(st) : isCancelled(st);
            }).length})
          </button>
        ))}
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-2 gap-6">
        
        {/* Left: Orders List */}
        <div className="space-y-4">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-3 text-slate-400" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order #, customer, phone..." 
              className="w-full pl-10 pr-3 py-2 border rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 focus:outline-none" 
            />
          </div>

          <div className="space-y-3 max-h-[calc(100vh-340px)] overflow-y-auto pr-1">
            {filteredOrders.length === 0 ? (
              <div className="text-center py-20 text-slate-400 bg-white dark:bg-slate-800 border border-dashed rounded-2xl dark:border-slate-700">
                <ShoppingBag size={36} className="mx-auto mb-2 opacity-30 text-purple-600" />
                <p className="text-xs font-bold">No orders found in this view</p>
              </div>
            ) : (
              filteredOrders.map(order => (
                <div 
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className={`p-4 rounded-2xl border cursor-pointer transition bg-white dark:bg-slate-800 ${selectedOrder?.id === order.id ? 'border-purple-600 ring-2 ring-purple-500/20 shadow-md' : 'border-slate-200 dark:border-slate-700'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-purple-600 font-mono">{order.invoice_number || order.custom_invoice_number || `ORD-${order.id}`}</span>
                        <span className={`text-[9px] px-2 py-0.5 rounded-md font-bold uppercase ${isDelivered(getStatus(order)) ? 'bg-emerald-50 text-emerald-700' : isCancelled(getStatus(order)) ? 'bg-rose-50 text-rose-700' : isApproved(getStatus(order)) ? 'bg-purple-50 text-purple-700' : 'bg-amber-50 text-amber-700'}`}>
                          {getStatus(order)}
                        </span>
                      </div>
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 mt-1">{order.customer_name || 'Walk-in Customer'}</h4>
                      <div className="text-[11px] text-slate-400 mt-1 space-y-0.5">
                        <p className="flex items-center gap-1.5"><Phone size={12} /> {order.customer_phone || order.phone || '+971 50 000 0000'}</p>
                        <p className="flex items-center gap-1.5"><MapPin size={12} /> {order.shipping_address || order.address || 'Dubai, UAE'}</p>
                      </div>
                    </div>
                    <span className="font-extrabold text-xs text-emerald-600">{currency} {parseFloat(order.total_amount || 0).toFixed(2)}</span>
                  </div>

                  <div className="mt-3 pt-3 border-t dark:border-slate-700 flex justify-between items-center text-[11px]">
                    <span className="text-slate-400 font-mono text-[10px]">{order.created_at ? new Date(order.created_at).toLocaleString() : 'Recent'}</span>
                    <div className="flex gap-1.5">
                      {isPending(getStatus(order)) && (
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'approved'); }}
                          className="px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg font-bold hover:bg-purple-600 hover:text-white transition cursor-pointer">
                          Approve
                        </button>
                      )}
                      {!isDelivered(getStatus(order)) && !isCancelled(getStatus(order)) && (
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id, 'delivered'); }}
                          className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-bold hover:bg-emerald-600 hover:text-white transition cursor-pointer">
                          Deliver
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Selected Order Detail */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          {selectedOrder ? (
            <div className="space-y-4">
              <div className="flex justify-between items-start border-b pb-4 dark:border-slate-700">
                <div>
                  <h3 className="font-extrabold text-base text-purple-600 font-mono">{selectedOrder.invoice_number || selectedOrder.custom_invoice_number || `ORD-${selectedOrder.id}`}</h3>
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{selectedOrder.customer_name || 'Walk-in Customer'}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">Placed: {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString() : 'N/A'}</p>
                </div>
                <div className="text-right">
                  <h3 className="font-extrabold text-lg text-emerald-600">{currency} {parseFloat(selectedOrder.total_amount || 0).toFixed(2)}</h3>
                  <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${isDelivered(getStatus(selectedOrder)) ? 'bg-emerald-50 text-emerald-700' : isCancelled(getStatus(selectedOrder)) ? 'bg-rose-50 text-rose-700' : isApproved(getStatus(selectedOrder)) ? 'bg-purple-50 text-purple-700' : 'bg-amber-50 text-amber-700'}`}>
                    {getStatus(selectedOrder)}
                  </span>
                </div>
              </div>

              {/* Delivery Info */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5 text-xs">
                <p className="font-bold text-slate-400 uppercase text-[10px]">Delivery Information</p>
                <p className="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200"><Phone size={13} className="text-purple-600" /> {selectedOrder.customer_phone || selectedOrder.phone || '+971 50 111 2222'}</p>
                <p className="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-200"><MapPin size={13} className="text-purple-600" /> {selectedOrder.shipping_address || selectedOrder.address || 'Dubai Marina, UAE'}</p>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <p className="font-bold text-slate-400 uppercase text-[10px]">Ordered Items ({selectedOrder.items?.length || 0})</p>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">{item.product_name || item.product?.name || 'Product Item'}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">Qty: {item.quantity || item.qty || 1} x {currency} {parseFloat(item.unit_price || item.price || 0).toFixed(2)}</p>
                        </div>
                        <span className="font-extrabold text-emerald-600">{currency} {parseFloat(item.total || ((item.unit_price || item.price || 0) * (item.quantity || item.qty || 1))).toFixed(2)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-slate-400 text-xs">No items details found for this order</div>
                  )}
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="pt-4 border-t dark:border-slate-700 flex gap-2">
                {isPending(getStatus(selectedOrder)) && (
                  <button 
                    type="button"
                    onClick={() => updateOrderStatus(selectedOrder.id, 'approved')}
                    className="flex-1 bg-purple-600 text-white py-2.5 rounded-xl font-bold hover:bg-purple-700 transition text-xs shadow-xs cursor-pointer">
                    Approve Order
                  </button>
                )}

                {!isDelivered(getStatus(selectedOrder)) && !isCancelled(getStatus(selectedOrder)) && (
                  <button 
                    type="button"
                    onClick={() => updateOrderStatus(selectedOrder.id, 'delivered')}
                    className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl font-bold hover:bg-emerald-700 transition text-xs shadow-xs cursor-pointer">
                    Mark Delivered
                  </button>
                )}

                {isDelivered(getStatus(selectedOrder)) && (
                  <div className="flex-1 bg-emerald-50 text-emerald-700 border border-emerald-200 py-2.5 rounded-xl font-bold text-center text-xs flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={14} /> Order Delivered
                  </div>
                )}

                {!isCancelled(getStatus(selectedOrder)) && !isDelivered(getStatus(selectedOrder)) && (
                  <button 
                    type="button"
                    onClick={() => updateOrderStatus(selectedOrder.id, 'cancelled')}
                    className="px-4 bg-rose-50 text-rose-600 hover:bg-rose-100 py-2.5 rounded-xl font-bold transition text-xs border border-rose-200 cursor-pointer">
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-32 text-slate-400">
              <Truck size={36} className="mx-auto mb-2 opacity-30 text-purple-600" />
              <p className="text-xs font-semibold">Select an online order from the left list to view details</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}