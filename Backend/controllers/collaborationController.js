const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Task = require('../models/task');
const Comment = require('../models/comment');
const Attachment = require('../models/attachment');
const Employee = require('../models/employee');
const { UPLOAD_DIR } = require('../middlewares/uploadMiddleware');
const { canAccessTask, extractId } = require('../services/accessService');
const { notifyMany } = require('../services/notificationService');
const { logTaskActivity } = require('../services/activityService');
const { emitToTaskSubscribers } = require('../socket');

const parseMentions = async (content) => {
  const matches = content.match(/@([a-zA-Z0-9._-]+)/g);
  if (!matches || matches.length === 0) return [];
  const tokens = matches.map((m) => m.slice(1).toLowerCase());
  const employees = await Employee.find({
    isActive: { $ne: false },
    $or: [
      { username: { $in: tokens } },
      { name: { $in: tokens.map((t) => new RegExp(`^${t}`, 'i')) } },
    ],
  })
    .select('_id username name')
    .lean();
  return employees;
};

exports.listComments = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }
    const task = await Task.findById(taskId).lean();
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    if (!canAccessTask(req.user, task)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    const comments = await Comment.find({ task: taskId }).sort({ createdAt: 1 }).lean();
    return res.status(200).json({ success: true, comments });
  } catch (error) {
    console.error('List comments error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to fetch comments' });
  }
};

exports.createComment = async (req, res) => {
  try {
    const { taskId } = req.params;
    const content = (req.body.content || '').trim();
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }
    if (!content || content.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Comment content is required and must be under 2000 characters.',
      });
    }

    const task = await Task.findById(taskId).lean();
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });
    if (!canAccessTask(req.user, task)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const mentionedEmployees = await parseMentions(content);
    const mentionIds = mentionedEmployees.map((e) => e._id);

    const comment = await Comment.create({
      task: taskId,
      author: req.user.id,
      authorModel: req.user.userType === 'Admin' ? 'Admin' : 'Employee',
      authorName: req.user.name || req.user.username,
      content,
      mentions: mentionIds,
    });

    const plain = comment.toObject();
    await logTaskActivity({
      task,
      user: req.user,
      action: 'comment_added',
      details: `Commented: "${content.slice(0, 80)}${content.length > 80 ? '...' : ''}"`,
    });

    const mentionIdStrings = mentionIds
      .map((id) => String(id))
      .filter((id) => id !== String(req.user.id));

    if (mentionIdStrings.length > 0) {
      await notifyMany(mentionIdStrings, () => ({
        recipientModel: 'Employee',
        type: 'mention',
        title: 'You Were Mentioned',
        message: `${req.user.name} mentioned you in "${task.title}": "${content.slice(0, 90)}"`,
        task: task._id,
        actorName: req.user.name,
      }));
    }

    const participantIds = new Set((task.assignees || []).map((a) => String(a)));
    if (task.createdByModel === 'Employee' && task.createdBy) {
      participantIds.add(String(extractId(task.createdBy)));
    }
    participantIds.delete(String(req.user.id));
    mentionIdStrings.forEach((mid) => participantIds.delete(mid));

    if (participantIds.size > 0) {
      await notifyMany(Array.from(participantIds), () => ({
        recipientModel: 'Employee',
        type: 'comment_added',
        title: 'New Comment on Task',
        message: `${req.user.name} commented on "${task.title}".`,
        task: task._id,
        actorName: req.user.name,
      }));
    }

    emitToTaskSubscribers(task, 'comment:created', { taskId: String(task._id), comment: plain });

    return res.status(201).json({
      success: true,
      comment: plain,
      message: 'Comment added!',
    });
  } catch (error) {
    console.error('Create comment error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to add comment' });
  }
};

exports.updateComment = async (req, res) => {
  try {
    const { taskId, commentId } = req.params;
    const content = (req.body.content || '').trim();
    if (!mongoose.Types.ObjectId.isValid(taskId) || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }
    if (!content || content.length > 2000) {
      return res.status(400).json({
        success: false,
        message: 'Comment content must be between 1 and 2000 characters.',
      });
    }

    const [task, comment] = await Promise.all([
      Task.findById(taskId).lean(),
      Comment.findOne({ _id: commentId, task: taskId }),
    ]);
    if (!task || !comment) {
      return res.status(404).json({ success: false, message: 'Comment or task not found' });
    }

    const isOwner = String(comment.author) === String(req.user.id);
    if (!isOwner && req.user.accessRole !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own comments.',
      });
    }

    comment.content = content;
    comment.isEdited = true;
    await comment.save();

    const plain = comment.toObject();
    emitToTaskSubscribers(task, 'comment:updated', { taskId: String(task._id), comment: plain });

    return res.status(200).json({ success: true, comment: plain, message: 'Comment updated' });
  } catch (error) {
    console.error('Update comment error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update comment' });
  }
};

exports.deleteComment = async (req, res) => {
  try {
    const { taskId, commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(taskId) || !mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }

    const [task, comment] = await Promise.all([
      Task.findById(taskId).lean(),
      Comment.findOne({ _id: commentId, task: taskId }),
    ]);
    if (!task || !comment) {
      return res.status(404).json({ success: false, message: 'Comment or task not found' });
    }

    const isOwner = String(comment.author) === String(req.user.id);
    if (!isOwner && req.user.accessRole !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this comment.',
      });
    }

    await Comment.deleteOne({ _id: commentId });
    emitToTaskSubscribers(task, 'comment:deleted', {
      taskId: String(task._id),
      commentId: String(commentId),
    });

    return res.status(200).json({ success: true, message: 'Comment deleted' });
  } catch (error) {
    console.error('Delete comment error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete comment' });
  }
};

exports.uploadAttachment = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(taskId)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }

    const task = await Task.findById(taskId).lean();
    if (!task) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Task not found' });
    }
    if (!canAccessTask(req.user, task)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const attachment = await Attachment.create({
      task: taskId,
      uploadedBy: req.user.id,
      uploadedByModel: req.user.userType === 'Admin' ? 'Admin' : 'Employee',
      uploadedByName: req.user.name || req.user.username,
      originalName: req.file.originalname,
      storedName: req.file.filename,
      mimeType: req.file.mimetype || 'application/octet-stream',
      size: req.file.size,
    });

    const plain = attachment.toObject();
    await logTaskActivity({
      task,
      user: req.user,
      action: 'attachment_uploaded',
      details: `Uploaded "${attachment.originalName}" (${Math.ceil(attachment.size / 1024)} KB)`,
    });

    emitToTaskSubscribers(task, 'attachment:created', {
      taskId: String(task._id),
      attachment: plain,
    });

    return res.status(201).json({
      success: true,
      attachment: plain,
      message: 'File uploaded successfully!',
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Upload attachment error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to upload file' });
  }
};

exports.downloadAttachment = async (req, res) => {
  try {
    const { taskId, attachmentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(taskId) || !mongoose.Types.ObjectId.isValid(attachmentId)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }

    const [task, attachment] = await Promise.all([
      Task.findById(taskId).lean(),
      Attachment.findOne({ _id: attachmentId, task: taskId }).lean(),
    ]);

    if (!task || !attachment) {
      return res.status(404).json({ success: false, message: 'Attachment not found' });
    }
    if (!canAccessTask(req.user, task)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to download this file.',
      });
    }

    const safeFileName = path.basename(attachment.storedName);
    const fullPath = path.join(UPLOAD_DIR, safeFileName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ success: false, message: 'File missing on server' });
    }

    return res.download(fullPath, attachment.originalName);
  } catch (error) {
    console.error('Download attachment error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to download file' });
  }
};

exports.deleteAttachment = async (req, res) => {
  try {
    const { taskId, attachmentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(taskId) || !mongoose.Types.ObjectId.isValid(attachmentId)) {
      return res.status(400).json({ success: false, message: 'Invalid ID' });
    }

    const [task, attachment] = await Promise.all([
      Task.findById(taskId).lean(),
      Attachment.findOne({ _id: attachmentId, task: taskId }),
    ]);

    if (!task || !attachment) {
      return res.status(404).json({ success: false, message: 'Attachment not found' });
    }

    const isOwner = String(attachment.uploadedBy) === String(req.user.id);
    if (!isOwner && req.user.accessRole !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this attachment.',
      });
    }

    const fullPath = path.join(UPLOAD_DIR, path.basename(attachment.storedName));
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    await Attachment.deleteOne({ _id: attachmentId });
    await logTaskActivity({
      task,
      user: req.user,
      action: 'attachment_deleted',
      details: `Removed attachment "${attachment.originalName}"`,
    });

    emitToTaskSubscribers(task, 'attachment:deleted', {
      taskId: String(task._id),
      attachmentId: String(attachmentId),
    });

    return res.status(200).json({ success: true, message: 'Attachment deleted' });
  } catch (error) {
    console.error('Delete attachment error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete attachment' });
  }
};
