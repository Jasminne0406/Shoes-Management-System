const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configure multer for local file storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, 'uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Admin Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin') {
    res.json({ token: 'admin-token-xyz', user: { username: 'admin' } });
  } else {
    res.status(401).json({ error: 'Invalid username or password' });
  }
});

// Upload image
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const imageUrl = `http://localhost:3001/uploads/${req.file.filename}`;
  res.json({ image_url: imageUrl });
});

// Get all products with variants
app.get('/api/products', (req, res) => {
  const query = `
    SELECT p.id as product_id, p.title, p.description, p.image_url as product_image_url,
           v.id as variant_id, v.color, v.size, v.sku_code, v.price, v.stock, v.image_url as variant_image_url
    FROM products p
    LEFT JOIN product_variants v ON p.id = v.product_id
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const productsMap = {};
    rows.forEach(row => {
      if (!productsMap[row.product_id]) {
        productsMap[row.product_id] = {
          id: row.product_id,
          title: row.title,
          description: row.description,
          image_url: row.product_image_url,
          variants: []
        };
      }
      if (row.variant_id) {
        productsMap[row.product_id].variants.push({
          id: row.variant_id,
          color: row.color,
          size: row.size,
          sku_code: row.sku_code,
          price: row.price,
          stock: row.stock,
          image_url: row.variant_image_url
        });
      }
    });
    
    res.json(Object.values(productsMap));
  });
});

// Get specific product
app.get('/api/products/:id', (req, res) => {
  const productId = req.params.id;
  const query = `
    SELECT p.id as product_id, p.title, p.description, p.image_url as product_image_url,
           v.id as variant_id, v.color, v.size, v.sku_code, v.price, v.stock, v.image_url as variant_image_url
    FROM products p
    LEFT JOIN product_variants v ON p.id = v.product_id
    WHERE p.id = ?
  `;
  
  db.all(query, [productId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    
    const product = {
      id: rows[0].product_id,
      title: rows[0].title,
      description: rows[0].description,
      image_url: rows[0].product_image_url,
      variants: []
    };

    rows.forEach(row => {
      if (row.variant_id) {
        product.variants.push({
          id: row.variant_id,
          color: row.color,
          size: row.size,
          sku_code: row.sku_code,
          price: row.price,
          stock: row.stock,
          image_url: row.variant_image_url
        });
      }
    });
    
    res.json(product);
  });
});

// Create product and variants
app.post('/api/products', (req, res) => {
  const { title, description, image_url, variants } = req.body;
  
  if (!title || !variants || variants.length === 0) {
    return res.status(400).json({ error: 'Title and at least one variant are required' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    const insertProduct = db.prepare('INSERT INTO products (title, description, image_url) VALUES (?, ?, ?)');
    insertProduct.run(title, description, image_url, function(err) {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: err.message });
      }

      const productId = this.lastID;
      const insertVariant = db.prepare('INSERT INTO product_variants (product_id, color, size, sku_code, price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)');
      
      let hasError = false;
      variants.forEach(v => {
        insertVariant.run(productId, v.color, v.size, v.sku_code, v.price, v.stock, v.image_url, (err) => {
          if (err) hasError = true;
        });
      });

      insertVariant.finalize(() => {
        if (hasError) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: 'Failed to insert variants' });
        } else {
          db.run('COMMIT');
          res.status(201).json({ id: productId, message: 'Product created successfully' });
        }
      });
    });
    insertProduct.finalize();
  });
});

// Update product
app.put('/api/products/:id', (req, res) => {
  const productId = req.params.id;
  const { title, description, image_url, variants } = req.body;

  if (!title || !variants || variants.length === 0) {
    return res.status(400).json({ error: 'Title and at least one variant are required' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    // Update main product
    db.run(
      'UPDATE products SET title = ?, description = ?, image_url = ? WHERE id = ?',
      [title, description, image_url, productId],
      function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: err.message });
        }

        // We will just drop all existing variants and recreate them to easily handle updates/deletes/inserts.
        // NOTE: This might orphan rows in orders table depending on sqlite settings, but keeps sync simple.
        db.run('DELETE FROM product_variants WHERE product_id = ?', [productId], (err) => {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: err.message });
          }

          const insertVariant = db.prepare('INSERT INTO product_variants (product_id, color, size, sku_code, price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)');
          let hasError = false;
          
          variants.forEach(v => {
            insertVariant.run(productId, v.color, v.size, v.sku_code, v.price, v.stock, v.image_url, (err) => {
              if (err) hasError = true;
            });
          });

          insertVariant.finalize(() => {
            if (hasError) {
              db.run('ROLLBACK');
              return res.status(500).json({ error: 'Failed to update variants' });
            } else {
              db.run('COMMIT');
              res.json({ message: 'Product updated successfully' });
            }
          });
        });
      }
    );
  });
});

// Delete product
app.delete('/api/products/:id', (req, res) => {
  const productId = req.params.id;
  
  db.run('DELETE FROM products WHERE id = ?', [productId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted successfully' });
  });
});

// Update stock
app.put('/api/variants/:id/stock', (req, res) => {
  const { id } = req.params;
  const { change } = req.body;

  db.run('UPDATE product_variants SET stock = stock + ? WHERE id = ?', [change, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Stock updated successfully', changes: this.changes });
  });
});

// Buy product
app.post('/api/orders', (req, res) => {
  const { variant_id, quantity } = req.body;

  if (!variant_id || !quantity || quantity <= 0) {
    return res.status(400).json({ error: 'Valid variant_id and quantity are required' });
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    db.get('SELECT price, stock FROM product_variants WHERE id = ?', [variant_id], (err, row) => {
      if (err) {
        db.run('ROLLBACK');
        return res.status(500).json({ error: err.message });
      }
      if (!row) {
        db.run('ROLLBACK');
        return res.status(404).json({ error: 'Variant not found' });
      }
      if (row.stock < quantity) {
        db.run('ROLLBACK');
        return res.status(400).json({ error: 'Insufficient stock' });
      }

      const totalPrice = row.price * quantity;

      db.run('INSERT INTO orders (variant_id, quantity, total_price) VALUES (?, ?, ?)', [variant_id, quantity, totalPrice], function(err) {
        if (err) {
          db.run('ROLLBACK');
          return res.status(500).json({ error: err.message });
        }

        db.run('UPDATE product_variants SET stock = stock - ? WHERE id = ?', [quantity, variant_id], function(err) {
          if (err) {
            db.run('ROLLBACK');
            return res.status(500).json({ error: err.message });
          }
          
          db.run('COMMIT');
          res.status(201).json({ message: 'Purchase successful' });
        });
      });
    });
  });
});

// Dashboard stats
app.get('/api/dashboard', (req, res) => {
  const stats = {};
  
  db.serialize(() => {
    db.get('SELECT SUM(total_price) as totalIncome FROM orders', (err, row) => {
      stats.totalIncome = row?.totalIncome || 0;
      
      db.get('SELECT SUM(quantity) as itemsSold FROM orders', (err, row) => {
        stats.itemsSold = row?.itemsSold || 0;
        
        db.all(`
          SELECT p.title, v.color, v.size, v.stock, v.sku_code 
          FROM product_variants v 
          JOIN products p ON v.product_id = p.id 
          WHERE v.stock <= 5
        `, (err, rows) => {
          stats.lowStock = rows || [];
          res.json(stats);
        });
      });
    });
  });
});

// Reports endpoint
app.get('/api/reports', (req, res) => {
  const reports = {};
  
  db.serialize(() => {
    // Total Inventory Value
    db.get('SELECT SUM(stock * price) as totalValue FROM product_variants', (err, row) => {
      reports.totalInventoryValue = row?.totalValue || 0;
      
      // Sales History
      db.all(`
        SELECT o.id, o.quantity, o.total_price, o.created_at, 
               v.color, v.size, v.sku_code, p.title
        FROM orders o
        JOIN product_variants v ON o.variant_id = v.id
        JOIN products p ON v.product_id = p.id
        ORDER BY o.created_at DESC
      `, (err, rows) => {
        reports.sales = rows || [];
        
        // Detailed Inventory
        db.all(`
          SELECT p.title, v.sku_code, v.color, v.size, v.price, v.stock, (v.price * v.stock) as total_value
          FROM product_variants v
          JOIN products p ON v.product_id = p.id
          ORDER BY p.title
        `, (err, inventoryRows) => {
          reports.inventory = inventoryRows || [];
          res.json(reports);
        });
      });
    });
  });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
