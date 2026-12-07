const Employee = require('../models/employee');
const Task = require('../models/task');
const Project = require('../models/project');
const Team = require('../models/team');
const Comment = require('../models/comment');
const Notification = require('../models/notification');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const { resolveAccessRole } = require('../middlewares/authMiddleware');

exports.listUsers = async (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const accessRole = (req.query.accessRole || '').trim();
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { role: { $regex: search, $options: 'i' } },
      ];
    }
    if (['Admin', 'Editor', 'Viewer'].includes(accessRole)) {
      filter.accessRole = accessRole;
    }

    const users = await Employee.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const normalized = users.map((u) => ({
      ...u,
      accessRole: resolveAccessRole(u, 'Employee'),
    }));

    return res.status(200).json({
      success: true,
      data: normalized,
    });
  } catch (error) {
    console.error('List users error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load users' });
  }
};

exports.createUser = async (req, res) => {
  await Promise.all([
    body('name').trim().notEmpty().withMessage('Name is required').run(req),
    body('username').trim().notEmpty().withMessage('Email/Username is required').run(req),
    body('role').trim().notEmpty().withMessage('Job role is required').run(req),
    body('password')
      .notEmpty()
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters')
      .run(req),
    body('accessRole')
      .optional()
      .isIn(['Admin', 'Editor', 'Viewer'])
      .withMessage('Invalid access role')
      .run(req),
  ]);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0]?.msg || 'Validation error',
      errors: errors.array(),
    });
  }

  try {
    const name = req.body.name.trim();
    const username = req.body.username.trim().toLowerCase();
    const role = req.body.role.trim();
    const accessRole = req.body.accessRole || 'Editor';

    const existing = await Employee.findOne({ username });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email/username already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    const created = await Employee.create({
      name,
      username,
      role,
      accessRole,
      password: hashedPassword,
    });

    const sanitized = created.toObject();
    delete sanitized.password;

    return res.status(201).json({
      success: true,
      data: sanitized,
      message: 'User created successfully!',
    });
  } catch (error) {
    console.error('Admin create user error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create user' });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    const employee = await Employee.findById(targetId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, role, accessRole, isActive, password } = req.body;

    // Prevent self-demotion or self-deactivation
    if (String(employee._id) === String(req.user.id)) {
      if (accessRole && accessRole !== 'Admin') {
        return res.status(403).json({
          success: false,
          message: 'Administrators cannot demote their own access role.',
        });
      }
      if (isActive === false) {
        return res.status(400).json({
          success: false,
          message: 'You cannot deactivate your own active account.',
        });
      }
    }

    if (typeof name === 'string' && name.trim()) {
      employee.name = name.trim();
    }
    if (typeof role === 'string' && role.trim()) {
      employee.role = role.trim();
    }
    if (accessRole !== undefined) {
      if (!['Admin', 'Editor', 'Viewer'].includes(accessRole)) {
        return res.status(400).json({ success: false, message: 'Invalid accessRole value' });
      }
      employee.accessRole = accessRole;
    }
    if (typeof isActive === 'boolean') {
      employee.isActive = isActive;
    }
    if (typeof password === 'string' && password.length > 0) {
      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters',
        });
      }
      employee.password = await bcrypt.hash(password, 10);
    }

    await employee.save();
    const sanitized = employee.toObject();
    delete sanitized.password;

    return res.status(200).json({
      success: true,
      data: sanitized,
      message: 'User updated successfully',
    });
  } catch (error) {
    console.error('Update user error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update user' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const targetId = req.params.id;
    if (String(targetId) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    const employee = await Employee.findById(targetId);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Clean up all references so deleting a user never leaves broken pointers.
    await Promise.all([
      Task.updateMany({ assignees: targetId }, { $pull: { assignees: targetId } }),
      Project.updateMany({ contributors: targetId }, { $pull: { contributors: targetId } }),
      Team.updateMany({ members: targetId }, { $pull: { members: targetId } }),
      Team.updateMany({ lead: targetId }, { $set: { lead: null } }),
      Comment.updateMany({ mentions: targetId }, { $pull: { mentions: targetId } }),
      Notification.deleteMany({ recipient: targetId }),
      Employee.deleteOne({ _id: targetId }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'User deleted and references cleaned up successfully.',
    });
  } catch (error) {
    console.error('Delete user error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
};
