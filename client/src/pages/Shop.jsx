import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API_BASE_URL from '../apiConfig';

const Shop = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/products`)
      .then(res => res.json())
      .then(data => {
        setProducts(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch products', err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading amazing shoes...</div>;

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700 }}>New Arrivals</h1>
        <p style={{ color: 'var(--text-muted)' }}>Discover our latest collection of premium footwear.</p>
      </div>

      <div className="grid grid-cols-3">
        {products.map(product => {
          // Aggregate data
          const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);
          const colors = [...new Set(product.variants.map(v => v.color))];
          const sizes = [...new Set(product.variants.map(v => v.size))];
          const minPrice = Math.min(...product.variants.map(v => v.price));

          return (
            <div className="card" key={product.id}>
              <Link to={`/product/${product.id}`}>
                <div className="card-img-wrapper">
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.title} className="card-img" />
                  ) : (
                    <div className="card-img" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#e9ecef', color: '#adb5bd' }}>
                      No Image
                    </div>
                  )}
                </div>
              </Link>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <Link to={`/product/${product.id}`}>
                    <h3 className="card-title" style={{ margin: 0, transition: 'color 0.2s' }}>{product.title}</h3>
                  </Link>
                  <span style={{ fontWeight: 600, fontSize: '1.2rem', whiteSpace: 'nowrap' }}>
                    From ${minPrice.toFixed(2)}
                  </span>
                </div>
                <p className="card-text" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {product.description}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  <span className="badge" style={{ backgroundColor: '#f1f3f5', color: '#495057' }}>{colors.length} Colors</span>
                  <span className="badge" style={{ backgroundColor: '#f1f3f5', color: '#495057' }}>{sizes.length} Sizes</span>
                  {totalStock > 0 
                    ? <span className="badge badge-in-stock">Total Stock: {totalStock}</span>
                    : <span className="badge badge-low-stock">Out of Stock</span>
                  }
                </div>
                <Link to={`/product/${product.id}`} className="btn btn-primary" style={{ width: '100%', textAlign: 'center' }}>
                  View Details
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Shop;
