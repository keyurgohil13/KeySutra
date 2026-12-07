const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { authenticate, requireRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/settings', authenticate, requireRoles('Admin'), getSettings);
router.patch('/settings', authenticate, requireRoles('Admin'), updateSettings);

module.exports = router;
