import React, { useState, useEffect } from 'react';
import API from './services/api';
import { 
  ShoppingCart, LayoutDashboard, Package, Users, Settings, Search,
  Plus, Minus, Printer, ChevronDown, Bell, User, FileText, BarChart3,
  Truck, Archive, Layers3, DollarSign, ShieldCheck, Database, RefreshCw,
  CreditCard, FileSpreadsheet, ArrowLeftRight, CheckCircle2, AlertTriangle,
  Copy, ShoppingBag, LogOut, Shield, PackagePlus
} from 'lucide-react';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProductsPage from './pages/ProductsPage';
import InventoryPage from './pages/InventoryPage';
import ReportsPage from './pages/ReportsPage';
import POSPage from './pages/POSPage';
import OverviewPage from './pages/OverviewPage';
import BranchesPage from './pages/BranchesPage';
import OnlineSalePage from './pages/OnlineSalePage';
import OnlineOrdersPage from './pages/OnlineOrdersPage';
import DeliveryPage from './pages/DeliveryPage';
import InvoicesPage from './pages/InvoicesPage';
import StockManagementPage from './pages/StockManagementPage';
import StockTransferPage from './pages/StockTransferPage';
import PurchasesPage from './pages/PurchasesPage';
import MaintenanceStockPage from './pages/MaintenanceStockPage';
import CustomersPage from './pages/CustomersPage';
import SuppliersPage from './pages/SuppliersPage';
import ExpensesPage from './pages/ExpensesPage';
import ChequesPage from './pages/ChequesPage';
import LedgerPage from './pages/LedgerPage';
import SettingsPage from './pages/SettingsPage';
import BackupPage from './pages/BackupPage';
import StaffPage from './pages/StaffPage';
import StaffSalaryPage from './pages/StaffSalaryPage';
import BulkStockPage from './pages/BulkStockPage';
import DuplicateInvoicesPage from './pages/DuplicateInvoicesPage';
import ResetPasswordPage from './pages/ResetPasswordPage'; // Added Reset Password Page Import

export default function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem('pos_token') || ''
  );

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('pos_user');
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const isSuperAdmin = user?.email === 'admin@pos.com';

  const [activeTab, setActiveTab] = useState(() => {
    if (
      user &&
      user.email !== 'admin@pos.com' &&
      Array.isArray(user.permissions) &&
      user.permissions.length > 0
    ) {
      return user.permissions[0];
    }
    return 'dashboard';
  });

  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(
    'All Branches (UAE)'
  );

  // Matte Theme & Dark/Light Logic
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!isSuperAdmin && user?.branch_name) {
      setSelectedBranch(user.branch_name);
    }
  }, [isSuperAdmin, user]);

  useEffect(() => {
    delete API.defaults.headers.common['X-Branch-Id'];
    delete API.defaults.headers.common['X-Branch-Name'];

    if (
      !selectedBranch ||
      selectedBranch === 'All Branches (UAE)' ||
      selectedBranch === 'All' ||
      selectedBranch === 'All Branches'
    ) {
      window.dispatchEvent(new Event('branchUpdated'));
      return;
    }

    const selected = String(selectedBranch).trim();
    const branch = branches.find(
      item =>
        String(item.name).trim() === selected ||
        String(item.id) === selected
    );

    if (branch) {
      API.defaults.headers.common['X-Branch-Id'] = String(branch.id);
      API.defaults.headers.common['X-Branch-Name'] = branch.name;
    } else {
      API.defaults.headers.common['X-Branch-Name'] = selected;
    }

    window.dispatchEvent(new Event('branchUpdated'));
  }, [selectedBranch, branches]);

  const handleLoginSuccess = userData => {
    const savedToken = localStorage.getItem('pos_token');
    setToken(savedToken || 'authenticated');
    setUser(userData);

    const isSA = userData.email === 'admin@pos.com';

    if (isSA) {
      setActiveTab('dashboard');
      setSelectedBranch('All Branches (UAE)');
    } else if (
      Array.isArray(userData.permissions) &&
      userData.permissions.length > 0
    ) {
      setActiveTab(userData.permissions[0]);
      if (userData.branch_name) {
        setSelectedBranch(userData.branch_name);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('pos_token');
    localStorage.removeItem('pos_user');

    delete API.defaults.headers.common['X-Branch-Id'];
    delete API.defaults.headers.common['X-Branch-Name'];

    setToken('');
    setUser(null);
    setSelectedBranch('All Branches (UAE)');
  };

  const fetchBranches = () => {
    if (!token) return;

    API.get('/branches')
      .then(res => {
        let list = [];
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if (res.data && Array.isArray(res.data.data)) {
          list = res.data.data;
        } else if (res.data && Array.isArray(res.data.branches)) {
          list = res.data.branches;
        }

        setBranches(list);

        if (!isSuperAdmin && user?.branch_name) {
          setSelectedBranch(user.branch_name);
        }
      })
      .catch(err => {
        console.error('Failed to fetch branches:', err);
        setBranches([]);
      });
  };

  useEffect(() => {
    fetchBranches();
    window.addEventListener('branchUpdated', fetchBranches);
    return () => {
      window.removeEventListener('branchUpdated', fetchBranches);
    };
  }, [token, user]);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, id: 'dashboard' },
    { name: 'Overview', icon: FileText, id: 'overview' },
    { name: 'Branches', icon: Layers3, id: 'branches' },
    { name: 'Sales / POS', icon: ShoppingCart, id: 'pos' },
    { name: 'Online Sale', icon: Truck, id: 'online' },
    { name: 'Online Orders', icon: ShoppingBag, id: 'online_orders' },
    { name: 'Delivery', icon: Truck, id: 'delivery' },
    { name: 'Products', icon: Package, id: 'products' },
    { name: 'Bulk Stock Manager', icon: PackagePlus, id: 'bulk_stock' },
    { name: 'Duplicate Invoices', icon: Copy, id: 'duplicate_invoices' },
    { name: 'Invoices', icon: FileText, id: 'invoices' },
    { name: 'Stock Management', icon: Archive, id: 'stock' },
    { name: 'Stock Transfer', icon: ArrowLeftRight, id: 'transfer' },
    { name: 'Purchases', icon: Truck, id: 'purchases' },
    { name: 'Maintenance Stock', icon: AlertTriangle, id: 'maintenance' },
    { name: 'Customers (Debit/Credit)', icon: Users, id: 'customers' },
    { name: 'Suppliers (Debit/Credit)', icon: Users, id: 'suppliers' },
    { name: 'Expenses', icon: DollarSign, id: 'expenses' },
    { name: 'Cheques', icon: CreditCard, id: 'cheques' },
    { name: 'Accounts / Ledger', icon: FileSpreadsheet, id: 'ledger' },
    { name: 'Reports', icon: BarChart3, id: 'reports' },
    { name: 'Staff Control', icon: Shield, id: 'staff' },
    { name: 'Staff Salary', icon: DollarSign, id: 'staff_salary' },
    { name: 'Settings', icon: Settings, id: 'settings' },
    { name: 'Backup', icon: Database, id: 'backup' },
  ];

  let userPerms = user?.permissions;
  if (typeof userPerms === 'string') {
    try {
      userPerms = JSON.parse(userPerms);
    } catch {
      userPerms = [];
    }
  }

  const allowedNavItems = navItems.filter(item => {
    if (!user) return false;
    if (isSuperAdmin) return true;
    if (!Array.isArray(userPerms)) return false;
    return userPerms.includes(item.id);
  });

  const handledPages = [
    'dashboard', 'overview', 'branches', 'online', 'online_orders',
    'delivery', 'invoices', 'pos', 'products', 'bulk_stock', 'duplicate_invoices', 'reports', 'stock',
    'transfer', 'purchases', 'maintenance', 'customers', 'suppliers',
    'expenses', 'cheques', 'ledger', 'staff', 'staff_salary', 'settings', 'backup'
  ];

  const selectedBranchRecord = branches.find(
    item =>
      String(item.name).trim() === String(selectedBranch).trim() ||
      String(item.id) === String(selectedBranch)
  );

  const selectedBranchId = selectedBranchRecord?.id ?? null;

  // Check if URL has reset token (For staff password setup link)
  const queryParams = new URLSearchParams(window.location.search);
  const resetToken = queryParams.get('token');

  if (resetToken) {
    return <ResetPasswordPage />;
  }

  if (!token || !user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div
      className={`flex h-screen font-sans transition-colors duration-200 ${
        darkMode
          ? 'bg-slate-900 text-slate-100'
          : 'bg-[#FDFBF7] text-slate-800'
      }`}
    >
      {/* Sidebar */}
      <div
        className={`w-64 border-r flex flex-col shadow-xs ${
          darkMode
            ? 'bg-slate-800 border-slate-700'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="p-4 border-b flex items-center justify-between dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="bg-emerald-600 text-white font-bold px-2.5 py-1 rounded-lg text-xs">
            </div>
            <span className="font-bold text-base text-emerald-700 dark:text-emerald-400">
              TechXpertLaptop
            </span>
          </div>
        </div>

        {/* Branch Selector */}
        <div
          className={`p-3 border-b dark:border-slate-700 ${
            darkMode ? 'bg-slate-700/50' : 'bg-emerald-50/50'
          }`}
        >
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            STORE BRANCH
          </p>

          <div className="flex justify-between items-center mt-1">
            {isSuperAdmin ? (
              <select
                value={selectedBranch}
                onChange={e => setSelectedBranch(e.target.value)}
                className="w-full text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="All Branches (UAE)" className="dark:bg-slate-800">
                  All Branches (UAE)
                </option>
                {branches.map(branch => (
                  <option
                    key={branch.id ?? branch.name}
                    value={branch.name}
                    className="dark:bg-slate-800"
                  >
                    {branch.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {user?.branch_name || selectedBranch} (Assigned)
              </span>
            )}
          </div>

          <p className="text-[10px] text-slate-400 mt-0.5">
            TRN: 100394858200003
          </p>
        </div>

        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto text-xs">
          {allowedNavItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition cursor-pointer ${
                activeTab === item.id
                  ? 'bg-emerald-100 text-emerald-800 font-bold dark:bg-slate-700 dark:text-emerald-400'
                  : darkMode
                    ? 'text-slate-300 hover:bg-slate-700/60'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <item.icon size={16} />
              {item.name}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t dark:border-slate-700 text-[10px] text-slate-400 flex justify-between items-center">
          <span>© 2026 TechXpertLaptop</span><br></br>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            Developed by KKTECHHUB
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header
          className={`h-16 border-b flex items-center justify-between px-6 sticky top-0 z-10 transition-colors duration-200 ${
            darkMode
              ? 'bg-slate-800 border-slate-700 text-slate-100'
              : 'bg-white border-slate-200 text-slate-800'
          }`}
        >
          <div>
            <h1 className="text-md font-bold uppercase tracking-wider">
             {activeTab === 'pos' ? 'Sales / POS Terminal' : activeTab.replace('_', ' ')}
            </h1>
            <p className="text-[13px] text-slate-500 uppercase">
              {isSuperAdmin ? selectedBranch : user?.branch_name || selectedBranch}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="text-xs border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition"
            >
              {darkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>

            <Bell size={18} className="text-slate-400 cursor-pointer" />

            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-700 pl-3">
              <div className="w-8 h-8 bg-emerald-600 text-white rounded-xl flex items-center justify-center font-bold text-xs uppercase shadow-xs">
                {user?.name ? user.name.substring(0, 2) : 'US'}
              </div>

              <div className="text-left leading-tight hidden sm:block">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {user?.name || 'Staff User'}
                </p>
                <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  {user?.role_name || 'Staff'}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 p-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-rose-200 dark:border-rose-900/50"
              title="Logout"
            >
              <LogOut size={16} />
              <span className="hidden md:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          {(() => {
            const hasPermission =
              isSuperAdmin ||
              (Array.isArray(userPerms) && userPerms.includes(activeTab));

            if (!hasPermission) {
              return (
                <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300 p-8 rounded-2xl text-center my-12 shadow-xs">
                  <h3 className="font-bold text-base mb-1">
                    Access Denied
                  </h3>
                  <p className="text-xs">
                    You do not have permission to access the ({activeTab}) module.
                  </p>
                </div>
              );
            }

            return (
              <>
                {activeTab === 'dashboard' && <DashboardPage />}
                {activeTab === 'overview' && <OverviewPage />}
                {activeTab === 'branches' && <BranchesPage />}
                {activeTab === 'online' && <OnlineSalePage />}
                {activeTab === 'online_orders' && <OnlineOrdersPage />}
                {activeTab === 'delivery' && <DeliveryPage />}
                {activeTab === 'invoices' && <InvoicesPage />}
                {activeTab === 'duplicate_invoices' && (
                  <DuplicateInvoicesPage
                    selectedBranch={selectedBranch}
                    selectedBranchId={selectedBranchId}
                  />
                )}
                {activeTab === 'pos' && <POSPage />}
                {activeTab === 'products' && <ProductsPage />}
                {activeTab === 'bulk_stock' && (
                  <BulkStockPage
                    selectedBranch={selectedBranch}
                    selectedBranchId={selectedBranchId}
                  />
                )}
                {activeTab === 'reports' && (
                  <ReportsPage
                    selectedBranch={selectedBranch}
                    selectedBranchId={selectedBranchId}
                  />
                )}
                {activeTab === 'stock' && <StockManagementPage />}
                {activeTab === 'transfer' && <StockTransferPage />}
                {activeTab === 'purchases' && <PurchasesPage />}
                {activeTab === 'maintenance' && <MaintenanceStockPage />}
                {activeTab === 'customers' && <CustomersPage />}
                {activeTab === 'suppliers' && <SuppliersPage />}
                {activeTab === 'expenses' && <ExpensesPage />}
                {activeTab === 'cheques' && <ChequesPage />}
                {activeTab === 'ledger' && <LedgerPage />}
                {activeTab === 'staff' && (
                  <StaffPage
                    selectedBranch={selectedBranch}
                    selectedBranchId={selectedBranchId}
                  />
                )}
                {activeTab === 'settings' && <SettingsPage />}
                {activeTab === 'backup' && <BackupPage />}
                {activeTab === 'staff_salary' && (
                  <StaffSalaryPage
                    selectedBranch={selectedBranch}
                    selectedBranchId={selectedBranchId}
                  />
                )}

                {!handledPages.includes(activeTab) && (
                  <div
                    className={`p-8 rounded-xl border shadow-xs text-center py-28 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <h3 className="text-base font-bold capitalize">
                      {activeTab.replace('-', ' & ')} Module Active
                    </h3>
                  </div>
                )}
              </>
            );
          })()}
        </main>
      </div>
    </div>
  );
}