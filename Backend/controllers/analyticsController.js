const mongoose = require('mongoose');
const Task = require('../models/task');
const Team = require('../models/team');
const ActivityLog = require('../models/activityLog');
const { buildTaskAccessFilter } = require('../services/accessService');

exports.getAnalytics = async (req, res) => {
  try {
    const accessFilter = buildTaskAccessFilter(req.user);
    const andClauses = [accessFilter];

    const { startDate, endDate, teamId, memberId } = req.query;

    // Only Admins can filter across arbitrary members or teams; non-admins are
    // strictly scoped to their accessible teams/tasks.
    if (teamId && mongoose.Types.ObjectId.isValid(teamId)) {
      if (
        req.user.accessRole === 'Admin' ||
        (req.user.teamIds || []).includes(String(teamId))
      ) {
        andClauses.push({ team: new mongoose.Types.ObjectId(teamId) });
      } else {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view analytics for this team.',
        });
      }
    }

    if (memberId && mongoose.Types.ObjectId.isValid(memberId)) {
      if (req.user.accessRole === 'Admin' || String(memberId) === String(req.user.id)) {
        andClauses.push({ assignees: new mongoose.Types.ObjectId(memberId) });
      } else {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to view another member analytics.',
        });
      }
    }

    if (startDate || endDate) {
      const range = {};
      if (startDate) {
        const s = new Date(startDate);
        if (!Number.isNaN(s.getTime())) range.$gte = s;
      }
      if (endDate) {
        const e = new Date(endDate);
        if (!Number.isNaN(e.getTime())) {
          e.setHours(23, 59, 59, 999);
          range.$lte = e;
        }
      }
      if (Object.keys(range).length > 0) {
        andClauses.push({ createdAt: range });
      }
    }

    const filter = andClauses.length === 1 ? andClauses[0] : { $and: andClauses };
    const tasks = await Task.find(filter)
      .populate('assignees', 'name username role accessRole')
      .populate('team', 'name')
      .lean();

    const now = new Date();
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
    const pendingTasks = tasks.filter((t) => t.status === 'To Do').length;
    const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
    const inReviewTasks = tasks.filter((t) => t.status === 'In Review').length;
    const overdueTasks = tasks.filter(
      (t) => t.status !== 'Completed' && new Date(t.dueDate) < now
    ).length;

    const completionPercentage =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const byStatus = Task.STATUSES.map((s) => ({
      name: s,
      count: tasks.filter((t) => t.status === s).length,
    }));

    const byPriority = Task.PRIORITIES.map((p) => ({
      name: p,
      count: tasks.filter((t) => t.priority === p).length,
    }));

    // Individual member performance from actual tasks
    const memberMap = new Map();
    for (const task of tasks) {
      const isOverdue = task.status !== 'Completed' && new Date(task.dueDate) < now;
      for (const assignee of task.assignees || []) {
        const key = String(assignee._id);
        if (!memberMap.has(key)) {
          memberMap.set(key, {
            memberId: key,
            name: assignee.name,
            role: assignee.role,
            assigned: 0,
            completed: 0,
            inProgress: 0,
            overdue: 0,
          });
        }
        const entry = memberMap.get(key);
        entry.assigned += 1;
        if (task.status === 'Completed') entry.completed += 1;
        if (task.status === 'In Progress') entry.inProgress += 1;
        if (isOverdue) entry.overdue += 1;
      }
    }

    const memberPerformance = Array.from(memberMap.values())
      .map((m) => ({
        ...m,
        completionRate: m.assigned > 0 ? Math.round((m.completed / m.assigned) * 100) : 0,
      }))
      .sort((a, b) => b.completed - a.completed || b.completionRate - a.completionRate);

    // Team leaderboard from actual tasks
    const teamFilter = req.user.accessRole === 'Admin' ? {} : { members: req.user.id };
    const teams = await Team.find(teamFilter).select('name').lean();
    const teamMap = new Map(
      teams.map((t) => [String(t._id), { teamId: String(t._id), name: t.name, assigned: 0, completed: 0 }])
    );
    for (const task of tasks) {
      if (task.team) {
        const tid = String(task.team._id || task.team);
        if (!teamMap.has(tid)) {
          teamMap.set(tid, {
            teamId: tid,
            name: task.team.name || 'Team',
            assigned: 0,
            completed: 0,
          });
        }
        const tEntry = teamMap.get(tid);
        tEntry.assigned += 1;
        if (task.status === 'Completed') tEntry.completed += 1;
      }
    }
    const teamPerformance = Array.from(teamMap.values()).sort((a, b) => b.completed - a.completed);

    // Completion & creation trend over last 7 days (or selected range)
    const rangeEnd = endDate ? new Date(endDate) : new Date();
    const rangeStart = startDate
      ? new Date(startDate)
      : new Date(rangeEnd.getTime() - 6 * 24 * 60 * 60 * 1000);
    const dayBuckets = [];
    const cursor = new Date(rangeStart);
    cursor.setHours(0, 0, 0, 0);
    const endLimit = new Date(rangeEnd);
    endLimit.setHours(23, 59, 59, 999);

    let safetyDays = 0;
    while (cursor <= endLimit && safetyDays < 31) {
      const isoDay = cursor.toISOString().slice(0, 10);
      const label = cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const createdCount = tasks.filter(
        (t) => new Date(t.createdAt).toISOString().slice(0, 10) === isoDay
      ).length;
      const completedCount = tasks.filter(
        (t) => t.completedAt && new Date(t.completedAt).toISOString().slice(0, 10) === isoDay
      ).length;
      dayBuckets.push({ date: label, created: createdCount, completed: completedCount });
      cursor.setDate(cursor.getDate() + 1);
      safetyDays += 1;
    }

    // Upcoming deadlines (next 7 days, non-completed)
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcomingDeadlines = tasks
      .filter(
        (t) =>
          t.status !== 'Completed' &&
          new Date(t.dueDate) >= now &&
          new Date(t.dueDate) <= sevenDaysLater
      )
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 10);

    const overdueList = tasks
      .filter((t) => t.status !== 'Completed' && new Date(t.dueDate) < now)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 10);

    const scopedTaskIds = tasks.map((t) => t._id);
    const recentActivities =
      scopedTaskIds.length > 0
        ? await ActivityLog.find({ task: { $in: scopedTaskIds } })
            .populate('task', 'title status')
            .sort({ createdAt: -1 })
            .limit(15)
            .lean()
        : [];

    return res.status(200).json({
      success: true,
      analytics: {
        summary: {
          totalTasks,
          completedTasks,
          pendingTasks,
          inProgressTasks,
          inReviewTasks,
          overdueTasks,
          completionPercentage,
          completionRate: completionPercentage,
        },
        tasksByStatus: byStatus,
        tasksByPriority: byPriority,
        byStatus,
        byPriority,
        completionTrend: dayBuckets,
        memberPerformance,
        teamPerformance,
        upcomingDeadlines,
        overdueList,
        recentActivities,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to compute analytics' });
  }
};
