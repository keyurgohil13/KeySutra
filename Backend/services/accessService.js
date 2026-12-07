const mongoose = require('mongoose');

const extractId = (val) => {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (val._id) return String(val._id);
  return String(val);
};

const canAccessTask = (user, task) => {
  if (!user || !task) return false;
  if (user.accessRole === 'Admin') return true;

  const userId = String(user.id);
  const createdById = extractId(task.createdBy);
  if (createdById === userId) return true;

  const isAssignee = (task.assignees || []).some((a) => extractId(a) === userId);
  if (isAssignee) return true;

  const taskTeamId = extractId(task.team);
  if (taskTeamId && (user.teamIds || []).includes(taskTeamId)) {
    return true;
  }

  return false;
};

const canEditTask = (user, task) => {
  if (!user || !task) return false;
  if (user.accessRole === 'Admin') return true;
  if (user.accessRole === 'Viewer') return false;
  return canAccessTask(user, task);
};

const buildTaskAccessFilter = (user) => {
  if (!user) return { _id: null };
  if (user.accessRole === 'Admin') return {};

  const objectId = mongoose.Types.ObjectId.isValid(user.id)
    ? new mongoose.Types.ObjectId(user.id)
    : user.id;

  const conditions = [{ assignees: objectId }, { createdBy: objectId }];
  const validTeamIds = (user.teamIds || [])
    .filter((id) => mongoose.Types.ObjectId.isValid(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  if (validTeamIds.length > 0) {
    conditions.push({ team: { $in: validTeamIds } });
  }

  return { $or: conditions };
};

module.exports = {
  extractId,
  canAccessTask,
  canEditTask,
  buildTaskAccessFilter,
};
