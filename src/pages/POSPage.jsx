import React, { useState, useEffect, useRef } from 'react';
import API from '../services/api';
import { 
  ShoppingCart, Search, Plus, Minus, Printer, RotateCcw, RefreshCw, 
  Store, History, X, CheckCircle2, Tag, ChevronDown, UserPlus, 
  Image as ImageIcon, Save, Building2, Camera
} from 'lucide-react';

export default function POSPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([{ id: 0, name: 'Walk-in Customer' }]);
  const [selectedCustomer, setSelectedCustomer] = useState('Walk-in Customer');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  
  // Payment Amounts Breakdown
  const [cashAmount, setCashAmount] = useState(0);
  const [cardAmount, setCardAmount] = useState(0);
  const [creditAmount, setCreditAmount] = useState(0);

  const [vatPercent, setVatPercent] = useState(5); // Editable VAT Percent
  const [discountPercent, setDiscountPercent] = useState(0);
  const [useCustomOrder, setUseCustomOrder] = useState(false);
  const [customOrderNo, setCustomOrderNo] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'AED');

  // Modals
  const [activeModal, setActiveModal] = useState(null); 
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [foundInvoice, setFoundInvoice] = useState(null);
  const [searchError, setSearchError] = useState('');

  // Return & Replace Quantity Trackers
  const [returnQtys, setReturnQtys] = useState({});

  // Customer Form
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', trn: '', opening_debit: 0 });

  // Other Store / Branch State
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [branchProducts, setBranchProducts] = useState([]);
  const [selectedBranchProduct, setSelectedBranchProduct] = useState('');
  const [externalItem, setExternalItem] = useState({
    product_name: '', qty: 1, purchase_cost: 0, sell_price: 0
  });

  // Camera Barcode Scanner State
  const [scannerInput, setScannerInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);

  const stopLiveCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const handleBarcodeScanned = (code) => {
    if (!code) return;
    const scannedCode = code.trim().toLowerCase();
    const foundProd = products.find(p => 
      (p.barcode && p.barcode.toLowerCase() === scannedCode) ||
      (p.sku && p.sku.toLowerCase() === scannedCode) ||
      (p.name && p.name.toLowerCase().includes(scannedCode))
    );

    if (foundProd) {
      addToCart(foundProd);
      setSuccessMessage(`Product added via scanner: ${foundProd.name}`);
      setTimeout(() => setSuccessMessage(''), 2500);
    } else {
      alert(`Product with barcode/SKU "${code}" not found in database!`);
    }
  };

  const startLiveCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Camera API is not supported in this browser or requires HTTPS / localhost.');
      return;
    }

    stopLiveCamera();

    try {
      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      if ('BarcodeDetector' in window) {
        try {
          const detector = new window.BarcodeDetector({
            formats: ['code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code', 'data_matrix']
          });

          scanIntervalRef.current = setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                const rawVal = barcodes[0].rawValue;
                setScannerInput(rawVal);
                stopLiveCamera();
                handleBarcodeScanned(rawVal);
                setScannerInput('');
                setActiveModal(null);
              }
            } catch {
              // Ignore single frame detection miss
            }
          }, 350);
        } catch {
          // Fallback to manual/scanner input if BarcodeDetector init fails
        }
      }
    } catch (err) {
      setCameraError(err?.message || 'Camera permission denied or no camera device found.');
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (activeModal !== 'camera_scanner') {
      stopLiveCamera();
      setCameraError('');
    }
    return () => {
      stopLiveCamera();
    };
  }, [activeModal]);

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

  // Safe Helper to extract Array
  const extractArray = (res) => {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.data?.data)) return res.data.data.data;
    if (Array.isArray(res.data?.branches)) return res.data.branches;
    if (Array.isArray(res.branches)) return res.branches;
    if (Array.isArray(res.data?.sales)) return res.data.sales;
    if (Array.isArray(res.data?.products)) return res.data.products;
    if (Array.isArray(res.data?.customers)) return res.data.customers;
    return [];
  };

  // Fetch Main Products
  const fetchProducts = () => {
    API.get('/products')
      .then(res => setProducts(extractArray(res)))
      .catch(() => setProducts([]));
  };

  // Fetch Categories
  const fetchCategories = () => {
    API.get('/categories')
      .then(res => setCategories(extractArray(res)))
      .catch(err => console.error(err));
  };

  // Fetch Customers
  const fetchCustomers = () => {
    API.get('/customers')
      .then(res => {
        const list = extractArray(res);
        setCustomers([{ id: 0, name: 'Walk-in Customer' }, ...list]);
      })
      .catch(err => console.error(err));
  };

  // Fetch Branches
  const fetchBranches = () => {
    API.get('/branches')
      .then(res => {
        let list = extractArray(res);
        if (list.length > 0) {
          setBranches(list);
          setSelectedBranch(list[0].id || list[0].name);
        } else {
          API.get('/stores')
            .then(resStore => {
              let storeList = extractArray(resStore);
              if (storeList.length > 0) {
                setBranches(storeList);
                setSelectedBranch(storeList[0].id || storeList[0].name);
              } else setBranches([]);
            })
            .catch(() => setBranches([]));
        }
      })
      .catch(() => setBranches([]));
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchCustomers();
    fetchBranches();
  }, []);

  useEffect(() => {
    if (!selectedBranch) return;
    API.get(`/branches/${selectedBranch}/products`)
      .then(res => {
        let list = extractArray(res);
        if (list.length > 0) setBranchProducts(list);
        else return API.get(`/products?branch_id=${selectedBranch}`).then(res2 => extractArray(res2));
      })
      .then(list => {
        if (Array.isArray(list) && list.length > 0) {
          setBranchProducts(list);
        } else {
          const filtered = products.filter(p => p.branch_id == selectedBranch || p.store_id == selectedBranch);
          setBranchProducts(filtered.length > 0 ? filtered : products);
        }
      })
      .catch(() => {
        const filtered = products.filter(p => p.branch_id == selectedBranch || p.store_id == selectedBranch);
        setBranchProducts(filtered.length > 0 ? filtered : products);
      });
  }, [selectedBranch, products]);

  const fetchLastSale = () => {
    API.get('/sales')
      .then(res => {
        const list = extractArray(res);
        setFoundInvoice(list.length > 0 ? list[0] : null);
      })
      .catch(err => console.error(err));
  };

  const addToCart = (product) => {
    if (product.stock <= 0) {
      alert('Product out of stock!');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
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
        const newQty = item.qty + delta;
        if (newQty > item.stock) {
          alert(`Stock limit reached! Max available: ${item.stock}`);
          return prev;
        }
        return newQty > 0 ? { ...item, qty: newQty } : null;
      }
      return item;
    }).filter(Boolean));
  };

  // Pricing Calculations with Dynamic VAT Percent
  const subtotal = cart.reduce((acc, item) => acc + (parseFloat(item.price || 0) * item.qty), 0);
  const discountAmount = (subtotal * (parseFloat(discountPercent) || 0)) / 100;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const vat = discountedSubtotal * ((parseFloat(vatPercent) || 0) / 100);
  const total = discountedSubtotal + vat;

  const handleCashChange = (val) => {
    const cash = parseFloat(val) || 0;
    setCashAmount(val);
    if (paymentMethod === 'credit' || paymentMethod === 'multiple') {
      const card = parseFloat(cardAmount) || 0;
      const rem = Math.max(0, total - cash - card);
      setCreditAmount(rem.toFixed(2));
    }
  };

  const handleCardChange = (val) => {
    const card = parseFloat(val) || 0;
    setCardAmount(val);
    if (paymentMethod === 'credit' || paymentMethod === 'multiple') {
      const cash = parseFloat(cashAmount) || 0;
      const rem = Math.max(0, total - cash - card);
      setCreditAmount(rem.toFixed(2));
    }
  };

  useEffect(() => {
    if (paymentMethod === 'credit') {
      setCashAmount(0);
      setCardAmount(0);
      setCreditAmount(total.toFixed(2));
    } else if (paymentMethod === 'multiple') {
      const cash = parseFloat(cashAmount) || 0;
      const card = parseFloat(cardAmount) || 0;
      setCreditAmount(Math.max(0, total - cash - card).toFixed(2));
    } else {
      setCashAmount(paymentMethod === 'cash' ? total.toFixed(2) : 0);
      setCardAmount(paymentMethod === 'card' ? total.toFixed(2) : 0);
      setCreditAmount(0);
    }
  }, [total, paymentMethod]);

  const handleCompleteSale = () => {
    if (cart.length === 0) return;

    if (paymentMethod === 'multiple' || paymentMethod === 'credit') {
      const sum = (parseFloat(cashAmount || 0) + parseFloat(cardAmount || 0) + parseFloat(creditAmount || 0));
      if (Math.abs(sum - total) > 0.5) {
        alert(`Payment breakdown (${currency} ${sum.toFixed(2)}) must equal Total Bill (${currency} ${total.toFixed(2)})`);
        return;
      }
    }

    setLoading(true);

    const payload = {
      customer_name: selectedCustomer,
      items: cart.map(item => ({ id: item.id, qty: item.qty, price: item.price, product_name: item.name })),
      payment_method: paymentMethod.toLowerCase(),
      cash_amount: paymentMethod === 'cash' ? total : parseFloat(cashAmount || 0),
      card_amount: paymentMethod === 'card' ? total : parseFloat(cardAmount || 0),
      credit_amount: paymentMethod === 'credit' && cashAmount == 0 && cardAmount == 0 ? total : parseFloat(creditAmount || 0),
      subtotal: subtotal,
      discount_percentage: parseFloat(discountPercent || 0),
      discount_amount: discountAmount,
      vat_percentage: parseFloat(vatPercent || 0),
      vat_amount: vat,
      total_amount: total,
      custom_invoice_number: useCustomOrder ? customOrderNo : null
    };

    API.post('/sales', payload)
      .then(async res => {
        setLoading(false);
        setSuccessMessage('Sale completed successfully!');
        const savedData = res.data?.data || res.data;
        setFoundInvoice(savedData);
        setActiveModal('last_sale');

        if ((paymentMethod === 'credit' || parseFloat(creditAmount) > 0) && selectedCustomer !== 'Walk-in Customer') {
          const matchedCust = customers.find(c => c.name === selectedCustomer);
          if (matchedCust && matchedCust.id) {
            await API.post(`/customers/${matchedCust.id}/transactions`, {
              amount: parseFloat(creditAmount || total),
              type: 'debit'
            }).catch(() => {});
          }
        }

        setCart([]);
        setDiscountPercent(0);
        fetchProducts();
        setTimeout(() => setSuccessMessage(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Checkout failed');
      });
  };

  const handleSaveCustomerToDB = (e) => {
    e.preventDefault();
    if (!newCustomer.name) return;

    setLoading(true);
    API.post('/customers', newCustomer)
      .then(res => {
        setLoading(false);
        const created = res.data?.data || res.data;
        
        fetchCustomers();
        setSelectedCustomer(created.name);
        setActiveModal(null);
        setNewCustomer({ name: '', phone: '', trn: '', opening_debit: 0 });
        setSuccessMessage('New Customer saved to database successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      })
      .catch(err => {
        setLoading(false);
        alert('Failed to save customer: ' + (err.response?.data?.message || err.message));
      });
  };

  const handleSearchInvoice = (e) => {
    e.preventDefault();
    setSearchError('');
    const queryTerm = invoiceSearchQuery.trim();
    if (!queryTerm) {
      setSearchError('Kripya invoice number darj karein.');
      return;
    }

    setLoading(true);
    API.get('/sales')
      .then(res => {
        const list = extractArray(res);
        const q = queryTerm.toLowerCase();
        
        let matched = list.find(s => 
          (s.invoice_number && s.invoice_number.toLowerCase() === q) ||
          (s.custom_invoice_number && s.custom_invoice_number.toLowerCase() === q) ||
          (s.invoice_number && s.invoice_number.toLowerCase().includes(q)) ||
          (s.id && String(s.id) === q)
        );

        if (matched) {
          setLoading(false);
          setFoundInvoice(matched);
          initReturnQtys(matched);
        } else {
          API.get(`/sales/${encodeURIComponent(queryTerm)}`)
            .then(directRes => {
              setLoading(false);
              const singleData = directRes.data?.data || directRes.data;
              if (singleData && (singleData.invoice_number || singleData.id)) {
                setFoundInvoice(singleData);
                initReturnQtys(singleData);
              } else {
                setSearchError('Invoice database mein nahi mili.');
                setFoundInvoice(null);
              }
            })
            .catch(() => {
              setLoading(false);
              setSearchError('Invoice database mein nahi mili.');
              setFoundInvoice(null);
            });
        }
      })
      .catch(() => {
        setLoading(false);
        setSearchError('Database se invoice search karne mein error aaya.');
        setFoundInvoice(null);
      });
  };

  const initReturnQtys = (invoice) => {
    const qtys = {};
    if (invoice && invoice.items) {
      invoice.items.forEach(item => {
        qtys[item.id] = item.quantity || item.qty || 1;
      });
    }
    setReturnQtys(qtys);
  };

  const handleProcessReturnOrReplace = (isReplaceMode = false) => {
    if (!foundInvoice) return;

    const returnedItems = (foundInvoice.items || []).map(item => ({
      id: item.id,
      product_id: item.product_id,
      product_name: item.product_name || item.product?.name || item.name,
      qty: returnQtys[item.id] || 0,
      price: item.unit_price || item.price || 0
    })).filter(i => i.qty > 0);

    if (returnedItems.length === 0) {
      alert(`Please select at least 1 item quantity to ${isReplaceMode ? 'replace' : 'return'}.`);
      return;
    }

    setLoading(true);

    API.post('/sales/return', {
      invoice_id: foundInvoice.id,
      invoice_number: foundInvoice.invoice_number,
      items: returnedItems
    })
      .then(res => {
        setLoading(false);
        setSuccessMessage(`${isReplaceMode ? 'Replace' : 'Return'} processed & Stock restored!`);
        fetchProducts();

        if (isReplaceMode && res.data?.data) {
          setFoundInvoice(res.data.data);
          setActiveModal('last_sale');
        } else {
          setActiveModal(null);
        }
        setTimeout(() => setSuccessMessage(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to process return on backend');
      });
  };

  const handleOtherStoreSale = (shouldPrint = false) => {
    const prodName = externalItem.product_name || selectedBranchProduct;
    if (!prodName) {
      alert('Please select or enter a product name');
      return;
    }

    const priceVal = parseFloat(externalItem.sell_price) || 0;
    const qtyVal = parseInt(externalItem.qty) || 1;

    if (priceVal <= 0) {
      alert('Please enter a valid price for the product.');
      return;
    }

    setLoading(true);
    const selectedBranchObj = branches.find(b => b.id == selectedBranch || b.name == selectedBranch);
    const branchName = selectedBranchObj ? selectedBranchObj.name : (selectedBranch || 'Branch Store');
    const branchId = selectedBranchObj ? selectedBranchObj.id : selectedBranch;

    const matched = branchProducts.find(p => p.name === prodName) || products.find(p => p.name === prodName);
    const productId = matched ? matched.id : null;

    const subtotalVal = priceVal * qtyVal;
    const vatVal = subtotalVal * ((parseFloat(vatPercent) || 0) / 100);
    const totalVal = subtotalVal + vatVal;

    const payload = {
      customer_name: selectedCustomer,
      branch_id: branchId,
      branch_name: branchName,
      items: [{
        id: productId,
        product_id: productId,
        product_name: prodName,
        qty: qtyVal,
        quantity: qtyVal,
        price: priceVal,
        unit_price: priceVal
      }],
      payment_method: paymentMethod.toLowerCase(),
      cash_amount: paymentMethod === 'cash' ? totalVal : (paymentMethod === 'credit' ? 0 : parseFloat(cashAmount || 0)),
      card_amount: paymentMethod === 'card' ? totalVal : parseFloat(cardAmount || 0),
      credit_amount: paymentMethod === 'credit' ? totalVal : parseFloat(creditAmount || 0),
      subtotal: subtotalVal,
      vat_percentage: parseFloat(vatPercent || 0),
      vat_amount: vatVal,
      total_amount: totalVal
    };

    API.post('/sales', payload)
      .then(res => {
        setLoading(false);
        const savedData = res.data?.data || res.data || payload;
        setSuccessMessage(`Branch Sale recorded for ${branchName}!`);

        if (matched) {
          setBranchProducts(prev => prev.map(p => p.id === matched.id ? { ...p, stock: Math.max(0, (p.stock || 1) - qtyVal) } : p));
        }

        fetchProducts();

        if (shouldPrint) {
          setFoundInvoice(savedData);
          setActiveModal('last_sale');
        } else {
          setActiveModal(null);
        }

        setExternalItem({ product_name: '', qty: 1, purchase_cost: 0, sell_price: 0 });
        setSelectedBranchProduct('');
        setTimeout(() => setSuccessMessage(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to record branch sale');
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
    <div className="grid grid-cols-3 gap-6 h-[calc(100vh-80px)] pb-2 relative select-none font-sans bg-[#FDFBF7] dark:bg-slate-900 p-2 rounded-2xl">
      
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #thermal-receipt, #thermal-receipt * { visibility: visible; }
          #thermal-receipt {
            position: absolute; left: 0; top: 0; width: 80mm;
            background: #fff !important; color: #000 !important;
            font-family: 'Courier New', Courier, monospace !important;
            padding: 8px; font-size: 11px;
          }
        }
      `}</style>

      {/* LEFT SECTION */}
      <div className="col-span-2 flex flex-col space-y-3 h-full overflow-hidden">
        
        {/* Top Header Bar */}
        <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-50 dark:bg-slate-700/50 text-emerald-600 dark:text-emerald-400 rounded-xl border border-emerald-100 dark:border-slate-600/50">
              <ShoppingCart size={18} />
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">POS Terminal</h2>
              <p className="text-[10px] text-slate-400 font-mono">{new Date().toLocaleTimeString()} | UAE Standard</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button 
              type="button" 
              onClick={() => setActiveModal('camera_scanner')} 
              className="border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-emerald-500/20 font-bold transition cursor-pointer shadow-xs">
              <Camera size={14} /> Scan Barcode
            </button>
            <button 
              type="button" 
              onClick={() => { setActiveModal('return'); setFoundInvoice(null); setInvoiceSearchQuery(''); setSearchError(''); }} 
              className="border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-rose-500/10 hover:text-rose-600 font-bold transition cursor-pointer bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 shadow-xs">
              <RotateCcw size={14} className="text-rose-600 dark:text-rose-400" /> Return
            </button>
            <button 
              type="button" 
              onClick={() => { setActiveModal('replace'); setFoundInvoice(null); setInvoiceSearchQuery(''); setSearchError(''); }} 
              className="border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-indigo-500/10 hover:text-indigo-600 font-bold transition cursor-pointer bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 shadow-xs">
              <RefreshCw size={14} className="text-indigo-600 dark:text-indigo-400" /> Replace
            </button>
            <button 
              type="button" 
              onClick={() => setActiveModal('other_store')} 
              className="border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-amber-500/10 hover:text-amber-600 font-bold transition cursor-pointer bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 shadow-xs">
              <Store size={14} className="text-amber-600 dark:text-amber-400" /> Other Store
            </button>
            <button 
              type="button" 
              onClick={() => { setActiveModal('last_sale'); fetchLastSale(); }} 
              className="border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold transition cursor-pointer bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 shadow-xs">
              <History size={14} className="text-purple-600 dark:text-purple-400" /> Last Sale
            </button>
          </div>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-2.5 rounded-xl text-xs flex items-center gap-2 font-semibold shadow-xs">
            <CheckCircle2 size={16} /> {successMessage}
          </div>
        )}

        {/* Filters Bar */}
        <div className="flex gap-3">
          <div className="relative w-56">
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full appearance-none px-3.5 py-2 border rounded-xl text-xs bg-white dark:bg-slate-800/90 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none cursor-pointer shadow-xs">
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
              className="w-full pl-10 pr-3.5 py-2 border rounded-xl text-xs font-bold bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs" 
            />
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-12 text-slate-400 border border-dashed rounded-2xl bg-white dark:bg-slate-800/90 dark:border-slate-700/80">
              <Tag size={32} className="mb-2 text-emerald-600 dark:text-emerald-400 opacity-60" />
              <p className="text-xs font-bold">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {filteredProducts.map(p => (
                <div 
                  key={p.id} 
                  onClick={() => addToCart(p)} 
                  className={`p-3 rounded-2xl border cursor-pointer hover:border-emerald-500 hover:shadow-md transition-all duration-150 flex flex-col justify-between bg-white dark:bg-slate-800/90 backdrop-blur-md group ${p.stock <= 0 ? 'opacity-50 pointer-events-none border-rose-200 dark:border-rose-900/50' : 'border-slate-200/80 dark:border-slate-700/80'}`}>
                  
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[9px] uppercase font-bold text-purple-600 dark:text-purple-400 tracking-wider bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-md">{p.category || 'General'}</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${p.stock > 5 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'}`}>
                        {p.stock > 0 ? `${p.stock} in stock` : 'Out'}
                      </span>
                    </div>

                    <div className="w-full h-28 bg-slate-50 dark:bg-slate-900/50 rounded-xl mb-2 flex items-center justify-center overflow-hidden border border-slate-100 dark:border-slate-700/60">
                      {p.image ? (
                        <img src={`http://127.0.0.1:8000/${p.image}`} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                      ) : (
                        <ImageIcon size={28} className="text-slate-300 dark:text-slate-600" />
                      )}
                    </div>

                    <p className="font-bold text-xs text-slate-800 dark:text-slate-100 line-clamp-1">{p.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">SKU: {p.sku || 'N/A'}</p>
                  </div>

                  <div className="mt-2 pt-2 flex justify-between items-center border-t border-slate-100 dark:border-slate-700/80">
                    <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-xs">{currency} {parseFloat(p.price || 0).toFixed(2)}</span>
                    <button className="bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white p-1 rounded-lg transition">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* RIGHT CHECKOUT PANEL */}
      <div className="bg-white dark:bg-slate-800/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs flex flex-col justify-between h-full overflow-hidden">
        <div>
          <div className="flex justify-between items-center border-b pb-2 border-slate-200/80 dark:border-slate-700/80">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-100">-- RECEIPT --</h3>
            <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded font-bold">UAE Taxable</span>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[calc(100vh-440px)] my-2 pr-1">
            {cart.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <ShoppingCart size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-xs font-bold">Tap a product to add it</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex items-center justify-between p-2 rounded-xl border bg-slate-50/50 dark:bg-slate-900/50 border-slate-200/80 dark:border-slate-700/80 text-xs">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100 line-clamp-1">{item.name}</p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">{currency} {parseFloat(item.price || 0).toFixed(2)} x {item.qty}</p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                    <button onClick={() => updateQty(item.id, -1)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 cursor-pointer"><Minus size={12} /></button>
                    <span className="font-bold w-4 text-center text-slate-800 dark:text-slate-100">{item.qty}</span>
                    <button onClick={() => updateQty(item.id, 1)} className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300 cursor-pointer"><Plus size={12} /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Calculations */}
        <div className="border-t pt-2 space-y-1.5 border-slate-200/80 dark:border-slate-700/80 text-xs">
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">Customer</span>
              <button 
                type="button" 
                onClick={() => setActiveModal('add_customer')}
                className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer">
                <UserPlus size={12} /> + Add Customer
              </button>
            </div>
            <div className="relative">
              <select 
                value={selectedCustomer}
                onChange={e => setSelectedCustomer(e.target.value)}
                className="w-full appearance-none bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold px-3 py-1.5 rounded-xl focus:outline-none cursor-pointer">
                {customers.map((c, idx) => (
                  <option key={c.id || idx} value={c.name}>{c.phone ? `${c.name} (${c.phone})` : c.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-2 text-slate-400 pointer-events-none" />
            </div>
          </div>

          <div className="flex justify-between text-slate-500">
            <span>Subtotal</span>
            <span className="font-bold text-slate-800 dark:text-slate-100">{currency} {subtotal.toFixed(2)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <input 
                type="number" 
                min="0"
                max="100"
                value={vatPercent} 
                onChange={e => setVatPercent(e.target.value)} 
                placeholder="VAT %" 
                className="w-full bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500/20 pr-12" 
              />
              <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 font-bold">VAT%</span>
            </div>

            <div className="relative">
              <input 
                type="number" 
                min="0"
                max="100"
                value={discountPercent} 
                onChange={e => setDiscountPercent(e.target.value)} 
                placeholder="Discount %" 
                className="w-full bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500/20 pr-8" 
              />
              <span className="absolute right-2.5 top-1.5 text-xs text-slate-400 font-bold">Disc%</span>
            </div>
          </div>

          <div className="flex justify-between font-bold text-sm border-t pt-1 border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-100">
            <span>Total Due</span> 
            <span className="text-emerald-600 dark:text-emerald-400 text-base">{currency} {total.toFixed(2)}</span>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block mb-1">Payment Method</label>
            <div className="grid grid-cols-4 gap-1">
              {['cash', 'card', 'multiple', 'credit'].map(method => (
                <button 
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`py-1 rounded-lg font-bold text-[10px] uppercase border transition cursor-pointer ${paymentMethod === method ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {(paymentMethod === 'multiple' || paymentMethod === 'credit') && (
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1">
              <div className="flex justify-between items-center text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                <span>Payment Breakdown</span>
                <span>Auto-Remaining Credit</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="text-[9px] text-slate-500 block">Cash {currency}</label>
                  <input 
                    type="number" 
                    value={cashAmount} 
                    onChange={e => handleCashChange(e.target.value)} 
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-1 rounded text-xs font-bold text-emerald-600 dark:text-emerald-400 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 block">Card {currency}</label>
                  <input 
                    type="number" 
                    value={cardAmount} 
                    onChange={e => handleCardChange(e.target.value)} 
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-1.5 py-1 rounded text-xs font-bold text-indigo-600 dark:text-indigo-400 focus:outline-none" 
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 block">Credit {currency}</label>
                  <input 
                    type="number" 
                    readOnly
                    value={creditAmount} 
                    className="w-full bg-slate-100 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 px-1.5 py-1 rounded text-xs font-bold text-amber-600 dark:text-amber-400 focus:outline-none" 
                  />
                </div>
              </div>
            </div>
          )}

          <div className="bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 p-1.5 rounded-xl space-y-1">
            <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-slate-700 dark:text-slate-300">
              <input 
                type="checkbox" 
                checked={useCustomOrder} 
                onChange={e => setUseCustomOrder(e.target.checked)} 
                className="rounded text-emerald-600 accent-emerald-600" 
              />
              <span>Use custom order number</span>
            </label>
            {useCustomOrder && (
              <input 
                type="text" 
                value={customOrderNo} 
                onChange={e => setCustomOrderNo(e.target.value)} 
                placeholder="e.g. CS-9901" 
                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg text-xs font-bold focus:outline-none text-slate-800 dark:text-slate-100" 
              />
            )}
          </div>

          <button 
            disabled={cart.length === 0 || loading} 
            onClick={handleCompleteSale}
            className="w-full mt-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-xs text-xs cursor-pointer disabled:opacity-50">
            <Printer size={16} /> {loading ? 'Processing...' : `Complete Sale - ${currency} ${total.toFixed(2)}`}
          </button>
        </div>
      </div>

      {/* --- MODALS --- */}

      {/* 1. CAMERA BARCODE SCANNER MODAL WITH LIVE CAMERA FOR MOBILE & LAPTOP */}
      {activeModal === 'camera_scanner' && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden p-5 text-xs space-y-4">
            <div className="flex justify-between items-center border-b pb-3 dark:border-slate-700">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 uppercase flex items-center gap-1.5">
                <Camera size={16} className="text-emerald-600 dark:text-emerald-400" /> Mobile Camera Barcode Scanner
              </h3>
              <button onClick={() => { stopLiveCamera(); setActiveModal(null); }} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            <div className="text-center space-y-3">
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 space-y-2">
                {cameraActive ? (
                  <div className="space-y-2">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-52 object-cover rounded-xl bg-black border border-slate-300 dark:border-slate-700"
                    />
                    <button
                      type="button"
                      onClick={stopLiveCamera}
                      className="inline-block bg-rose-600 text-white px-4 py-1.5 rounded-xl font-bold cursor-pointer hover:bg-rose-700 transition shadow-xs"
                    >
                      Stop Camera
                    </button>
                  </div>
                ) : (
                  <>
                    <Camera size={40} className="mx-auto text-emerald-600 dark:text-emerald-400 animate-pulse" />
                    <p className="font-bold text-slate-700 dark:text-slate-200">Tap below to open camera (Mobile & Laptop)</p>
                    <button
                      type="button"
                      onClick={startLiveCamera}
                      className="inline-block bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold cursor-pointer hover:bg-emerald-700 transition shadow-xs"
                    >
                      📸 Open Camera
                    </button>
                  </>
                )}
                {cameraError && (
                  <p className="text-rose-600 dark:text-rose-400 font-semibold text-[11px]">{cameraError}</p>
                )}
              </div>

              <input 
                type="text" 
                autoFocus
                placeholder="Or scan/type barcode / SKU / product name..." 
                value={scannerInput}
                onChange={e => setScannerInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    handleBarcodeScanned(scannerInput);
                    setScannerInput('');
                    stopLiveCamera();
                    setActiveModal(null);
                  }
                }}
                className="w-full px-3 py-2.5 border rounded-xl font-bold bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-center text-slate-800 dark:text-slate-100" 
              />
              <button 
                type="button"
                onClick={() => {
                  handleBarcodeScanned(scannerInput);
                  setScannerInput('');
                  stopLiveCamera();
                  setActiveModal(null);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold transition cursor-pointer">
                Add Product to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. ADD CUSTOMER MODAL */}
      {activeModal === 'add_customer' && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 uppercase">Add New Customer</h3>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveCustomerToDB} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Customer Name *</label>
                <input 
                  type="text" 
                  required 
                  value={newCustomer.name} 
                  onChange={e => setNewCustomer({...newCustomer, name: e.target.value})} 
                  placeholder="e.g. Ahmed Ali" 
                  className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none" 
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Mobile / Phone</label>
                <input 
                  type="text" 
                  value={newCustomer.phone} 
                  onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})} 
                  placeholder="+971 50 123 4567" 
                  className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none" 
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">TRN / Tax Registration No</label>
                <input 
                  type="text" 
                  value={newCustomer.trn} 
                  onChange={e => setNewCustomer({...newCustomer, trn: e.target.value})} 
                  placeholder="100XXXXXXXXXXXX" 
                  className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none" 
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Opening Debit Balance (Udhar)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={newCustomer.opening_debit} 
                  onChange={e => setNewCustomer({...newCustomer, opening_debit: e.target.value})} 
                  placeholder="0.00" 
                  className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 focus:outline-none text-amber-600 dark:text-amber-400 font-bold" 
                />
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t dark:border-slate-700">
                <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold cursor-pointer">
                  {loading ? 'Saving...' : 'Save to Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. RETURN / REPLACE MODAL */}
      {(activeModal === 'return' || activeModal === 'replace') && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-xl rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 tracking-wider">Product {activeModal}</p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Find Invoice in Database</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              <form onSubmit={handleSearchInvoice} className="flex gap-2">
                <input 
                  type="text" 
                  value={invoiceSearchQuery} 
                  onChange={(e) => setInvoiceSearchQuery(e.target.value)} 
                  placeholder="Order number (e.g. CS-20261013-A6D4) or custom order #" 
                  className="flex-1 px-3 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 font-bold focus:outline-none text-slate-800 dark:text-slate-100" 
                />
                <button type="submit" disabled={loading} className="bg-emerald-600 text-white px-5 py-2 rounded-xl font-bold hover:bg-emerald-700 cursor-pointer">
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </form>
              {searchError && <p className="text-rose-600 font-semibold">{searchError}</p>}
              
              {foundInvoice && (
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border rounded-xl space-y-4 dark:border-slate-700">
                  <div className="flex justify-between font-bold border-b pb-2 dark:border-slate-700">
                    <div>
                      <p className="text-slate-800 dark:text-slate-100">Invoice: {foundInvoice.invoice_number || foundInvoice.custom_invoice_number}</p>
                      <p className="text-[10px] text-slate-400">Customer: {foundInvoice.customer_name || 'Walk-in Customer'}</p>
                    </div>
                    <span className="text-emerald-600 dark:text-emerald-400">Total: {currency} {parseFloat(foundInvoice.total_amount || 0).toFixed(2)}</span>
                  </div>

                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Select Quantity to {activeModal}:</p>
                    {(foundInvoice.items || []).map((item, idx) => (
                      <div key={item.id || idx} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-800 border dark:border-slate-700">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">{item.product_name || item.product?.name || 'Item'}</p>
                          <p className="text-[10px] text-slate-400">Original Qty: {item.quantity || item.qty || 1} | {currency} {parseFloat(item.unit_price || item.price || 0).toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            type="button" 
                            onClick={() => setReturnQtys(prev => ({ ...prev, [item.id]: Math.max(0, (prev[item.id] || 0) - 1) }))}
                            className="p-1 bg-slate-100 dark:bg-slate-700 rounded text-slate-700 dark:text-slate-300 cursor-pointer">
                            <Minus size={12} />
                          </button>
                          <span className="font-bold w-4 text-center text-slate-800 dark:text-slate-100">{returnQtys[item.id] || 0}</span>
                          <button 
                            type="button" 
                            onClick={() => setReturnQtys(prev => ({ ...prev, [item.id]: Math.min(item.quantity || item.qty || 1, (prev[item.id] || 0) + 1) }))}
                            className="p-1 bg-slate-100 dark:bg-slate-700 rounded text-slate-700 dark:text-slate-300 cursor-pointer">
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button 
                    onClick={() => handleProcessReturnOrReplace(activeModal === 'replace')} 
                    className="w-full mt-2 bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl font-bold cursor-pointer transition shadow-xs">
                    Confirm {activeModal === 'return' ? 'Return & Restock' : 'Replace & Update Receipt'}
                  </button>
                </div>
              )}
            </div>
            <div className="p-4 border-t dark:border-slate-700 flex justify-end bg-slate-50 dark:bg-slate-900">
              <button onClick={() => setActiveModal(null)} className="px-4 py-2 border rounded-lg font-semibold text-xs cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* 4. OTHER STORE WITH ACTUAL BACKEND BRANCHES */}
      {activeModal === 'other_store' && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 tracking-wider flex items-center gap-1">
                  <Building2 size={12} /> External Branch Inventory
                </p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Sell item from another branch</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">1. Select Branch *</label>
                {branches.length === 0 ? (
                  <p className="text-rose-500 text-[11px] font-semibold">No branches found in database.</p>
                ) : (
                  <div className="relative">
                    <select 
                      value={selectedBranch} 
                      onChange={e => setSelectedBranch(e.target.value)}
                      className="w-full px-3 py-2.5 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none appearance-none cursor-pointer">
                      {branches.map(b => (
                        <option key={b.id || b.name} value={b.id || b.name}>{b.name}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="absolute right-3.5 top-3.5 text-slate-400 pointer-events-none" />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">2. Select Branch Product *</label>
                <div className="relative">
                  <select 
                    value={selectedBranchProduct} 
                    onChange={e => {
                      const chosenName = e.target.value;
                      setSelectedBranchProduct(chosenName);
                      const matched = branchProducts.find(p => p.name === chosenName);
                      if (matched) {
                        setExternalItem({
                          ...externalItem,
                          product_name: matched.name,
                          sell_price: matched.price || 0
                        });
                      }
                    }}
                    className="w-full px-3 py-2.5 border rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold focus:outline-none appearance-none cursor-pointer">
                    <option value="">-- Choose Product from Branch --</option>
                    {branchProducts.map((p, i) => (
                      <option key={p.id || i} value={p.name}>{p.name} (Stock: {p.stock ?? 'N/A'}) - {currency} {p.price || 0}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3.5 top-3.5 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Or Custom Product Name</label>
                <input 
                  type="text" 
                  value={externalItem.product_name} 
                  onChange={e => setExternalItem({...externalItem, product_name: e.target.value})} 
                  placeholder="e.g. iPhone 15 Pro Max" 
                  className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold" 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Quantity *</label>
                  <input 
                    type="number" 
                    min="1" 
                    value={externalItem.qty} 
                    onChange={e => setExternalItem({...externalItem, qty: parseInt(e.target.value) || 1})} 
                    className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-200">Selling Price ({currency}) *</label>
                  <input 
                    type="number" 
                    value={externalItem.sell_price} 
                    onChange={e => setExternalItem({...externalItem, sell_price: parseFloat(e.target.value) || 0})} 
                    className="w-full px-3 py-2 border rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold text-emerald-600 dark:text-emerald-400" 
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-between items-center border-t dark:border-slate-700">
                <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 border rounded-lg font-semibold cursor-pointer">Cancel</button>
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    disabled={loading} 
                    onClick={() => handleOtherStoreSale(false)} 
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer">
                    <Save size={14} /> Save Only
                  </button>
                  <button 
                    type="button" 
                    disabled={loading} 
                    onClick={() => handleOtherStoreSale(true)} 
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer">
                    <Printer size={14} /> Save & Print
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* 5. LAST SALE / THERMAL RECEIPT MODAL */}
      {activeModal === 'last_sale' && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-sm rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">Sales Invoice</p>
                <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 font-mono">{foundInvoice ? (foundInvoice.invoice_number || foundInvoice.custom_invoice_number) : 'No Sales Found'}</h3>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"><X size={18} /></button>
            </div>
            
            <div className="p-4 max-h-[70vh] overflow-y-auto">
              {foundInvoice ? (
                <div id="thermal-receipt" className="bg-white text-black font-mono p-3 rounded text-[11px] space-y-2 border border-slate-300">
                  <div className="text-center border-b border-dashed border-black pb-2">
                    <h2 className="font-black text-sm uppercase">CITY MOBILE & ELECTRONICS</h2>
                    <p className="text-[10px]">Dubai, United Arab Emirates</p>
                    <p className="text-[10px]">TRN: 100394858200003</p>
                    <p className="font-bold text-[10px] mt-1 uppercase">Tax Invoice</p>
                  </div>

                  <div className="text-[10px] space-y-0.5 border-b border-dashed border-black pb-2">
                    <p><b>Inv #:</b> {foundInvoice.invoice_number || foundInvoice.custom_invoice_number || 'N/A'}</p>
                    <p><b>Date:</b> {foundInvoice.created_at ? new Date(foundInvoice.created_at).toLocaleString() : new Date().toLocaleString()}</p>
                    <p><b>Customer:</b> {foundInvoice.customer_name || 'Walk-in Customer'}</p>
                    <p><b>Payment:</b> {(foundInvoice.payment_method || 'CASH').toUpperCase()}</p>
                  </div>

                  <div className="border-b border-dashed border-black pb-2 space-y-1">
                    <div className="flex justify-between font-bold text-[10px]">
                      <span>Item</span>
                      <span>Qty x Price = Total</span>
                    </div>
                    {foundInvoice.items && foundInvoice.items.length > 0 ? (
                      foundInvoice.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-[10px]">
                          <span className="truncate w-28">{item.product_name || item.product?.name || 'Item'}</span>
                          <span>{(item.quantity || item.qty || 1)} x {parseFloat(item.unit_price || item.price || 0).toFixed(2)} = {parseFloat(item.total || (item.price * (item.qty || 1))).toFixed(2)}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-[10px] italic">Items list completed</p>
                    )}
                  </div>

                  <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-2">
                    <div className="flex justify-between"><span>Subtotal:</span><span>{currency} {parseFloat(foundInvoice.subtotal || 0).toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>Discount ({foundInvoice.discount_percentage || 0}%):</span><span>{currency} {parseFloat(foundInvoice.discount_amount || 0).toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>VAT ({foundInvoice.vat_percentage ?? 5}%):</span><span>{currency} {parseFloat(foundInvoice.vat_amount || 0).toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-[12px] pt-1"><span>TOTAL:</span><span>{currency} {parseFloat(foundInvoice.total_amount || 0).toFixed(2)}</span></div>
                  </div>

                  {/* Dynamic QR Code pointing to kktechhub.com */}
                  <div className="flex flex-col items-center justify-center pt-2 pb-1">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(`https://kktechhub.com/receipts/${foundInvoice.invoice_number || foundInvoice.id || 'INV'}`)}`} 
                      alt="Online Receipt QR Code" 
                      className="w-20 h-20 object-contain mb-1" 
                    />
                    <p className="text-[9px] text-center font-bold">Scan to view online receipt</p>
                  </div>

                  <div className="text-center text-[9px] pt-1 border-t border-dashed border-black">
                    <p>Thank you for shopping with us!</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <p className="font-semibold text-xs">No sales recorded in database yet.</p>
                </div>
              )}
            </div>

            <div className="p-3 border-t dark:border-slate-700 flex justify-between bg-slate-50 dark:bg-slate-900">
              <button onClick={() => window.print()} disabled={!foundInvoice} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-1.5 text-xs shadow-xs disabled:opacity-50 cursor-pointer"><Printer size={15} /> Print 80mm Receipt</button>
              <button onClick={() => setActiveModal(null)} className="px-4 py-2 border rounded-lg font-semibold text-xs cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}