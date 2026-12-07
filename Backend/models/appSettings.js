const mongoose = require('mongoose');

const appSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'global',
    },
    reminderLeadHours: {
      type: Number,
      default: 24,
      min: 1,
      max: 168,
    },
    reminderIntervalMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 1440,
    },
    overdueRemindersEnabled: {
      type: Boolean,
      default: true,
    },
    emailNotificationsEnabled: {
      type: Boolean,
      default: false,
    },
    updatedBy: {
      type: String,
      default: 'System',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AppSettings', appSettingsSchema);
