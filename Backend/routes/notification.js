const express = require('express');
const {
  listNotifications,
  markAsRead,
  markAllAsRead,
  triggerReminders,
} = require('../controllers/notificationController');
const { authenticate, requireRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/notifications', authenticate, listNotifications);
router.patch('/notifications/read-all', authenticate, markAllAsRead);
router.patch('/notifications/:id/read', authenticate, markAsRead);
router.post('/notifications/run-reminders', authenticate, requireRoles('Admin'), triggerReminders);

module.exports = router;
