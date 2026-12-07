const express = require('express');
const { getAnalytics } = require('../controllers/analyticsController');
const { authenticate } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/analytics', authenticate, getAnalytics);

module.exports = router;
