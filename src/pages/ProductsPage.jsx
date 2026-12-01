import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { 
  Package, Plus, FileText, FileSpreadsheet, Search, 
  X, CheckCircle2, Tag, Barcode, Image as ImageIcon, Edit, Trash2, FolderPlus 
} from 'lucide-react';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // Loading & Alert
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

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

  // Category Manager
  const [categoryNameInput, setCategoryNameInput] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);

  // Product Form State (Add & Edit)
  const [editingProductId, setEditingProductId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    barcode: '',
    category: '',
    cost: '',
    price: '',
    stock: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // --- API Calls ---
  const fetchProducts = () => {
    API.get('/products')
      .then(res => {
        if (res.data && res.data.success) {
          setProducts(res.data.data);
        } else if (Array.isArray(res.data)) {
          setProducts(res.data);
        }
      })
      .catch(err => console.error('Error fetching products:', err));
  };

  const fetchCategories = () => {
    API.get('/categories')
      .then(res => {
        if (res.data && res.data.success) {
          const catList = res.data.data;
          setCategories(catList);
          if (catList.length > 0 && !formData.category) {
            setFormData(prev => ({ ...prev, category: catList[0].name }));
          }
        }
      })
      .catch(err => console.error('Error fetching categories:', err));
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  // --- Form Handlers ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const generateBarcode = () => {
    const randomCode = '890' + Math.floor(100000000 + Math.random() * 900000000);
    setFormData(prev => ({ ...prev, barcode: randomCode, sku: 'SKU-' + randomCode.slice(-6) }));
  };

  // --- Category Actions ---
  const handleSaveCategory = (e) => {
    e.preventDefault();
    if (!categoryNameInput.trim()) return;

    if (editingCategoryId) {
      API.put(`/categories/${editingCategoryId}`, { name: categoryNameInput })
        .then(() => {
          setSuccessMsg('Category updated successfully!');
          setCategoryNameInput('');
          setEditingCategoryId(null);
          fetchCategories();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => alert(err.response?.data?.message || 'Failed to update category'));
    } else {
      API.post('/categories', { name: categoryNameInput })
        .then(() => {
          setSuccessMsg('New category saved in database permanently!');
          setCategoryNameInput('');
          fetchCategories();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(err => alert(err.response?.data?.message || 'Failed to add category'));
    }
  };

  const handleEditCategory = (cat) => {
    setEditingCategoryId(cat.id);
    setCategoryNameInput(cat.name);
  };

  const handleDeleteCategory = (id) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      API.delete(`/categories/${id}`)
        .then(() => {
          setSuccessMsg('Category deleted successfully!');
          fetchCategories();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(() => alert('Failed to delete category'));
    }
  };

  // --- Product Add & Edit Actions ---
  const handleOpenAddModal = () => {
    setEditingProductId(null);
    setFormData({
      name: '',
      sku: '',
      barcode: '',
      category: categories[0]?.name || '',
      cost: '',
      price: '',
      stock: ''
    });
    setImageFile(null);
    setImagePreview(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (p) => {
    setEditingProductId(p.id);
    setFormData({
      name: p.name || '',
      sku: p.sku || '',
      barcode: p.barcode || '',
      category: p.category || (categories[0]?.name || ''),
      cost: p.cost || '',
      price: p.price || '',
      stock: p.stock || ''
    });
    setImageFile(null);
    setImagePreview(p.image ? `http://127.0.0.1:8000/${p.image}` : null);
    setIsEditModalOpen(true);
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = new FormData();
    payload.append('name', formData.name);
    payload.append('sku', formData.sku || '');
    payload.append('barcode', formData.barcode || '');
    payload.append('category', formData.category || (categories[0]?.name || 'General'));
    payload.append('cost', formData.cost || 0);
    payload.append('price', formData.price);
    payload.append('stock', formData.stock);
    if (imageFile) {
      payload.append('image', imageFile);
    }

    API.post('/products', payload, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(() => {
        setLoading(false);
        setIsAddModalOpen(false);
        setSuccessMsg('Product added successfully!');
        fetchProducts();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to add product');
      });
  };

  const handleUpdateProduct = (e) => {
    e.preventDefault();
    setLoading(true);

    const payload = new FormData();
    payload.append('_method', 'PUT'); // Required for Laravel multipart update
    payload.append('name', formData.name);
    payload.append('sku', formData.sku || '');
    payload.append('barcode', formData.barcode || '');
    payload.append('category', formData.category || (categories[0]?.name || 'General'));
    payload.append('cost', formData.cost || 0);
    payload.append('price', formData.price);
    payload.append('stock', formData.stock);
    if (imageFile) {
      payload.append('image', imageFile);
    }

    API.post(`/products/${editingProductId}`, payload, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(() => {
        setLoading(false);
        setIsEditModalOpen(false);
        setSuccessMsg('Product updated successfully!');
        fetchProducts();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch(err => {
        setLoading(false);
        alert(err.response?.data?.message || 'Failed to update product');
      });
  };

  const handleDeleteProduct = (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      API.delete(`/products/${id}`)
        .then(() => {
          setSuccessMsg('Product deleted successfully!');
          fetchProducts();
          setTimeout(() => setSuccessMsg(''), 4000);
        })
        .catch(() => alert('Failed to delete product'));
    }
  };

  // Export
  const handleExportExcel = () => {
    let csvContent = `data:text/csv;charset=utf-8,ID,Product Name,SKU,Barcode,Category,Cost (${currency}),Retail (${currency}),Stock\n`;
    products.forEach(p => {
      csvContent += `${p.id},"${p.name}","${p.sku || ''}","${p.barcode || ''}","${p.category || 'General'}","${p.cost || 0}","${p.price}","${p.stock}"\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Inventory_Warehouse_Report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalSkus = products.length;
  const totalUnits = products.reduce((acc, p) => acc + parseInt(p.stock || 0), 0);
  const totalValue = products.reduce((acc, p) => acc + (parseFloat(p.price || 0) * parseInt(p.stock || 0)), 0);
  const lowStockCount = products.filter(p => parseInt(p.stock || 0) < 5).length;

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (p.barcode && p.barcode.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6 pb-8 relative">
      
      {/* Alert */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs flex items-center gap-2 font-semibold shadow-xs">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-50 dark:bg-slate-700 p-2.5 rounded-lg text-emerald-600">
            <Package size={24} />
          </div>
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">Inventory & Warehouse Management</h2>
            <p className="text-[11px] text-slate-400">Manage products, images, categories, and stock</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsCategoryModalOpen(true)}
            className="border px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
            <FolderPlus size={15} className="text-purple-600" /> Manage Categories
          </button>
          <button 
            onClick={() => setIsReportModalOpen(true)}
            className="border px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
            <FileText size={15} className="text-emerald-600" /> Stock Report
          </button>
          <button 
            onClick={handleExportExcel}
            className="border px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
            <FileSpreadsheet size={15} className="text-amber-600" /> Export Excel
          </button>
          <button 
            onClick={handleOpenAddModal}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer">
            <Plus size={16} /> Add Product
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active SKUs</p>
          <h3 className="text-xl font-bold mt-1 text-slate-800 dark:text-slate-100">{totalSkus}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Units in Stock</p>
          <h3 className="text-xl font-bold mt-1 text-emerald-600">{totalUnits}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Inventory Valuation</p>
          <h3 className="text-xl font-bold mt-1 text-indigo-600">{currency} {totalValue.toLocaleString()}</h3>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Low Stock Alerts</p>
          <h3 className="text-xl font-bold mt-1 text-rose-600">{lowStockCount}</h3>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-4 gap-6">
        
        {/* Categories Sidebar */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs space-y-2 h-fit">
          <div className="flex justify-between items-center mb-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Categories</p>
            <button onClick={() => setIsCategoryModalOpen(true)} className="text-[10px] text-purple-600 font-bold hover:underline">
              + Manage
            </button>
          </div>

          <button
            onClick={() => setSelectedCategory('All')}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex justify-between items-center transition cursor-pointer ${selectedCategory === 'All' ? 'bg-emerald-100 text-emerald-800 font-bold dark:bg-slate-700 dark:text-emerald-400' : 'hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
          >
            <span>All Products</span>
            <span className="text-[10px] bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md font-bold">{products.length}</span>
          </button>

          {categories.length === 0 ? (
            <p className="text-[11px] text-slate-400 italic text-center py-2">No categories saved</p>
          ) : (
            categories.map(cat => (
              <button
                key={cat.id || cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex justify-between items-center transition cursor-pointer ${selectedCategory === cat.name ? 'bg-emerald-100 text-emerald-800 font-bold dark:bg-slate-700 dark:text-emerald-400' : 'hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'}`}
              >
                <span>{cat.name}</span>
                <span className="text-[10px] bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-md font-bold">
                  {products.filter(p => p.category === cat.name).length}
                </span>
              </button>
            ))
          )}
        </div>

        {/* Products Table Area */}
        <div className="col-span-3 space-y-4">
          
          <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex gap-3">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, SKU, or Barcode..." 
                className="w-full pl-9 pr-3 py-2 border rounded-xl text-xs bg-white dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500" 
              />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b dark:border-slate-700 text-slate-400 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Image & Product</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Stock</th>
                  <th className="p-3.5">Cost</th>
                  <th className="p-3.5">Retail</th>
                  <th className="p-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-slate-700">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-12 text-slate-400">
                      <Tag size={28} className="mx-auto mb-2 opacity-40 text-emerald-600" />
                      <p className="font-bold">No products found in warehouse</p>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map(p => {
                    const cost = parseFloat(p.cost || p.price * 0.7);
                    const retail = parseFloat(p.price);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            {p.image ? (
                              <img 
                                src={`http://127.0.0.1:8000/${p.image}`} 
                                alt={p.name} 
                                className="w-10 h-10 object-cover rounded-lg border dark:border-slate-700" 
                              />
                            ) : (
                              <div className="w-10 h-10 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center text-slate-400">
                                <ImageIcon size={18} />
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-slate-800 dark:text-slate-100">{p.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-slate-400 font-mono">SKU: {p.sku || 'N/A'}</span>
                                {p.barcode && (
                                  <span className="text-[10px] bg-emerald-50 text-emerald-700 dark:bg-slate-900 px-1.5 py-0.5 rounded font-mono font-bold flex items-center gap-1">
                                    <Barcode size={11} /> {p.barcode}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="bg-purple-50 text-purple-700 dark:bg-slate-700 dark:text-purple-300 px-2 py-0.5 rounded text-[10px] font-bold">
                            {p.category || 'General'}
                          </span>
                        </td>
                        <td className="p-3.5 font-bold">
                          <span className={p.stock > 5 ? 'text-emerald-600' : 'text-rose-600'}>{p.stock} units</span>
                        </td>
                        <td className="p-3.5 text-slate-500">{currency} {cost.toFixed(2)}</td>
                        <td className="p-3.5 font-bold text-emerald-600">{currency} {retail.toFixed(2)}</td>
                        <td className="p-3.5 text-center">
                          <div className="flex justify-center items-center gap-1.5">
                            <button 
                              onClick={() => handleOpenEditModal(p)}
                              className="p-1.5 border rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-indigo-600 cursor-pointer">
                              <Edit size={14} />
                            </button>
                            <button 
                              onClick={() => handleDeleteProduct(p.id)}
                              className="p-1.5 border rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-slate-700 cursor-pointer">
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

      </div>

      {/* --- CATEGORY MANAGER MODAL --- */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b dark:border-slate-700">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2 text-purple-600">
                <FolderPlus size={18} /> Manage Categories
              </h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleSaveCategory} className="flex gap-2">
                <input 
                  type="text" 
                  required 
                  value={categoryNameInput} 
                  onChange={e => setCategoryNameInput(e.target.value)} 
                  placeholder="Enter category name..." 
                  className="flex-1 px-3 py-2 border rounded-lg text-xs dark:bg-slate-900 dark:border-slate-700 font-bold" 
                />
                <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow-xs">
                  {editingCategoryId ? 'Update' : '+ Add'}
                </button>
              </form>

              <div className="divide-y dark:divide-slate-700 max-h-60 overflow-y-auto border rounded-xl dark:border-slate-700">
                {categories.length === 0 ? (
                  <p className="p-4 text-center text-slate-400 text-xs">No categories added yet.</p>
                ) : (
                  categories.map(cat => (
                    <div key={cat.id} className="p-3 flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-200">{cat.name}</span>
                      <div className="flex gap-2">
                        <button onClick={() => handleEditCategory(cat)} className="text-indigo-600 p-1 hover:bg-indigo-50 rounded"><Edit size={14} /></button>
                        <button onClick={() => handleDeleteCategory(cat.id)} className="text-rose-600 p-1 hover:bg-rose-50 rounded"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- ADD PRODUCT MODAL --- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b dark:border-slate-700">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                <Plus size={16} className="text-emerald-600" /> Add New Product
              </h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleAddProduct} className="p-5 space-y-3 text-xs">
              
              <div className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl">
                <div className="w-14 h-14 bg-white dark:bg-slate-800 rounded-lg border flex items-center justify-center overflow-hidden">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={24} className="text-slate-400" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="block font-bold mb-1">Product Image</label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleImageChange} 
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Product Name *</label>
                <input type="text" name="name" required value={formData.name} onChange={handleInputChange} placeholder="e.g. iPhone 15 Pro Max" className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Barcode / EAN</label>
                  <div className="flex gap-1">
                    <input type="text" name="barcode" value={formData.barcode} onChange={handleInputChange} placeholder="Scan or generate..." className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-mono text-xs" />
                    <button type="button" onClick={generateBarcode} className="bg-slate-100 dark:bg-slate-700 px-2 rounded-lg text-[10px] font-bold hover:bg-slate-200">Generate</button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">SKU Code</label>
                  <input type="text" name="sku" value={formData.sku} onChange={handleInputChange} placeholder="SKU-90218" className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-mono text-xs" />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Category *</label>
                <select name="category" value={formData.category} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold">
                  {categories.map(cat => (
                    <option key={cat.id || cat.name} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <div>
                  <label className="block font-bold mb-1">Cost ({currency})</label>
                  <input type="number" step="0.01" name="cost" value={formData.cost} onChange={handleInputChange} placeholder="3000" className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Retail ({currency}) *</label>
                  <input type="number" step="0.01" name="price" required value={formData.price} onChange={handleInputChange} placeholder="4200" className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold text-emerald-600" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Stock *</label>
                  <input type="number" name="stock" required value={formData.stock} onChange={handleInputChange} placeholder="10" className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold" />
                </div>
              </div>

              <div className="pt-4 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 border rounded-lg font-semibold">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-xs disabled:opacity-50">
                  {loading ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EDIT PRODUCT MODAL --- */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b dark:border-slate-700">
              <h3 className="font-bold text-sm uppercase tracking-wider flex items-center gap-2">
                <Edit size={16} className="text-indigo-600" /> Edit Product
              </h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
            </div>
            
            <form onSubmit={handleUpdateProduct} className="p-5 space-y-3 text-xs">
              
              <div className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-slate-900 border rounded-xl">
                <div className="w-14 h-14 bg-white dark:bg-slate-800 rounded-lg border flex items-center justify-center overflow-hidden">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={24} className="text-slate-400" />
                  )}
                </div>
                <div className="flex-1">
                  <label className="block font-bold mb-1">Change Product Image</label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleImageChange} 
                    className="w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer" 
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Product Name *</label>
                <input type="text" name="name" required value={formData.name} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Barcode / EAN</label>
                  <div className="flex gap-1">
                    <input type="text" name="barcode" value={formData.barcode} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-mono text-xs" />
                    <button type="button" onClick={generateBarcode} className="bg-slate-100 dark:bg-slate-700 px-2 rounded-lg text-[10px] font-bold hover:bg-slate-200">Generate</button>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">SKU Code</label>
                  <input type="text" name="sku" value={formData.sku} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-mono text-xs" />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Category *</label>
                <select name="category" value={formData.category} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold">
                  {categories.map(cat => (
                    <option key={cat.id || cat.name} value={cat.name}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <div>
                  <label className="block font-bold mb-1">Cost ({currency})</label>
                  <input type="number" step="0.01" name="cost" value={formData.cost} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Retail ({currency}) *</label>
                  <input type="number" step="0.01" name="price" required value={formData.price} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold text-emerald-600" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Stock *</label>
                  <input type="number" name="stock" required value={formData.stock} onChange={handleInputChange} className="w-full px-3 py-2 border rounded-lg dark:bg-slate-900 dark:border-slate-700 font-bold" />
                </div>
              </div>

              <div className="pt-4 border-t dark:border-slate-700 flex justify-end gap-2">
                <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 border rounded-lg font-semibold">Cancel</button>
                <button type="submit" disabled={loading} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs disabled:opacity-50">
                  {loading ? 'Updating...' : 'Update Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- STOCK REPORT MODAL --- */}
      {isReportModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="text-[10px] uppercase font-bold text-emerald-600">Warehouse Analytics</p>
                <h3 className="font-bold text-sm">Stock & Category Summary Report</h3>
              </div>
              <button onClick={() => setIsReportModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={18} /></button>
            </div>
            
            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 bg-slate-50 dark:bg-slate-900 border rounded-xl space-y-2">
                <div className="flex justify-between"><span>Total Active SKUs:</span> <span className="font-bold">{totalSkus}</span></div>
                <div className="flex justify-between"><span>Total Units in Stock:</span> <span className="font-bold text-emerald-600">{totalUnits}</span></div>
                <div className="flex justify-between"><span>Total Valuation ({currency}):</span> <span className="font-bold text-indigo-600">{currency} {totalValue.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Low Stock Items:</span> <span className="font-bold text-rose-600">{lowStockCount} items</span></div>
                <div className="flex justify-between border-t pt-2"><span>Database Categories Count:</span> <span className="font-bold text-purple-600">{categories.length}</span></div>
              </div>
            </div>

            <div className="p-4 border-t dark:border-slate-700 flex justify-between bg-slate-50 dark:bg-slate-900">
              <button onClick={() => window.print()} className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-1.5 shadow-xs"><FileText size={15} /> Print Report</button>
              <button onClick={() => setIsReportModalOpen(false)} className="px-4 py-2 border rounded-lg font-semibold">Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}