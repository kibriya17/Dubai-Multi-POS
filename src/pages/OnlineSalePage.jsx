import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Globe, Search, Plus, Minus, ShoppingBag, Truck, CheckCircle2, Tag, 
  ChevronDown, Image as ImageIcon 
} from 'lucide-react';

export default function OnlineSalePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [includeVat, setIncludeVat] = useState(true);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Global Currency State synced with Settings & localStorage
  const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'AED');

  // Delivery & Customer Details
  const [customerDetails, setCustomerDetails] = useState({
    name: '',
    phone: '',
    address: ''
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

  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.data?.data)) return res.data.data.data;
    if (Array.isArray(res.data?.products)) return res.data.products;
    if (Array.isArray(res.data?.categories)) return res.data.categories;
    return [];
  };

  const fetchProducts = () => {
    API.get('/products')
      .then(res => {
        const list = extractArray(res);
        setProducts(list);
      })
      .catch(err => {
        console.error('Error fetching products:', err);
        setProducts([]);
      });
  };

  const fetchCategories = () => {
    API.get('/categories')
      .then(res => {
        const list = extractArray(res);
        setCategories(list);
      })
      .catch(err => console.error('Error fetching categories:', err));
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const addToCart = (product) => {
    if (product.stock !== undefined && product.stock <= 0) {
      alert('Product out of stock!');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (product.stock !== undefined && existing.qty >= product.stock) {
          alert(`Stock limit reached! Max available: ${product.stock}`);
          return prev;
        }
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const product = products.find(p => p.id === id);
        const newQty = item.qty + delta;
        if (product && product.stock !== undefined && newQty > product.stock) {
          alert(`Stock limit reached! Max available: ${product.stock}`);
          return item;
        }
        return newQty > 0 ? { ...item, qty: newQty } : null;
      }
      return item;
    }).filter(Boolean));
  };

  const subtotal = cart.reduce((acc, item) => acc + (parseFloat(item.price || 0) * item.qty), 0);
  const vat = includeVat ? subtotal * 0.05 : 0; // 5% VAT
  const total = subtotal + vat;

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Please add at least one item to cart');
      return;
    }
    if (!customerDetails.name.trim() || !customerDetails.phone.trim()) {
      alert('Please provide Customer Name and Phone Number');
      return;
    }

    setLoading(true);

    const payload = {
      items: cart.map(item => ({ id: item.id, qty: item.qty, price: item.price, product_name: item.name })),
      payment_method: paymentMethod,
      subtotal: subtotal,
      vat_amount: vat,
      total_amount: total,
      customer_name: customerDetails.name,
      customer_phone: customerDetails.phone,
      shipping_address: customerDetails.address,
      order_type: 'online'
    };

    API.post('/online-sales', payload)
      .then(() => {
        setLoading(false);
        setSuccessMsg('Online order placed successfully & added to queue!');
        setCart([]);
        setCustomerDetails({ name: '', phone: '', address: '' });
        fetchProducts();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to place order');
      });
  };

  const filteredProducts = products.filter(p => {
    const pName = p.name ? p.name.toLowerCase() : '';
    const pSku = p.sku ? p.sku.toLowerCase() : '';
    const pBarcode = p.barcode ? p.barcode.toLowerCase() : '';
    const query = searchQuery.toLowerCase();

    const matchesSearch = pName.includes(query) || pSku.includes(query) || pBarcode.includes(query);
    const matchesCat = selectedCategory === 'All Categories' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-4 pb-8 font-sans">
      
      {/* Top Header Card */}
      <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-purple-50 dark:bg-slate-700 p-2.5 rounded-xl text-purple-600 border border-purple-100 dark:border-slate-600">
            <Globe size={20} />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Online Sales Order</h2>
            <p className="text-[10px] text-slate-400">Build order, record delivery details, and submit to online orders queue</p>
          </div>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 px-3 py-1 rounded-xl">
          Online Channel
        </span>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {/* Main Grid: Left Order Summary & Right Product Catalog */}
      <div className="grid grid-cols-3 gap-6">
        
        {/* Left Column: Order Summary & Customer Info */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between space-y-4 h-[calc(100vh-170px)] overflow-hidden">
          
          <div className="flex flex-col h-full justify-between">
            <div>
              <div className="border-b pb-2.5 dark:border-slate-700 flex justify-between items-center">
                <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-100">Order Summary</h3>
                <span className="text-xs font-bold text-purple-600 bg-purple-50 dark:bg-slate-700 px-2.5 py-0.5 rounded-md">
                  {cart.reduce((a, c) => a + c.qty, 0)} items
                </span>
              </div>

              {/* Cart Items List */}
              <div className="space-y-2 my-3 max-h-48 overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 border border-dashed rounded-xl bg-slate-50/50 dark:bg-slate-900/50">
                    <ShoppingBag size={28} className="mx-auto mb-2 opacity-30 text-purple-600" />
                    <p className="text-xs font-bold">No items in order</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Select products from catalog →</p>
                  </div>
                ) : (
                  cart.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-2 rounded-xl border bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-xs">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100 line-clamp-1">{item.name}</p>
                        <p className="text-[10px] text-purple-600 font-bold">{currency} {parseFloat(item.price || 0).toFixed(2)} x {item.qty}</p>
                      </div>
                      <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                        <button type="button" onClick={() => updateQty(item.id, -1)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 cursor-pointer"><Minus size={12} /></button>
                        <span className="font-bold w-4 text-center">{item.qty}</span>
                        <button type="button" onClick={() => updateQty(item.id, 1)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 cursor-pointer"><Plus size={12} /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Customer & Delivery Details Form */}
              <div className="space-y-2 pt-2 border-t dark:border-slate-700 text-xs">
                <p className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">Customer & Delivery Info</p>
                <input 
                  type="text" 
                  placeholder="Customer Name *" 
                  required
                  value={customerDetails.name} 
                  onChange={e => setCustomerDetails({...customerDetails, name: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-bold focus:outline-none focus:ring-1 focus:ring-purple-500" 
                />
                <input 
                  type="text" 
                  placeholder="Phone Number *" 
                  required
                  value={customerDetails.phone} 
                  onChange={e => setCustomerDetails({...customerDetails, phone: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-bold focus:outline-none focus:ring-1 focus:ring-purple-500" 
                />
                <input 
                  type="text" 
                  placeholder="Shipping Address" 
                  value={customerDetails.address} 
                  onChange={e => setCustomerDetails({...customerDetails, address: e.target.value})} 
                  className="w-full px-3 py-2 border rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 font-bold focus:outline-none focus:ring-1 focus:ring-purple-500" 
                />
              </div>
            </div>

            {/* Totals & Checkout */}
            <form onSubmit={handlePlaceOrder} className="border-t pt-3 space-y-2 dark:border-slate-700 text-xs mt-3">
              <div className="flex justify-between text-slate-500 font-medium">
                <span>Subtotal</span> 
                <span className="font-bold text-slate-800 dark:text-slate-100">{currency} {subtotal.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between items-center text-slate-500 font-medium">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={includeVat} onChange={(e) => setIncludeVat(e.target.checked)} className="rounded text-purple-600 accent-purple-600" />
                  <span>VAT (5%)</span>
                </label>
                <span className="font-bold text-slate-800 dark:text-slate-100">{currency} {vat.toFixed(2)}</span>
              </div>

              <div className="flex justify-between font-bold text-sm border-t pt-2 dark:border-slate-700 text-slate-800 dark:text-slate-100">
                <span>Order Total</span> 
                <span className="text-purple-600 text-base">{currency} {total.toFixed(2)}</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {['Cash on Delivery', 'Card'].map(method => (
                  <button 
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-1.5 rounded-xl font-bold text-[10px] uppercase border transition cursor-pointer ${paymentMethod === method ? 'bg-purple-600 text-white border-purple-600 shadow-2xs' : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              <button 
                type="submit"
                disabled={cart.length === 0 || loading} 
                className="w-full mt-2 bg-purple-600 text-white py-2.5 rounded-xl font-bold hover:bg-purple-700 disabled:opacity-50 transition flex items-center justify-center gap-2 shadow-xs text-xs cursor-pointer">
                <Truck size={16} /> {loading ? 'Placing Order...' : `PLACE ORDER - ${currency} ${total.toFixed(2)}`}
              </button>
            </form>

          </div>

        </div>

        {/* Right Column: Product Catalog Grid (POS Style) */}
        <div className="col-span-2 space-y-3 h-[calc(100vh-170px)] flex flex-col justify-between">
          
          {/* Filters Bar: Category & Search */}
          <div className="flex gap-3">
            <div className="relative w-56">
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full appearance-none px-3.5 py-2 border rounded-xl text-xs bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none cursor-pointer shadow-2xs">
                <option value="All Categories">All Categories ({products.length})</option>
                {categories.map(cat => (
                  <option key={cat.id || cat.name} value={cat.name}>{cat.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3.5 top-3 text-slate-400 pointer-events-none" />
            </div>

            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-2.5 text-slate-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, SKU, IMEI, or barcode from database..." 
                className="w-full pl-10 pr-3.5 py-2 border rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-2xs" 
              />
            </div>
          </div>

          {/* POS Style Compact Product Cards Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-12 text-slate-400 border border-dashed rounded-2xl bg-white dark:bg-slate-800 dark:border-slate-700">
                <Tag size={32} className="mb-2 text-purple-600 opacity-60" />
                <p className="text-xs font-bold">No products found in database</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {filteredProducts.map(p => (
                  <div 
                    key={p.id} 
                    onClick={() => addToCart(p)} 
                    className={`p-3 rounded-2xl border cursor-pointer hover:border-purple-500 hover:shadow-md transition-all duration-150 flex flex-col justify-between bg-white dark:bg-slate-800 group ${p.stock !== undefined && p.stock <= 0 ? 'opacity-50 pointer-events-none border-rose-200' : 'border-slate-200 dark:border-slate-700'}`}>
                    
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[9px] uppercase font-bold text-purple-600 tracking-wider bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-md">
                          {p.category || 'General'}
                        </span>
                        {p.stock !== undefined && (
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${p.stock > 5 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                            {p.stock > 0 ? `${p.stock} in stock` : 'Out'}
                          </span>
                        )}
                      </div>

                      <div className="w-full h-28 bg-slate-50 dark:bg-slate-900 rounded-xl mb-2 flex items-center justify-center overflow-hidden border border-slate-100 dark:border-slate-700">
                        {p.image ? (
                          <img src={`http://127.0.0.1:8000/${p.image}`} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                        ) : (
                          <ImageIcon size={28} className="text-slate-300 dark:text-slate-600" />
                        )}
                      </div>

                      <p className="font-bold text-xs text-slate-800 dark:text-slate-100 line-clamp-1">{p.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">SKU: {p.sku || 'N/A'}</p>
                    </div>

                    <div className="mt-2 pt-2 flex justify-between items-center border-t border-slate-100 dark:border-slate-700">
                      <span className="text-purple-600 font-extrabold text-xs">{currency} {parseFloat(p.price || 0).toFixed(2)}</span>
                      <button type="button" className="bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white p-1 rounded-lg transition">
                        <Plus size={14} />
                      </button>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}