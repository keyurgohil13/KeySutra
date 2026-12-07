const Notification = require('../models/notification');
const AppSettings = require('../models/appSettings');
const Employee = require('../models/employee');
const { emitToUser } = require('../socket');

/**
 * Optional email delivery adapter.
 * When SMTP_HOST, SMTP_USER, SMTP_PASS and emailNotificationsEnabled=true are configured,
 * this hook can dispatch emails via nodemailer or a configured webhook without breaking
 * core notification flows when credentials are absent.
 */
const sendEmailIfConfigured = async ({ recipientId, subject, text }) => {
  try {
    const settings = await AppSettings.findOne({ key: 'global' }).lean();
    if (!settings?.emailNotificationsEnabled) return { sent: false, reason: 'disabled' };
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return { sent: false, reason: 'smtp_not_configured' };
    }

    const employee = await Employee.findById(recipientId).select('username name').lean();
    if (!employee?.username) return { sent: false, reason: 'no_recipient_email' };

    let nodemailer = null;
    try {
      nodemailer = require('nodemailer');
    } catch {
      return { sent: false, reason: 'nodemailer_not_installed' };
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: employee.username,
      subject,
      text,
    });

    return { sent: true };
  } catch (error) {
    console.error('Email notification dispatch error:', error.message);
    return { sent: false, reason: error.message };
  }
};

const createNotification = async ({
  recipient,
  recipientModel = 'Employee',
  type,
  title,
  message,
  task = null,
  actorName = 'System',
  dedupeKey = undefined,
}) => {
  if (!recipient) return null;

  try {
    if (dedupeKey) {
      const existing = await Notification.findOne({ dedupeKey }).lean();
      if (existing) {
        return null;
      }
    }

    const notification = await Notification.create({
      recipient,
      recipientModel,
      type,
      title,
      message,
      task,
      actorName,
      ...(dedupeKey ? { dedupeKey } : {}),
    });

    const populated = await Notification.findById(notification._id)
      .populate('task', 'title status priority dueDate')
      .lean();

    emitToUser(String(recipient), 'notification:new', populated);

    if (recipientModel === 'Employee') {
      sendEmailIfConfigured({
        recipientId: recipient,
        subject: `[KeySutra] ${title}`,
        text: message,
      }).catch(() => { });
    }

    return populated;
  } catch (error) {
    if (error.code === 11000) {
      return null;
    }
    console.error('Failed to create notification:', error.message);
    return null;
  }
};

const notifyMany = async (recipientIds, payloadBuilder) => {
  const uniqueIds = Array.from(
    new Set((recipientIds || []).filter(Boolean).map((id) => String(id)))
  );
  const results = [];
  for (const recipientId of uniqueIds) {
    const payload = payloadBuilder(recipientId);
    if (payload) {
      const created = await createNotification({
        recipient: recipientId,
        ...payload,
      });
      if (created) results.push(created);
    }
  }
  return results;
};

module.exports = {
  createNotification,
  notifyMany,
  sendEmailIfConfigured,
};
