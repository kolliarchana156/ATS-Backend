const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;

// 1. Authenticate the JWT
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // Attach the decoded payload (id, role, company_id) to the request object
    req.user = decoded; 
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
  }
};

// 2. Role-Based Access Control (RBAC) Gatekeeper
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    // req.user is guaranteed to exist here because 'authenticate' runs first
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
    }
    next();
  };
};

module.exports = { authenticate, requireRole };