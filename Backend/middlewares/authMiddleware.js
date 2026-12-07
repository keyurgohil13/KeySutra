const jwt = require('jsonwebtoken');
const Employee = require('../models/employee');
const Admin = require('../models/admin');
const Team = require('../models/team');

const resolveAccessRole = (userDoc, userType) => {
  if (userType === 'Admin') return 'Admin';
  if (userDoc.accessRole && ['Admin', 'Editor', 'Viewer'].includes(userDoc.accessRole)) {
    return userDoc.accessRole;
  }
  if (typeof userDoc.role === 'string' && userDoc.role.trim().toLowerCase() === 'admin') {
    return 'Admin';
  }
  return 'Editor';
};

const loadAuthenticatedUser = async (payload) => {
  if (!payload || !payload.id) return null;

  let userDoc = null;
  let userType = payload.userType === 'Admin' ? 'Admin' : 'Employee';

  if (userType === 'Admin') {
    userDoc = await Admin.findById(payload.id).select('-password').lean();
    if (!userDoc) {
      userDoc = await Employee.findById(payload.id).select('-password').lean();
      if (userDoc) userType = 'Employee';
    }
  } else {
    userDoc = await Employee.findById(payload.id).select('-password').lean();
    if (!userDoc) {
      userDoc = await Admin.findById(payload.id).select('-password').lean();
      if (userDoc) userType = 'Admin';
    }
  }

  if (!userDoc || userDoc.isActive === false) {
    return null;
  }

  const accessRole = resolveAccessRole(userDoc, userType);
  const teams =
    userType === 'Employee'
      ? await Team.find({ members: userDoc._id }).select('_id name').lean()
      : [];

  return {
    id: String(userDoc._id),
    username: userDoc.username,
    name: userDoc.name,
    role: userDoc.role || accessRole,
    accessRole,
    userType,
    teamIds: teams.map((t) => String(t._id)),
  };
};

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'NO_TOKEN',
        message: 'Authentication required. Please log in.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error.',
      });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await loadAuthenticatedUser(payload);

    if (!user) {
      return res.status(401).json({
        success: false,
        code: 'USER_INACTIVE',
        message: 'Account not found or deactivated. Please log in again.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        message: 'Session expired. Please log in again.',
      });
    }
    return res.status(401).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Invalid authentication token.',
    });
  }
};

const requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    if (!allowedRoles.includes(req.user.accessRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    next();
  };
};

module.exports = {
  authenticate,
  requireRoles,
  loadAuthenticatedUser,
  resolveAccessRole,
};
