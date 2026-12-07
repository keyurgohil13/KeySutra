const Employee = require('../models/employee');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { resolveAccessRole } = require('../middlewares/authMiddleware');

const loginEmployeeController = async (req, res) => {
  try {
    const username = (req.body.username || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/username and password.',
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error.',
      });
    }

    const employee = await Employee.findOne({ username });
    if (!employee) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    if (employee.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    const accessRole = resolveAccessRole(employee, 'Employee');
    const token = jwt.sign(
      {
        username: employee.username,
        id: employee._id,
        name: employee.name,
        accessRole,
        userType: 'Employee',
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    const sanitized = employee.toObject();
    delete sanitized.password;
    sanitized.accessRole = accessRole;

    return res.status(200).json({
      success: true,
      token,
      employee: sanitized,
      message: 'Logged in successfully!',
    });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Login failed due to server error.',
    });
  }
};

module.exports = loginEmployeeController;
