const jwt = require('jsonwebtoken');

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  // ✅ If there's no Authorization header, skip authentication
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: decoded.userId };
  } catch (error) {
    // ✅ Invalid token: treat request as unauthenticated
    req.user = null;
  }

  next();
};

module.exports = optionalAuth;
