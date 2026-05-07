import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const ProductDetails = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // UI State
  const [selectedColor, setSelectedColor] = useState(null);

  const fetchProduct = () => {
    fetch(`${API_BASE_URL}/api/products/${id}`)
      .then(res => res.json())
      .then(data => {
        setProduct(data);
        if (data && data.variants && data.variants.length > 0) {
          // Auto-select first color
          const colors = [...new Set(data.variants.map(v => v.color))];
          if (colors.length > 0) {
            setSelectedColor(colors[0]);
          }
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProduct();
  }, [id]);

  // Derived state
  const colors = useMemo(() => {
    if (!product) return [];
    // Group by color to get one variant image per color
    const colorMap = {};
    product.variants.forEach(v => {
      if (!colorMap[v.color]) {
        colorMap[v.color] = v.image_url || product.image_url;
      }
    });
    return Object.keys(colorMap).map(color => ({
      name: color,
      image: colorMap[color]
    }));
  }, [product]);

  const variantsForSelectedColor = useMemo(() => {
    if (!product || !selectedColor) return [];
    return product.variants.filter(v => v.color === selectedColor);
  }, [product, selectedColor]);

  const minPrice = useMemo(() => {
    if (!product || product.variants.length === 0) return 0;
    return Math.min(...product.variants.map(v => v.price));
  }, [product]);

  // Main displayed image changes based on selected color
  const displayedImage = useMemo(() => {
    if (!product) return null;
    if (selectedColor) {
      const selectedVariant = product.variants.find(v => v.color === selectedColor && v.image_url);
      if (selectedVariant) return selectedVariant.image_url;
    }
    return product.image_url; // fallback to product main image
  }, [product, selectedColor]);

  if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading details...</div>;
  if (!product || product.error) return <div style={{ padding: '2rem', textAlign: 'center' }}>Product not found.</div>;

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', backgroundColor: '#fff', minHeight: '100vh' }}>
      
      {/* Header */}
      <div style={{ padding: '1rem', borderBottom: '1px solid #eee', display: 'flex', alignItems: 'center' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', color: '#333' }}>
          <ArrowLeft size={24} />
        </Link>
        <span style={{ marginLeft: '1rem', fontWeight: 600, fontSize: '1.1rem' }}>Product Details</span>
      </div>

      <div style={{ padding: '1rem' }}>
        {/* Product Overview */}
        <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', alignItems: 'center' }}>
          <div style={{ width: '120px', height: '120px', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#f0f0f0', flexShrink: 0 }}>
            {displayedImage && <img src={displayedImage} alt={product.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginBottom: '0.25rem' }}>
              <span style={{ color: '#ff5722', fontWeight: 600, fontSize: '1.5rem' }}>¥</span>
              <span style={{ color: '#ff5722', fontWeight: 700, fontSize: '2rem' }}>{minPrice.toFixed(2)}</span>
            </div>
            <p style={{ margin: 0, color: '#888', fontSize: '0.9rem' }}>{product.title}</p>
          </div>
        </div>

        {/* Color Selection */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Color</h3>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {colors.map(color => (
              <div 
                key={color.name}
                onClick={() => setSelectedColor(color.name)}
                style={{
                  padding: '0.75rem 2rem',
                  backgroundColor: selectedColor === color.name ? '#fff' : '#f5f5f5',
                  border: `2px solid ${selectedColor === color.name ? '#ff5722' : 'transparent'}`,
                  color: selectedColor === color.name ? '#ff5722' : '#333',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textAlign: 'center',
                  minWidth: '100px'
                }}
              >
                {color.name}
              </div>
            ))}
          </div>
        </div>

        {/* Size Selection */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>Size</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {variantsForSelectedColor.map(variant => (
              <div key={variant.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f0f0f0', paddingBottom: '1rem' }}>
                <div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '0.25rem' }}>{variant.size}</div>
                  <div style={{ fontSize: '0.85rem', color: '#666', marginBottom: '0.25rem' }}>
                    Code: <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{variant.sku_code}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#888' }}>Inventory {variant.stock}</div>
                </div>
                
                {/* Stock Display */}
                <div style={{ 
                  backgroundColor: '#f5f5f5', 
                  padding: '0.75rem 1.5rem', 
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '1.2rem',
                  minWidth: '80px',
                  textAlign: 'center',
                  color: variant.stock > 0 ? '#333' : '#aaa'
                }}>
                  {variant.stock}
                </div>
              </div>
            ))}
            
            {variantsForSelectedColor.length === 0 && (
              <div style={{ color: '#888', fontStyle: 'italic' }}>No sizes available for this color.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;
