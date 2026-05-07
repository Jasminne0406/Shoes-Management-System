import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Download, TrendingUp, DollarSign } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const AdminReports = () => {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/reports`)
      .then(res => res.json())
      .then(data => {
        setReports(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch reports', err);
        setLoading(false);
      });
  }, []);

  const exportToExcel = () => {
    if (!reports) return;
    
    // Create a new workbook
    const wb = XLSX.utils.book_new();
    
    // 1. Sales Sheet
    const salesData = reports.sales.map(s => ({
      'Order ID': s.id,
      'Date': new Date(s.created_at).toLocaleString(),
      'Product': s.title,
      'SKU': s.sku_code,
      'Color': s.color,
      'Size': s.size,
      'Quantity': s.quantity,
      'Total Revenue ($)': s.total_price
    }));
    const wsSales = XLSX.utils.json_to_sheet(salesData);
    XLSX.utils.book_append_sheet(wb, wsSales, "Sales History");

    // 2. Inventory Sheet
    const invData = reports.inventory.map(i => ({
      'Product': i.title,
      'SKU': i.sku_code,
      'Color': i.color,
      'Size': i.size,
      'Price ($)': i.price,
      'Stock': i.stock,
      'Total Value ($)': i.total_value
    }));
    const wsInv = XLSX.utils.json_to_sheet(invData);
    XLSX.utils.book_append_sheet(wb, wsInv, "Inventory Value");

    // Download the file
    XLSX.writeFile(wb, "Dave_Store_Report.xlsx");
  };

  if (loading) return <div>Loading reports...</div>;

  const totalSalesRevenue = reports?.sales.reduce((sum, s) => sum + s.total_price, 0) || 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Financial Reports</h2>
        <button 
          onClick={exportToExcel}
          className="btn btn-primary" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.2rem' }}
        >
          <Download size={18} /> Export to Excel
        </button>
      </div>

      <div className="grid grid-cols-2" style={{ gap: '1.5rem', marginBottom: '2rem' }}>
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '1rem', backgroundColor: '#e3f2fd', color: '#1976d2', borderRadius: '8px' }}>
              <DollarSign size={24} />
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-muted)' }}>Total Inventory Value</h4>
              <h2 style={{ margin: 0, fontSize: '2rem' }}>${(reports?.totalInventoryValue || 0).toFixed(2)}</h2>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ padding: '1rem', backgroundColor: '#e8f5e9', color: '#388e3c', borderRadius: '8px' }}>
              <TrendingUp size={24} />
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-muted)' }}>Total Sales Revenue</h4>
              <h2 style={{ margin: 0, fontSize: '2rem' }}>${totalSalesRevenue.toFixed(2)}</h2>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <h3 className="card-title">Recent Sales History</h3>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Date</th>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Qty</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {reports?.sales.slice(0, 10).map(sale => (
                  <tr key={sale.id}>
                    <td>#{sale.id}</td>
                    <td>{new Date(sale.created_at).toLocaleDateString()}</td>
                    <td>{sale.title} <span style={{ color: 'var(--text-muted)' }}>({sale.color}, {sale.size})</span></td>
                    <td style={{ fontFamily: 'monospace' }}>{sale.sku_code}</td>
                    <td>{sale.quantity}</td>
                    <td style={{ fontWeight: 600, color: 'var(--success-color)' }}>${sale.total_price.toFixed(2)}</td>
                  </tr>
                ))}
                {!reports?.sales.length && (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>No sales recorded yet.</td>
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

export default AdminReports;
