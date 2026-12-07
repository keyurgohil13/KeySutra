const express = require('express');
const router = express.Router();
const {
  createAdmin,
  loginAdmin,
  forgotPassword,
} = require('../controllers/adminAuthController');

router.post('/createAdmin', createAdmin);
router.post('/loginAdmin', loginAdmin);
router.post('/forgot-password', forgotPassword);

module.exports = router;
