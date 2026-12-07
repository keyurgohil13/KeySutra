const {
  getOrCreateSettings,
  startDeadlineScheduler,
} = require('../services/deadlineScheduler');

exports.getSettings = async (_req, res) => {
  try {
    const settings = await getOrCreateSettings();
    return res.status(200).json({
      success: true,
      settings,
      smtpConfigured: Boolean(
        process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
      ),
    });
  } catch (error) {
    console.error('Get settings error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load settings' });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const {
      reminderLeadHours,
      reminderIntervalMinutes,
      overdueRemindersEnabled,
      emailNotificationsEnabled,
    } = req.body;

    if (reminderLeadHours !== undefined) {
      const hours = Number(reminderLeadHours);
      if (Number.isNaN(hours) || hours < 1 || hours > 168) {
        return res.status(400).json({
          success: false,
          message: 'Reminder lead hours must be between 1 and 168.',
        });
      }
      settings.reminderLeadHours = hours;
    }

    if (reminderIntervalMinutes !== undefined) {
      const mins = Number(reminderIntervalMinutes);
      if (Number.isNaN(mins) || mins < 1 || mins > 1440) {
        return res.status(400).json({
          success: false,
          message: 'Reminder interval minutes must be between 1 and 1440.',
        });
      }
      settings.reminderIntervalMinutes = mins;
    }

    if (typeof overdueRemindersEnabled === 'boolean') {
      settings.overdueRemindersEnabled = overdueRemindersEnabled;
    }

    if (typeof emailNotificationsEnabled === 'boolean') {
      settings.emailNotificationsEnabled = emailNotificationsEnabled;
    }

    settings.updatedBy = req.user.name || req.user.username;
    await settings.save();

    await startDeadlineScheduler();

    return res.status(200).json({
      success: true,
      settings,
      message: 'Settings updated successfully!',
    });
  } catch (error) {
    console.error('Update settings error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update settings' });
  }
};
