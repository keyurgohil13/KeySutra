const Employee = require('../models/employee');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');

const createEmployeeController = async (req, res) => {
  await Promise.all([
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }).run(req),
    body('username')
      .trim()
      .notEmpty()
      .withMessage('Email/Username is required')
      .isLength({ max: 100 })
      .run(req),
    body('role')
      .trim()
      .notEmpty()
      .withMessage('Role / Job Title is required')
      .isLength({ max: 80 })
      .run(req),
    body('password')
      .notEmpty()
      .withMessage('Password is required')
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
    const name = req.body.name.trim();
    const username = req.body.username.trim().toLowerCase();
    const role = req.body.role.trim();
    const password = req.body.password;

    const existingUser = await Employee.findOne({ username });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email/username already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Public self-registration always defaults to least-privilege Viewer role
    // to prevent privilege escalation. Admins can elevate roles later.
    const newEmployee = await Employee.create({
      name,
      username,
      role,
      accessRole: 'Viewer',
      password: hashedPassword,
    });

    const sanitized = newEmployee.toObject();
    delete sanitized.password;

    let token = null;
    if (process.env.JWT_SECRET) {
      token = jwt.sign(
        {
          username: sanitized.username,
          id: sanitized._id,
          name: sanitized.name,
          accessRole: sanitized.accessRole,
          userType: 'Employee',
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );
    }

    return res.status(201).json({
      success: true,
      token,
      data: sanitized,
      message: 'Account created successfully!',
    });
  } catch (error) {
    console.error('Signup error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

module.exports = createEmployeeController;
