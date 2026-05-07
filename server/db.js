const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    
    // Create tables
    db.serialize(() => {
      db.run(`
        CREATE TABLE IF NOT EXISTS products (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          image_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS product_variants (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id INTEGER,
          color TEXT,
          size TEXT,
          sku_code TEXT,
          price REAL,
          stock INTEGER DEFAULT 0,
          image_url TEXT,
          FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        )
      `);

      db.run(`
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          variant_id INTEGER,
          quantity INTEGER,
          total_price REAL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (variant_id) REFERENCES product_variants(id)
        )
      `);

      // Insert dummy data if empty
      db.get('SELECT COUNT(*) AS count FROM products', (err, row) => {
        if (!err && row.count === 0) {
            console.log('Inserting dummy data...');
            const insertProduct = db.prepare('INSERT INTO products (title, description, image_url) VALUES (?, ?, ?)');
            insertProduct.run('Classic Sneaker', 'A minimalist classic sneaker for everyday wear.', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=600&auto=format&fit=crop', function(err) {
                if(err) return;
                const productId = this.lastID;
                const insertVariant = db.prepare('INSERT INTO product_variants (product_id, color, size, sku_code, price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)');
                insertVariant.run(productId, 'White', '40', 'CS-WHT-40', 89.99, 10, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=600&auto=format&fit=crop');
                insertVariant.run(productId, 'White', '41', 'CS-WHT-41', 89.99, 5, 'https://images.unsplash.com/photo-1549298916-b41d501d3772?q=80&w=600&auto=format&fit=crop');
                insertVariant.run(productId, 'Black', '40', 'CS-BLK-40', 89.99, 8, 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?q=80&w=600&auto=format&fit=crop');
                insertVariant.finalize();
            });
            insertProduct.finalize();
        }
      });
    });
  }
});

module.exports = db;
