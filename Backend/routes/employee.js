const express = require('express');
const createEmployeeController = require('../controllers/createEmployeeController');
const loginEmployeeController = require('../controllers/loginEmployeeController');
const verifyToken = require('../controllers/verifyToken');
const { employeeDetails } = require('../controllers/employeeDetails');
const { fetchAllEmployee } = require('../controllers/fetchAllEmployee');
const { authenticate } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/createEmployee', createEmployeeController);
router.post('/loginEmployee', loginEmployeeController);
router.post('/verify-token', verifyToken);
router.get('/me', authenticate, (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});
router.get('/employee-dashboard', authenticate, employeeDetails);
router.get('/allEmployees', authenticate, fetchAllEmployee);
router.post('/logout', authenticate, (_req, res) => {
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
