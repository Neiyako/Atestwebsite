const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/categories', async (req, res) => {
  const [rows] = await db.execute('SELECT * FROM categories');
  res.json(rows);
});

router.get('/', async (req, res) => {
  const { keyword, category_id } = req.query;
  let sql = `
    SELECT p.*, c.name as category_name, u.username as seller_name, u.phone as seller_phone, u.wechat as seller_wechat 
    FROM products p 
    JOIN categories c ON p.category_id = c.id 
    JOIN users u ON p.seller_id = u.id 
    WHERE p.status = 1
  `;
  const params = [];

  if (category_id) { sql += ' AND p.category_id = ?'; params.push(category_id); }
  if (keyword) { sql += ' AND (p.title LIKE ? OR p.description LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }
  sql += ' ORDER BY p.created_at DESC';

  const [rows] = await db.execute(sql, params);
  res.json(rows);
});

router.post('/', auth, upload.array('images', 3), async (req, res) => {
  const { title, description, price, category_id } = req.body;
  const imagePaths = req.files ? req.files.map(f => `/uploads/${f.filename}`) : [];

  try {
    await db.execute(
      'INSERT INTO products (title, description, price, images, category_id, seller_id) VALUES (?, ?, ?, ?, ?, ?)',
      [title, description, price, JSON.stringify(imagePaths), category_id, req.user.id]
    );
    res.status(201).json({ message: '发布成功' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
