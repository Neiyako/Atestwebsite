const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

router.post('/register', async (req, res) => {
  const { username, password, phone, wechat } = req.body;
  if (!username || !password || !phone) return res.status(400).json({ message: '缺少必填字段' });

  try {
    const [exist] = await db.execute('SELECT id FROM users WHERE username = ?', [username]);
    if (exist.length > 0) return res.status(400).json({ message: '用户名已存在' });

    const hashed = await bcrypt.hash(password, 10);
    await db.execute(
      'INSERT INTO users (username, password, phone, wechat) VALUES (?, ?, ?, ?)',
      [username, hashed, phone, wechat || '']
    );
    res.status(201).json({ message: '注册成功' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0) return res.status(400).json({ message: '账号或密码错误' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: '账号或密码错误' });

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET || 'super_market_secret_key_2026',
      { expiresIn: '7d' }
    );
    res.json({ token, username: user.username });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
