import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Upload } from 'lucide-react';
import API_BASE_URL from '../apiConfig';

const AdminEditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  const [existingImageUrl, setExistingImageUrl] = useState('');
  const [mainImageFile, setMainImageFile] = useState(null);
  
  const [colorGroups, setColorGroups] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const mainFileInputRef = useRef(null);

  useEffect(() => {
    fetch(`http://localhost:3001/api/products/${id}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error) {
          setTitle(data.title);
          setDescription(data.description);
          setExistingImageUrl(data.image_url);
          
          // Reverse-engineer flat variants into color groups
          const grouped = {};
          data.variants.forEach(v => {
            if (!grouped[v.color]) {
              grouped[v.color] = {
                color: v.color,
                price: v.price, // Save price at group level
                existingImageUrl: v.image_url,
                imageFile: null,
                sizes: []
              };
            }
            grouped[v.color].sizes.push({
              size: v.size,
              stock: v.stock,
              sku_code: v.sku_code
            });
          });
          
          const groupsArray = Object.values(grouped);
          setColorGroups(groupsArray.length > 0 ? groupsArray : [
            { color: '', price: 0, imageFile: null, existingImageUrl: null, sizes: [{ size: '', stock: 0, sku_code: '' }] }
          ]);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  const addColorGroup = () => {
    setColorGroups([
      ...colorGroups,
      { color: '', price: 0, imageFile: null, existingImageUrl: null, sizes: [{ size: '', stock: 0, sku_code: '' }] }
    ]);
  };

  const removeColorGroup = (groupIndex) => {
    setColorGroups(colorGroups.filter((_, i) => i !== groupIndex));
  };

  const handleGroupChange = (groupIndex, field, value) => {
    const newGroups = [...colorGroups];
    newGroups[groupIndex][field] = value;
    setColorGroups(newGroups);
  };

  const addSizeToGroup = (groupIndex) => {
    const newGroups = [...colorGroups];
    newGroups[groupIndex].sizes.push({ size: '', stock: 0, sku_code: '' });
    setColorGroups(newGroups);
  };

  const removeSizeFromGroup = (groupIndex, sizeIndex) => {
    const newGroups = [...colorGroups];
    newGroups[groupIndex].sizes = newGroups[groupIndex].sizes.filter((_, i) => i !== sizeIndex);
    setColorGroups(newGroups);
  };

  const handleSizeChange = (groupIndex, sizeIndex, field, value) => {
    const newGroups = [...colorGroups];
    newGroups[groupIndex].sizes[sizeIndex][field] = value;
    setColorGroups(newGroups);
  };

  const generateSKU = (groupIndex, sizeIndex) => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const sku = `SHOE-${randomNum}`;
    handleSizeChange(groupIndex, sizeIndex, 'sku_code', sku);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!existingImageUrl && !mainImageFile) {
      alert("Please upload a main product image.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Upload Main Image if changed
      let finalMainImageUrl = existingImageUrl;
      if (mainImageFile) {
        const mainFormData = new FormData();
        mainFormData.append('image', mainImageFile);

        const mainUploadRes = await fetch('http://localhost:3001/api/upload', {
          method: 'POST',
          body: mainFormData
        });
        const mainUploadData = await mainUploadRes.json();
        if (mainUploadData.error) throw new Error(mainUploadData.error);
        finalMainImageUrl = mainUploadData.image_url;
      }

      // 2. Upload Variant Images and Flatten
      let flatVariants = [];
      
      for (const group of colorGroups) {
        let groupImageUrl = group.existingImageUrl;
        
        if (group.imageFile) {
          const groupFormData = new FormData();
          groupFormData.append('image', group.imageFile);
          const groupUploadRes = await fetch('http://localhost:3001/api/upload', { method: 'POST', body: groupFormData });
          const groupUploadData = await groupUploadRes.json();
          if (!groupUploadData.error) {
            groupImageUrl = groupUploadData.image_url;
          }
        }

        for (const sizeObj of group.sizes) {
          flatVariants.push({
            color: group.color,
            image_url: groupImageUrl,
            size: sizeObj.size,
            price: group.price,
            stock: sizeObj.stock,
            sku_code: sizeObj.sku_code
          });
        }
      }

      // 3. Submit Update Product Data
      const productRes = await fetch(`http://localhost:3001/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          image_url: finalMainImageUrl,
          variants: flatVariants
        })
      });
      const productData = await productRes.json();

      if (productData.error) throw new Error(productData.error);

      alert('Product updated successfully!');
      navigate('/admin/products');

    } catch (err) {
      alert(err.message || 'Failed to update product');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div>Loading product...</div>;

  return (
    <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 className="card-title" style={{ margin: 0 }}>Edit Product</h3>
          <button onClick={() => navigate('/admin/products')} className="btn btn-secondary" style={{ padding: '0.4rem 1rem' }}>Cancel</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2" style={{ gap: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '2px dashed var(--border-color)', borderRadius: '8px', padding: '2rem', cursor: 'pointer', backgroundColor: '#f8f9fa' }} onClick={() => mainFileInputRef.current.click()}>
              <input 
                type="file" 
                ref={mainFileInputRef} 
                style={{ display: 'none' }} 
                accept="image/*"
                onChange={(e) => setMainImageFile(e.target.files[0])}
              />
              {mainImageFile ? (
                <div style={{ textAlign: 'center' }}>
                  <img src={URL.createObjectURL(mainImageFile)} alt="Preview" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '4px', marginBottom: '1rem' }} />
                  <p style={{ color: 'var(--primary-color)', fontWeight: 500, margin: 0 }}>Change Main Image</p>
                </div>
              ) : existingImageUrl ? (
                <div style={{ textAlign: 'center' }}>
                  <img src={existingImageUrl} alt="Current" style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '4px', marginBottom: '1rem' }} />
                  <p style={{ color: 'var(--primary-color)', fontWeight: 500, margin: 0 }}>Upload New Main Image</p>
                </div>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  <Upload size={32} style={{ marginBottom: '0.5rem' }} />
                  <p style={{ margin: 0 }}>Upload Main Image</p>
                </div>
              )}
            </div>

            <div>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  required 
                />
              </div>
              
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Description</label>
                <textarea 
                  className="form-control" 
                  rows="4" 
                  value={description} 
                  onChange={e => setDescription(e.target.value)}
                ></textarea>
              </div>
            </div>
          </div>

          <hr style={{ margin: '2rem 0', borderTop: '1px solid var(--border-color)' }} />
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <h4 style={{ margin: 0 }}>Colors & Sizes</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>Group your sizes by color to avoid uploading the same photo multiple times.</p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={addColorGroup} style={{ padding: '0.5rem 1rem' }}>
              <Plus size={16} /> Add Color Group
            </button>
          </div>

          {colorGroups.map((group, groupIndex) => (
            <div key={groupIndex} style={{ backgroundColor: '#f8f9fa', padding: '1.5rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid var(--border-color)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                <div style={{ display: 'flex', gap: '1rem', flex: 1 }}>
                  <div style={{ flex: 1.5 }}>
                    <label className="form-label">Color Name</label>
                    <input type="text" className="form-control" value={group.color} onChange={e => handleGroupChange(groupIndex, 'color', e.target.value)} required placeholder="e.g. Khaki" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label className="form-label">Price ($)</label>
                    <input type="number" step="0.01" className="form-control" value={group.price} onChange={e => handleGroupChange(groupIndex, 'price', parseFloat(e.target.value))} required />
                  </div>
                  <div style={{ flex: 1.5 }}>
                    <label className="form-label">Color Photo</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {group.existingImageUrl && !group.imageFile && <img src={group.existingImageUrl} alt="" style={{ height: '38px', borderRadius: '4px' }} />}
                      <input type="file" className="form-control" accept="image/*" onChange={e => handleGroupChange(groupIndex, 'imageFile', e.target.files[0])} style={{ padding: '0.5rem' }} />
                    </div>
                  </div>
                </div>
                {colorGroups.length > 1 && (
                  <button type="button" onClick={() => removeColorGroup(groupIndex)} style={{ color: 'var(--danger-color)', background: 'none', marginLeft: '1rem', marginTop: '2rem' }}>
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
              
              <div style={{ paddingLeft: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Sizes for this color</span>
                  <button type="button" onClick={() => addSizeToGroup(groupIndex)} style={{ background: 'none', color: 'var(--primary-color)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Plus size={14} /> Add Size
                  </button>
                </div>

                {group.sizes.map((sizeObj, sizeIndex) => (
                  <div key={sizeIndex} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginBottom: '0.75rem', backgroundColor: '#fff', padding: '1rem', borderRadius: '6px', border: '1px solid #e9ecef' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Size</label>
                      <input type="text" className="form-control" style={{ padding: '0.5rem', fontSize: '0.9rem' }} value={sizeObj.size} onChange={e => handleSizeChange(groupIndex, sizeIndex, 'size', e.target.value)} required />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Stock</label>
                      <input type="number" className="form-control" style={{ padding: '0.5rem', fontSize: '0.9rem' }} value={sizeObj.stock} onChange={e => handleSizeChange(groupIndex, sizeIndex, 'stock', parseInt(e.target.value, 10))} required />
                    </div>
                    <div style={{ flex: 1.5 }}>
                      <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SKU Code</label>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        <input type="text" className="form-control" style={{ padding: '0.5rem', fontSize: '0.9rem' }} value={sizeObj.sku_code} onChange={e => handleSizeChange(groupIndex, sizeIndex, 'sku_code', e.target.value)} required />
                        <button type="button" className="btn btn-secondary" style={{ padding: '0.5rem', fontSize: '0.8rem' }} onClick={() => generateSKU(groupIndex, sizeIndex)}>Gen</button>
                      </div>
                    </div>
                    
                    {group.sizes.length > 1 && (
                      <button type="button" onClick={() => removeSizeFromGroup(groupIndex, sizeIndex)} style={{ color: 'var(--danger-color)', background: 'none', marginTop: '1.2rem', padding: '0.5rem' }}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

            </div>
          ))}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem', padding: '1rem', fontSize: '1.1rem' }} disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Update Product'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminEditProduct;
