import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { ShoppingBag, LayoutDashboard, PackageSearch, PlusCircle, LogOut, Package, BarChart2 } from 'lucide-react';
import logo from './assets/logo.png';

import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import AdminDashboard from './pages/AdminDashboard';
import AdminInventory from './pages/AdminInventory';
import AdminAddProduct from './pages/AdminAddProduct';
import AdminProductsList from './pages/AdminProductsList';
import AdminEditProduct from './pages/AdminEditProduct';
import AdminReports from './pages/AdminReports';
import Login from './pages/Login';

const Navigation = () => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin') || location.pathname === '/login';

  // We hide the top navbar completely for admin area to favor the sidebar
  if (isAdmin) return null;

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src={logo} alt="Dave Store Logo" style={{ height: '40px', width: '40px', objectFit: 'cover', borderRadius: '50%' }} />
          Dave Store
        </Link>
      </div>
      <div className="navbar-links">
        <Link to="/" className="navbar-link active">
          <ShoppingBag size={18} style={{ display: 'inline', marginRight: '5px' }} /> Shop
        </Link>
        <Link to="/login" className="navbar-link">
          Admin Login
        </Link>
      </div>
    </nav>
  );
};

const AdminSidebar = ({ setAuth }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setAuth(false);
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'white' }}>
          <img src={logo} alt="Dave Store Logo" style={{ height: '40px', width: '40px', objectFit: 'cover', borderRadius: '50%', backgroundColor: '#fff' }} />
          Dave Store Admin
        </Link>
      </div>
      <div className="sidebar-menu">
        <Link to="/admin" className={`sidebar-link ${location.pathname === '/admin' ? 'active' : ''}`}>
          <LayoutDashboard size={20} /> Dashboard
        </Link>
        <Link to="/admin/reports" className={`sidebar-link ${location.pathname === '/admin/reports' ? 'active' : ''}`}>
          <BarChart2 size={20} /> Reports
        </Link>
        <Link to="/admin/products" className={`sidebar-link ${location.pathname.startsWith('/admin/products') || location.pathname.startsWith('/admin/edit-product') ? 'active' : ''}`}>
          <Package size={20} /> Products
        </Link>
        <Link to="/admin/inventory" className={`sidebar-link ${location.pathname === '/admin/inventory' ? 'active' : ''}`}>
          <PackageSearch size={20} /> Inventory
        </Link>
        <Link to="/admin/add-product" className={`sidebar-link ${location.pathname === '/admin/add-product' ? 'active' : ''}`}>
          <PlusCircle size={20} /> Add Product
        </Link>
      </div>
      <div style={{ marginTop: 'auto', padding: '1.5rem' }}>
        <button onClick={handleLogout} className="sidebar-link" style={{ width: '100%', border: 'none', background: 'none', color: 'var(--danger-color)' }}>
          <LogOut size={20} /> Logout
        </button>
      </div>
    </aside>
  );
};

const AdminLayout = ({ children, setAuth }) => (
  <div className="admin-layout">
    <AdminSidebar setAuth={setAuth} />
    <main className="admin-content">
      <div className="admin-header">
        <h2>Admin Center</h2>
      </div>
      <div className="admin-main">
        {children}
      </div>
    </main>
  </div>
);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('adminToken'));

  const ProtectedRoute = ({ children }) => {
    if (!isAuthenticated) {
      return <Navigate to="/login" />;
    }
    return <AdminLayout setAuth={setIsAuthenticated}>{children}</AdminLayout>;
  };

  return (
    <Router>
      <div className="app-wrapper">
        <Navigation />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<div className="main-content"><Shop /></div>} />
          <Route path="/product/:id" element={<div className="main-content"><ProductDetails /></div>} />
          <Route path="/login" element={<div className="main-content"><Login setAuth={setIsAuthenticated} /></div>} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/reports" element={
            <ProtectedRoute>
              <AdminReports />
            </ProtectedRoute>
          } />
          <Route path="/admin/products" element={
            <ProtectedRoute>
              <AdminProductsList />
            </ProtectedRoute>
          } />
          <Route path="/admin/edit-product/:id" element={
            <ProtectedRoute>
              <AdminEditProduct />
            </ProtectedRoute>
          } />
          <Route path="/admin/inventory" element={<ProtectedRoute><AdminInventory /></ProtectedRoute>} />
          <Route path="/admin/add-product" element={<ProtectedRoute><AdminAddProduct /></ProtectedRoute>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
