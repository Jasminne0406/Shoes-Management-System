import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Trash2, Plus, Search } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const AdminProductsList = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProducts = () => {
    fetch(`${API_BASE_URL}/api/products`)
      .then(res => res.json())
      .then(data => {
        setProducts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to completely delete this product and all its variants?')) return;
    
    fetch(`${API_BASE_URL}/api/products/${id}`, {
      method: 'DELETE'
    })
    .then(res => res.json())
    .then(data => {
      if (data.error) alert(data.error);
      else {
        alert('Product deleted');
        fetchProducts();
      }
    })
    .catch(err => alert('Failed to delete'));
  };

  // Filter logic
  const filteredProducts = products.filter(p => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    
    // Check product title
    if (p.title.toLowerCase().includes(term)) return true;
    
    // Check variants (color, size, sku, price)
    return p.variants.some(v => 
      v.color.toLowerCase().includes(term) ||
      v.size.toLowerCase().includes(term) ||
      v.sku_code.toLowerCase().includes(term) ||
      v.price.toString().includes(term)
    );
  });

  if (loading) return <div>Loading products...</div>;

  return (
    <div className="card">
      <div className="card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h3 className="card-title" style={{ margin: 0 }}>Products Management</h3>
          
          <div style={{ display: 'flex', gap: '1rem', flex: 1, justifyContent: 'flex-end' }}>
            <div style={{ position: 'relative', maxWidth: '300px', width: '100%' }}>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search by name, color, size, or code..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
              <Search size={18} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            </div>
            <Link to="/admin/add-product" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'nowrap' }}>
              <Plus size={18} /> New Product
            </Link>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Variants Count</th>
                <th>Price Range</th>
                <th>Total Stock</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map(product => {
                const variantsCount = product.variants.length;
                const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
                const minPrice = variantsCount > 0 ? Math.min(...product.variants.map(v => v.price)) : 0;
                
                return (
                  <tr key={product.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 500 }}>
                        {product.image_url ? (
                          <img src={product.image_url} alt="" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                        ) : (
                          <div style={{ width: '40px', height: '40px', backgroundColor: '#eee', borderRadius: '4px' }}></div>
                        )}
                        {product.title}
                      </div>
                    </td>
                    <td>{variantsCount}</td>
                    <td>From ${minPrice.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${totalStock > 0 ? 'badge-in-stock' : 'badge-low-stock'}`}>
                        {totalStock} in stock
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/admin/edit-product/${product.id}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.6rem', marginRight: '0.5rem' }}>
                        <Edit size={16} />
                      </Link>
                      <button onClick={() => handleDelete(product.id)} className="btn btn-danger" style={{ padding: '0.4rem 0.6rem', border: 'none', backgroundColor: 'var(--danger-color)', color: 'white', cursor: 'pointer', borderRadius: '4px' }}>
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No products found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminProductsList;
