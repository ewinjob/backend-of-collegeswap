const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const attemptsByIp = new Map();

function safeEqual(received, expected) {
  const receivedBuffer = Buffer.from(String(received || ''));
  const expectedBuffer = Buffer.from(String(expected || ''));
  return receivedBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}

exports.login = (req, res) => {
  const configuredEmail = process.env.ADMIN_EMAIL;
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredEmail || !configuredPassword || !process.env.JWT_SECRET) {
    return res.status(503).json({ error: 'Admin sign-in is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD, and JWT_SECRET on the server.' });
  }

  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const record = attemptsByIp.get(ip) || { count: 0, lockedUntil: 0 };
  if (Date.now() < record.lockedUntil) return res.status(429).json({ error: 'Too many attempts. Wait 15 minutes before trying again.' });

  const emailMatches = safeEqual(String(req.body.email || '').trim().toLowerCase(), configuredEmail.trim().toLowerCase());
  const passwordMatches = safeEqual(req.body.password, configuredPassword);
  if (!emailMatches || !passwordMatches) {
    record.count += 1;
    if (record.count >= 5) {
      record.count = 0;
      record.lockedUntil = Date.now() + 15 * 60 * 1000;
    }
    attemptsByIp.set(ip, record);
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }

  attemptsByIp.delete(ip);
  const token = jwt.sign({ userId: 'admin', role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '8h' });
  return res.json({ token, admin: { email: configuredEmail.trim().toLowerCase() } });
};

exports.session = (_req, res) => res.json({ authenticated: true });
