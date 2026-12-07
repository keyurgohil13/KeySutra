const mongoose = require('mongoose');
const Notification = require('../models/notification');
const { runDeadlineCheck } = require('../services/deadlineScheduler');
const { emitToUser } = require('../socket');

exports.listNotifications = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 40));
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user.id })
        .populate('task', 'title status priority dueDate')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      Notification.countDocuments({ recipient: req.user.id, isRead: false }),
    ]);

    return res.status(200).json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('List notifications error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load notifications' });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid notification ID' });
    }

    const updated = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user.id },
      { isRead: true, readAt: new Date() },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    emitToUser(req.user.id, 'notification:read', { id: String(id) });

    return res.status(200).json({
      success: true,
      notification: updated,
    });
  } catch (error) {
    console.error('Mark notification read error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update notification' });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    emitToUser(req.user.id, 'notification:readAll', {});

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update notifications' });
  }
};

exports.triggerReminders = async (_req, res) => {
  try {
    const result = await runDeadlineCheck();
    return res.status(200).json({
      success: true,
      result,
      message: 'Deadline reminder check completed.',
    });
  } catch (error) {
    console.error('Trigger reminders error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to run deadline check' });
  }
};
