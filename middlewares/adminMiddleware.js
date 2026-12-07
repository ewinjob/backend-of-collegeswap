const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({ error: 'Admin sign-in is required.' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== 'admin' || payload.userId !== 'admin') {
      return res.status(403).json({ error: 'Admin access required.' });
    }
    req.payload = 'admin';
    req.role = 'admin';
    next();
  } catch {
    return res.status(401).json({ error: 'Admin session expired. Please sign in again.' });
  }
};
