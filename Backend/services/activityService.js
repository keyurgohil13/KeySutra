const ActivityLog = require('../models/activityLog');
const { emitToTaskSubscribers } = require('../socket');

const logTaskActivity = async ({ task, user, action, details = '' }) => {
  if (!task || !user) return null;
  try {
    const entry = await ActivityLog.create({
      task: task._id,
      actor: user.id,
      actorModel: user.userType === 'Admin' ? 'Admin' : 'Employee',
      actorName: user.name || user.username,
      action,
      details,
    });
    const plain = entry.toObject();
    emitToTaskSubscribers(task, 'task:activity', plain);
    return plain;
  } catch (error) {
    console.error('Activity log error:', error.message);
    return null;
  }
};

module.exports = {
  logTaskActivity,
};
