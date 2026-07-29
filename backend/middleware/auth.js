const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: '请先登录' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_market_secret_key_2026');
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ message: '登录已失效，请重新登录' });
  }
};
