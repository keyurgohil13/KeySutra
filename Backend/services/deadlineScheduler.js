const Task = require('../models/task');
const AppSettings = require('../models/appSettings');
const { notifyMany } = require('./notificationService');

let schedulerTimer = null;

const getOrCreateSettings = async () => {
  let settings = await AppSettings.findOne({ key: 'global' });
  if (!settings) {
    settings = await AppSettings.create({ key: 'global' });
  }
  return settings;
};

const runDeadlineCheck = async () => {
  const settings = await getOrCreateSettings();
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10);
  const leadMs = (settings.reminderLeadHours || 24) * 60 * 60 * 1000;
  const upcomingCutoff = new Date(now.getTime() + leadMs);

  let createdCount = 0;

  const approachingTasks = await Task.find({
    status: { $ne: 'Completed' },
    dueDate: { $gte: now, $lte: upcomingCutoff },
    assignees: { $exists: true, $not: { $size: 0 } },
  }).lean();

  for (const task of approachingTasks) {
    const hoursLeft = Math.max(
      1,
      Math.round((new Date(task.dueDate).getTime() - now.getTime()) / (60 * 60 * 1000))
    );
    const created = await notifyMany(task.assignees, (recipientId) => ({
      recipientModel: 'Employee',
      type: 'deadline_approaching',
      title: 'Upcoming Task Deadline',
      message: `"${task.title}" is due in ~${hoursLeft} hour(s).`,
      task: task._id,
      actorName: 'Deadline Tracker',
      dedupeKey: `deadline_approaching:${task._id}:${recipientId}:${dateStamp}`,
    }));
    createdCount += created.length;
  }

  if (settings.overdueRemindersEnabled !== false) {
    const overdueTasks = await Task.find({
      status: { $ne: 'Completed' },
      dueDate: { $lt: now },
      assignees: { $exists: true, $not: { $size: 0 } },
    }).lean();

    for (const task of overdueTasks) {
      const created = await notifyMany(task.assignees, (recipientId) => ({
        recipientModel: 'Employee',
        type: 'task_overdue',
        title: 'Task Overdue',
        message: `"${task.title}" has passed its due date (${new Date(task.dueDate).toLocaleDateString()}).`,
        task: task._id,
        actorName: 'Deadline Tracker',
        dedupeKey: `task_overdue:${task._id}:${recipientId}:${dateStamp}`,
      }));
      createdCount += created.length;
    }
  }

  return {
    checkedAt: now.toISOString(),
    approachingCount: approachingTasks.length,
    notificationsCreated: createdCount,
  };
};

const startDeadlineScheduler = async () => {
  stopDeadlineScheduler();
  try {
    const settings = await getOrCreateSettings();
    const intervalMs = Math.max(1, settings.reminderIntervalMinutes || 15) * 60 * 1000;
    await runDeadlineCheck();
    schedulerTimer = setInterval(() => {
      runDeadlineCheck().catch((err) => {
        console.error('Scheduled deadline check failed:', err.message);
      });
    }, intervalMs);
    if (typeof schedulerTimer.unref === 'function') {
      schedulerTimer.unref();
    }
  } catch (error) {
    console.error('Failed to start deadline scheduler:', error.message);
  }
};

const stopDeadlineScheduler = () => {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
};

module.exports = {
  getOrCreateSettings,
  runDeadlineCheck,
  startDeadlineScheduler,
  stopDeadlineScheduler,
};
