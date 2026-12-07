const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { body, validationResult } = require('express-validator');
const Task = require('../models/task');
const Employee = require('../models/employee');
const Team = require('../models/team');
const Project = require('../models/project');
const Comment = require('../models/comment');
const Attachment = require('../models/attachment');
const ActivityLog = require('../models/activityLog');
const Notification = require('../models/notification');
const { UPLOAD_DIR } = require('../middlewares/uploadMiddleware');
const {
  canAccessTask,
  canEditTask,
  buildTaskAccessFilter,
  extractId,
} = require('../services/accessService');
const { notifyMany, createNotification } = require('../services/notificationService');
const { logTaskActivity } = require('../services/activityService');
const { emitToTaskSubscribers } = require('../socket');

const PRIORITY_WEIGHT = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
const STATUS_WEIGHT = { 'To Do': 1, 'In Progress': 2, 'In Review': 3, Completed: 4 };

const populateTaskQuery = (query) =>
  query
    .populate('assignees', 'name username role accessRole')
    .populate('team', 'name')
    .populate('project', 'title status');

const validateAssigneeIds = async (assignees) => {
  if (!Array.isArray(assignees)) return [];
  const validIds = assignees.filter((id) => mongoose.Types.ObjectId.isValid(id));
  if (validIds.length === 0) return [];
  const found = await Employee.find({
    _id: { $in: validIds },
    isActive: { $ne: false },
  })
    .select('_id')
    .lean();
  return found.map((e) => e._id);
};

exports.listTasks = async (req, res) => {
  try {
    const accessFilter = buildTaskAccessFilter(req.user);
    const andClauses = [accessFilter];

    const {
      search,
      status,
      priority,
      assignee,
      team,
      project,
      overdue,
      upcoming,
      mine,
      startDate,
      endDate,
      sortBy = 'dueDate',
      sortOrder = 'asc',
      page = 1,
      limit = 100,
    } = req.query;

    if (search && search.trim()) {
      const regex = { $regex: search.trim(), $options: 'i' };
      andClauses.push({
        $or: [{ title: regex }, { description: regex }, { tags: regex }],
      });
    }

    if (status && Task.STATUSES.includes(status)) {
      andClauses.push({ status });
    }

    if (priority && Task.PRIORITIES.includes(priority)) {
      andClauses.push({ priority });
    }

    if (assignee && mongoose.Types.ObjectId.isValid(assignee)) {
      andClauses.push({ assignees: new mongoose.Types.ObjectId(assignee) });
    }

    if (team && mongoose.Types.ObjectId.isValid(team)) {
      andClauses.push({ team: new mongoose.Types.ObjectId(team) });
    }

    if (project && mongoose.Types.ObjectId.isValid(project)) {
      andClauses.push({ project: new mongoose.Types.ObjectId(project) });
    }

    if (mine === 'true') {
      const uid = mongoose.Types.ObjectId.isValid(req.user.id)
        ? new mongoose.Types.ObjectId(req.user.id)
        : req.user.id;
      andClauses.push({ $or: [{ assignees: uid }, { createdBy: uid }] });
    }

    const now = new Date();
    if (overdue === 'true') {
      andClauses.push({ status: { $ne: 'Completed' }, dueDate: { $lt: now } });
    }
    if (upcoming === 'true') {
      const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);
      andClauses.push({
        status: { $ne: 'Completed' },
        dueDate: { $gte: now, $lte: in48Hours },
      });
    }

    if (startDate || endDate) {
      const dateRange = {};
      if (startDate) {
        const s = new Date(startDate);
        if (!Number.isNaN(s.getTime())) dateRange.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        if (!Number.isNaN(e.getTime())) {
          e.setHours(23, 59, 59, 999);
          dateRange.$lte = e;
        }
      }
      if (Object.keys(dateRange).length > 0) {
        andClauses.push({ dueDate: dateRange });
      }
    }

    const finalFilter = andClauses.length === 1 ? andClauses[0] : { $and: andClauses };
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));
    const dir = sortOrder === 'desc' ? -1 : 1;

    const total = await Task.countDocuments(finalFilter);

    let tasks;
    if (sortBy === 'priority' || sortBy === 'status') {
      const allMatched = await populateTaskQuery(Task.find(finalFilter)).lean();
      allMatched.sort((a, b) => {
        const wa =
          sortBy === 'priority'
            ? PRIORITY_WEIGHT[a.priority] || 0
            : STATUS_WEIGHT[a.status] || 0;
        const wb =
          sortBy === 'priority'
            ? PRIORITY_WEIGHT[b.priority] || 0
            : STATUS_WEIGHT[b.status] || 0;
        if (wa !== wb) return (wa - wb) * dir;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      const skip = (pageNum - 1) * limitNum;
      tasks = allMatched.slice(skip, skip + limitNum);
    } else {
      const sortField = ['dueDate', 'createdAt', 'position'].includes(sortBy)
        ? sortBy
        : 'dueDate';
      tasks = await populateTaskQuery(
        Task.find(finalFilter)
          .sort({ [sortField]: dir, createdAt: -1 })
          .skip((pageNum - 1) * limitNum)
          .limit(limitNum)
      ).lean();
    }

    const taskIds = tasks.map((t) => t._id);
    const [commentCounts, attachmentCounts] = await Promise.all([
      Comment.aggregate([
        { $match: { task: { $in: taskIds } } },
        { $group: { _id: '$task', count: { $sum: 1 } } },
      ]),
      Attachment.aggregate([
        { $match: { task: { $in: taskIds } } },
        { $group: { _id: '$task', count: { $sum: 1 } } },
      ]),
    ]);

    const commentMap = Object.fromEntries(commentCounts.map((c) => [String(c._id), c.count]));
    const attachMap = Object.fromEntries(attachmentCounts.map((a) => [String(a._id), a.count]));

    const enriched = tasks.map((t) => ({
      ...t,
      commentsCount: commentMap[String(t._id)] || 0,
      attachmentsCount: attachMap[String(t._id)] || 0,
      isOverdue: t.status !== 'Completed' && new Date(t.dueDate) < now,
    }));

    return res.status(200).json({
      success: true,
      tasks: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    console.error('List tasks error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load tasks' });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }

    const task = await populateTaskQuery(Task.findById(id)).lean();
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (!canAccessTask(req.user, task)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this task.',
      });
    }

    const [comments, attachments, activities] = await Promise.all([
      Comment.find({ task: id }).sort({ createdAt: 1 }).lean(),
      Attachment.find({ task: id }).sort({ createdAt: -1 }).lean(),
      ActivityLog.find({ task: id }).sort({ createdAt: -1 }).limit(30).lean(),
    ]);

    return res.status(200).json({
      success: true,
      task: {
        ...task,
        isOverdue: task.status !== 'Completed' && new Date(task.dueDate) < new Date(),
      },
      comments,
      attachments,
      activities,
    });
  } catch (error) {
    console.error('Get task detail error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load task details' });
  }
};

exports.createTask = async (req, res) => {
  await Promise.all([
    body('title').trim().notEmpty().withMessage('Task title is required').isLength({ max: 150 }).run(req),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Task description is required')
      .isLength({ max: 5000 })
      .run(req),
    body('priority')
      .optional()
      .isIn(Task.PRIORITIES)
      .withMessage('Priority must be Low, Medium, High, or Urgent')
      .run(req),
    body('status')
      .optional()
      .isIn(Task.STATUSES)
      .withMessage('Invalid status')
      .run(req),
    body('dueDate').notEmpty().isISO8601().withMessage('Valid due date is required').run(req),
    body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid start date').run(req),
  ]);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0]?.msg || 'Validation failed',
      errors: errors.array(),
    });
  }

  try {
    const {
      title,
      description,
      priority = 'Medium',
      status = 'To Do',
      startDate,
      dueDate,
      assignees = [],
      team = null,
      project = null,
      tags = [],
    } = req.body;

    const parsedStart = startDate ? new Date(startDate) : new Date();
    const parsedDue = new Date(dueDate);
    if (parsedStart > parsedDue) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot be after due date.',
      });
    }

    const validAssignees = await validateAssigneeIds(assignees);

    let validTeam = null;
    if (team && mongoose.Types.ObjectId.isValid(team)) {
      const teamDoc = await Team.findById(team).select('_id').lean();
      if (!teamDoc) {
        return res.status(400).json({ success: false, message: 'Referenced team does not exist.' });
      }
      validTeam = teamDoc._id;
    }

    let validProject = null;
    if (project && mongoose.Types.ObjectId.isValid(project)) {
      const projDoc = await Project.findById(project).select('_id').lean();
      if (!projDoc) {
        return res.status(400).json({ success: false, message: 'Referenced project does not exist.' });
      }
      validProject = projDoc._id;
    }

    const cleanTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10)
      : [];

    const task = await Task.create({
      title: title.trim(),
      description: description.trim(),
      priority,
      status,
      startDate: parsedStart,
      dueDate: parsedDue,
      completedAt: status === 'Completed' ? new Date() : null,
      assignees: validAssignees,
      team: validTeam,
      project: validProject,
      tags: cleanTags,
      createdBy: req.user.id,
      createdByModel: req.user.userType === 'Admin' ? 'Admin' : 'Employee',
      createdByName: req.user.name || req.user.username,
    });

    const populated = await populateTaskQuery(Task.findById(task._id)).lean();

    await logTaskActivity({
      task: populated,
      user: req.user,
      action: 'task_created',
      details: `Created task "${populated.title}" (${populated.priority} priority)`,
    });

    const notifyIds = validAssignees
      .map((id) => String(id))
      .filter((id) => id !== String(req.user.id));

    if (notifyIds.length > 0) {
      await notifyMany(notifyIds, () => ({
        recipientModel: 'Employee',
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `${req.user.name} assigned you to "${populated.title}" (Due ${new Date(
          populated.dueDate
        ).toLocaleDateString()}).`,
        task: populated._id,
        actorName: req.user.name,
      }));
    }

    emitToTaskSubscribers(populated, 'task:created', populated);

    return res.status(201).json({
      success: true,
      task: populated,
      message: 'Task created successfully!',
    });
  } catch (error) {
    console.error('Create task error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create task' });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }

    const existing = await Task.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (!canEditTask(req.user, existing)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to edit this task.',
      });
    }

    const {
      title,
      description,
      priority,
      status,
      startDate,
      dueDate,
      assignees,
      team,
      project,
      tags,
    } = req.body;

    const prevStatus = existing.status;
    const prevPriority = existing.priority;
    const prevAssigneeSet = new Set((existing.assignees || []).map((a) => String(a)));

    if (typeof title === 'string') {
      if (!title.trim()) {
        return res.status(400).json({ success: false, message: 'Title cannot be empty' });
      }
      existing.title = title.trim();
    }

    if (typeof description === 'string') {
      if (!description.trim()) {
        return res.status(400).json({ success: false, message: 'Description cannot be empty' });
      }
      existing.description = description.trim();
    }

    if (priority !== undefined) {
      if (!Task.PRIORITIES.includes(priority)) {
        return res.status(400).json({ success: false, message: 'Invalid priority' });
      }
      existing.priority = priority;
    }

    if (status !== undefined) {
      if (!Task.STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status' });
      }
      existing.status = status;
      if (status === 'Completed' && prevStatus !== 'Completed') {
        existing.completedAt = new Date();
      } else if (status !== 'Completed') {
        existing.completedAt = null;
      }
    }

    if (startDate !== undefined) {
      const s = new Date(startDate);
      if (Number.isNaN(s.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid start date' });
      }
      existing.startDate = s;
    }

    if (dueDate !== undefined) {
      const d = new Date(dueDate);
      if (Number.isNaN(d.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid due date' });
      }
      existing.dueDate = d;
    }

    if (existing.startDate && existing.dueDate && existing.startDate > existing.dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot be after due date.',
      });
    }

    let newlyAddedAssignees = [];
    if (Array.isArray(assignees)) {
      const validAssignees = await validateAssigneeIds(assignees);
      newlyAddedAssignees = validAssignees
        .map((a) => String(a))
        .filter((a) => !prevAssigneeSet.has(a));
      existing.assignees = validAssignees;
    }

    if (team !== undefined) {
      if (!team) {
        existing.team = null;
      } else if (mongoose.Types.ObjectId.isValid(team)) {
        existing.team = team;
      }
    }

    if (project !== undefined) {
      if (!project) {
        existing.project = null;
      } else if (mongoose.Types.ObjectId.isValid(project)) {
        existing.project = project;
      }
    }

    if (Array.isArray(tags)) {
      existing.tags = tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 10);
    }

    await existing.save();
    const populated = await populateTaskQuery(Task.findById(existing._id)).lean();

    const changes = [];
    if (prevStatus !== populated.status) changes.push(`status: ${prevStatus} → ${populated.status}`);
    if (prevPriority !== populated.priority)
      changes.push(`priority: ${prevPriority} → ${populated.priority}`);
    if (newlyAddedAssignees.length > 0) changes.push('assignees updated');

    await logTaskActivity({
      task: populated,
      user: req.user,
      action: prevStatus !== populated.status ? 'status_changed' : 'task_updated',
      details: changes.length > 0 ? changes.join(', ') : `Updated task "${populated.title}"`,
    });

    const newNotifyIds = newlyAddedAssignees.filter((aid) => aid !== String(req.user.id));
    if (newNotifyIds.length > 0) {
      await notifyMany(newNotifyIds, () => ({
        recipientModel: 'Employee',
        type: 'task_assigned',
        title: 'Task Assigned to You',
        message: `${req.user.name} assigned you to "${populated.title}".`,
        task: populated._id,
        actorName: req.user.name,
      }));
    }

    if (prevStatus !== populated.status) {
      const statusRecipients = new Set((populated.assignees || []).map((a) => String(a._id)));
      if (populated.createdByModel === 'Employee' && populated.createdBy) {
        statusRecipients.add(String(extractId(populated.createdBy)));
      }
      statusRecipients.delete(String(req.user.id));
      if (statusRecipients.size > 0) {
        await notifyMany(Array.from(statusRecipients), () => ({
          recipientModel: 'Employee',
          type: 'status_changed',
          title: 'Task Status Updated',
          message: `"${populated.title}" moved from ${prevStatus} to ${populated.status} by ${req.user.name}.`,
          task: populated._id,
          actorName: req.user.name,
        }));
      }
    }

    emitToTaskSubscribers(populated, 'task:updated', populated);

    return res.status(200).json({
      success: true,
      task: {
        ...populated,
        isOverdue: populated.status !== 'Completed' && new Date(populated.dueDate) < new Date(),
      },
      message: 'Task updated successfully!',
    });
  } catch (error) {
    console.error('Update task error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update task' });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, position } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }
    if (!Task.STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${Task.STATUSES.join(', ')}`,
      });
    }

    const existing = await Task.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    if (!canEditTask(req.user, existing)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to change this task status.',
      });
    }

    const prevStatus = existing.status;
    existing.status = status;
    if (typeof position === 'number' && !Number.isNaN(position)) {
      existing.position = position;
    }
    if (status === 'Completed' && prevStatus !== 'Completed') {
      existing.completedAt = new Date();
    } else if (status !== 'Completed') {
      existing.completedAt = null;
    }

    await existing.save();
    const populated = await populateTaskQuery(Task.findById(existing._id)).lean();

    if (prevStatus !== status) {
      await logTaskActivity({
        task: populated,
        user: req.user,
        action: 'status_changed',
        details: `Moved from "${prevStatus}" to "${status}"`,
      });

      const recipients = new Set((populated.assignees || []).map((a) => String(a._id)));
      if (populated.createdByModel === 'Employee' && populated.createdBy) {
        recipients.add(String(extractId(populated.createdBy)));
      }
      recipients.delete(String(req.user.id));

      if (recipients.size > 0) {
        await notifyMany(Array.from(recipients), () => ({
          recipientModel: 'Employee',
          type: 'status_changed',
          title: 'Task Status Updated',
          message: `"${populated.title}" was moved to ${status} by ${req.user.name}.`,
          task: populated._id,
          actorName: req.user.name,
        }));
      }
    }

    emitToTaskSubscribers(populated, 'task:updated', populated);

    return res.status(200).json({
      success: true,
      task: {
        ...populated,
        isOverdue: populated.status !== 'Completed' && new Date(populated.dueDate) < new Date(),
      },
      message: 'Task status updated!',
    });
  } catch (error) {
    console.error('Update task status error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update task status' });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID' });
    }

    const existing = await Task.findById(id).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const attachments = await Attachment.find({ task: id }).lean();
    for (const att of attachments) {
      const filePath = path.join(UPLOAD_DIR, path.basename(att.storedName));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Promise.all([
      Comment.deleteMany({ task: id }),
      Attachment.deleteMany({ task: id }),
      ActivityLog.deleteMany({ task: id }),
      Notification.deleteMany({ task: id }),
      Task.deleteOne({ _id: id }),
    ]);

    emitToTaskSubscribers(existing, 'task:deleted', { taskId: String(id) });

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully!',
    });
  } catch (error) {
    console.error('Delete task error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete task' });
  }
};
