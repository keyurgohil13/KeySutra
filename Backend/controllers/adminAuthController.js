const Admin = require('../models/admin');
const Employee = require('../models/employee');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { loadAuthenticatedUser } = require('../middlewares/authMiddleware');

exports.createAdmin = async (req, res) => {
  await Promise.all([
    body('name').trim().notEmpty().withMessage('Name is required').run(req),
    body('username').trim().notEmpty().withMessage('Username is required').run(req),
    body('password')
      .notEmpty()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters')
      .run(req),
  ]);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0]?.msg || 'Validation failed',
      errors: errors.array(),
    });
  }

  try {
    const adminCount = await Admin.countDocuments();

    // If an Admin already exists, only an authenticated Admin may create another Admin.
    if (adminCount > 0) {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
      if (!token || !process.env.JWT_SECRET) {
        return res.status(403).json({
          success: false,
          message: 'Administrator authorization required to create admin accounts.',
        });
      }
      try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const requester = await loadAuthenticatedUser(payload);
        if (!requester || requester.accessRole !== 'Admin') {
          return res.status(403).json({
            success: false,
            message: 'Only administrators can create administrator accounts.',
          });
        }
      } catch {
        return res.status(401).json({
          success: false,
          message: 'Invalid or expired authorization token.',
        });
      }
    }

    const name = req.body.name.trim();
    const username = req.body.username.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    const existing = await Admin.findOne({ username });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Admin username already exists.',
      });
    }

    const admin = await Admin.create({
      name,
      username,
      password: hashedPassword,
      accessRole: 'Admin',
    });

    const sanitized = admin.toObject();
    delete sanitized.password;

    return res.status(201).json({
      success: true,
      message: 'Admin created successfully!',
      data: sanitized,
    });
  } catch (error) {
    console.error('Create admin error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.loginAdmin = async (req, res) => {
  try {
    const username = (req.body.username || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide username and password.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error.',
      });
    }

    const admin = await Admin.findOne({ username });
    if (admin) {
      if (admin.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'Administrator account is deactivated.',
        });
      }

      let isMatch = false;
      if (admin.password.startsWith('$2a$') || admin.password.startsWith('$2b$')) {
        isMatch = await bcrypt.compare(password, admin.password);
      } else {
        // Backward compatibility: upgrade legacy plaintext password on valid match
        isMatch = admin.password === password;
        if (isMatch) {
          admin.password = await bcrypt.hash(password, 10);
          await admin.save();
        }
      }

      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid administrator credentials.',
        });
      }

      const token = jwt.sign(
        {
          username: admin.username,
          id: admin._id,
          name: admin.name,
          accessRole: 'Admin',
          userType: 'Admin',
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      const sanitized = admin.toObject();
      delete sanitized.password;

      return res.status(200).json({
        token,
        success: true,
        message: 'Logged in as Admin',
        data: sanitized,
      });
    }

    // Also allow Employees promoted to accessRole === 'Admin' to log in via Admin portal
    const empAdmin = await Employee.findOne({ username, accessRole: 'Admin' });
    if (empAdmin && empAdmin.isActive !== false) {
      const isMatch = await bcrypt.compare(password, empAdmin.password);
      if (isMatch) {
        const token = jwt.sign(
          {
            username: empAdmin.username,
            id: empAdmin._id,
            name: empAdmin.name,
            accessRole: 'Admin',
            userType: 'Employee',
          },
          process.env.JWT_SECRET,
          { expiresIn: '8h' }
        );
        const sanitized = empAdmin.toObject();
        delete sanitized.password;
        return res.status(200).json({
          token,
          success: true,
          message: 'Logged in as Admin',
          data: sanitized,
        });
      }
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid administrator credentials.',
    });
  } catch (error) {
    console.error('Admin login error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

exports.forgotPassword = async (req, res) => {
  await body('email').trim().isEmail().withMessage('Valid email is required').run(req);
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    });
  }

  // Non-enumerating response: never disclose whether account exists.
  return res.status(200).json({
    success: true,
    message:
      'If an account exists for that email, password reset instructions will be sent when email delivery is configured. Otherwise, contact an administrator.',
  });
};
