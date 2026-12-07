const jwt = require('jsonwebtoken');

// Middleware to verify JWT and protect backend endpoints
const jwtMiddleware = (req, res, next) => {
  console.log('Inside jwtMiddleware verification');

  try {
    // 1. Extract Authorization header (Format: "Bearer <token>")
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      return res.status(401).json({ error: 'Access denied! No authorization token provided.' });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Access denied! Bearer token is missing.' });
    }

    // 2. Verify token against server JWT_SECRET
    const jwtResponse = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Attach decoded student userId to the request
    req.payload = jwtResponse.userId;
    req.role = jwtResponse.role || 'student';

    next();
  } catch (err) {
    console.error('JWT Verification Failed:', err.message);
    return res.status(401).json({
      error: 'Session expired or invalid token. Please log in again.',
      details: err.message
    });
  }
};

module.exports = jwtMiddleware;
