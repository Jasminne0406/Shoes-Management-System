import React, { useState, useEffect } from 'react';
import { Plus, Minus, Search } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const AdminInventory = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchProducts = () => {
    fetch(`${API_BASE_URL}/api/products`)
      .then(res => res.json())
      .then(data => setProducts(data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const updateStock = (variantId, change) => {
    fetch(`${API_BASE_URL}/api/variants/${variantId}/stock`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ change })
    })
    .then(res => res.json())
    .then(() => fetchProducts())
    .catch(err => alert('Failed to update stock.'));
  };

  // Flatten variants for easy filtering and rendering
  const allVariants = products.flatMap(p => 
    p.variants.map(v => ({...v, productTitle: p.title, productImage: p.image_url}))
  );

  const filteredVariants = allVariants.filter(v => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      v.productTitle.toLowerCase().includes(term) ||
      v.color.toLowerCase().includes(term) ||
      v.size.toLowerCase().includes(term) ||
      v.sku_code.toLowerCase().includes(term) ||
      v.price.toString().includes(term)
    );
  });

  return (
    <div className="card">
      <div className="card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h3 className="card-title" style={{ margin: 0 }}>Current Inventory</h3>
          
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
          </div>
        </div>
        
        <div className="table-container" style={{ boxShadow: 'none' }}>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Color</th>
                <th>Size</th>
                <th>Price</th>
                <th>SKU</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVariants.map(variant => (
                <tr key={variant.id}>
                  <td style={{ fontWeight: 500 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {variant.productImage ? (
                        <img src={variant.productImage} alt="" style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }} />
                      ) : (
                        <div style={{ width: '40px', height: '40px', backgroundColor: '#eee', borderRadius: '4px' }}></div>
                      )}
                      {variant.productTitle}
                    </div>
                  </td>
                  <td>{variant.color}</td>
                  <td>{variant.size}</td>
                  <td>${variant.price.toFixed(2)}</td>
                  <td style={{ fontFamily: 'monospace' }}>{variant.sku_code}</td>
                  <td>
                    <span className={`badge ${variant.stock > 5 ? 'badge-in-stock' : 'badge-low-stock'}`}>
                      {variant.stock}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.25rem 0.5rem' }}
                        onClick={() => updateStock(variant.id, -1)}
                        disabled={variant.stock <= 0}
                      >
                        <Minus size={14} />
                      </button>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '0.25rem 0.5rem' }}
                        onClick={() => updateStock(variant.id, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredVariants.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No inventory items found matching your search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminInventory;
