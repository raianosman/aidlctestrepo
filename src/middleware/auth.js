const jwt = require('jsonwebtoken');

function authenticate(event) {
  const header = event.headers?.Authorization || event.headers?.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return { error: { statusCode: 401, message: 'Unauthorized' } };
  }
  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      issuer: process.env.JWT_ISSUER,
    });
    return { user: { userId: decoded.sub } };
  } catch {
    return { error: { statusCode: 401, message: 'Unauthorized' } };
  }
}

module.exports = { authenticate };
