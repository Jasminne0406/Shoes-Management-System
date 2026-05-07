import React, { useState, useEffect } from 'react';
import { ShoppingCart, Package, AlertTriangle, TrendingUp } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/dashboard`)
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error(err));
  }, []);

  if (!stats) return <div>Loading dashboard...</div>;

  return (
    <div>
      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#e0f2fe', color: '#0284c7' }}>
            <DollarSign />
          </div>
          <div className="stat-content">
            <h3>Total Income</h3>
            <p>${stats.totalIncome?.toFixed(2) || '0.00'}</p>
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#dcfce7', color: '#16a34a' }}>
            <ShoppingCart />
          </div>
          <div className="stat-content">
            <h3>Items Sold</h3>
            <p>{stats.itemsSold || 0}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fee2e2', color: '#dc2626' }}>
            <AlertTriangle />
          </div>
          <div className="stat-content">
            <h3>Low Stock Items</h3>
            <p>{stats.lowStock?.length || 0}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3 className="card-title">Action Required: Low Stock</h3>
          <div className="table-container" style={{ marginTop: '1rem', boxShadow: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Color</th>
                  <th>Size</th>
                  <th>SKU Code</th>
                  <th>Current Stock</th>
                </tr>
              </thead>
              <tbody>
                {stats.lowStock?.length > 0 ? (
                  stats.lowStock.map((item, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 500 }}>{item.title}</td>
                      <td>{item.color}</td>
                      <td>{item.size}</td>
                      <td style={{ fontFamily: 'monospace' }}>{item.sku_code}</td>
                      <td>
                        <span className="badge badge-low-stock">{item.stock} left</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>All items are sufficiently stocked.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
