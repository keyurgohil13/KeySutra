const jwt = require('jsonwebtoken');
const { loadAuthenticatedUser } = require('../middlewares/authMiddleware');

const verifyToken = async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token || !process.env.JWT_SECRET) {
      return res.status(401).json({ valid: false, message: 'No token provided' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await loadAuthenticatedUser(payload);
    if (!user) {
      return res.status(401).json({ valid: false, message: 'User not found or inactive' });
    }

    return res.status(200).json({ valid: true, user });
  } catch (error) {
    const code = error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return res.status(401).json({ valid: false, code, message: 'Invalid or expired token' });
  }
};

module.exports = verifyToken;
