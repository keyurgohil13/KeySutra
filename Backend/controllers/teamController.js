const mongoose = require('mongoose');
const Team = require('../models/team');
const Task = require('../models/task');
const Employee = require('../models/employee');

exports.listTeams = async (req, res) => {
  try {
    const filter =
      req.user.accessRole === 'Admin'
        ? {}
        : {
            $or: [
              { members: req.user.id },
              { lead: req.user.id },
            ],
          };

    const teams = await Team.find(filter)
      .populate('members', 'name username role accessRole')
      .populate('lead', 'name username role')
      .sort({ name: 1 })
      .lean();

    const teamIds = teams.map((t) => t._id);
    const taskStats = await Task.aggregate([
      { $match: { team: { $in: teamIds } } },
      {
        $group: {
          _id: '$team',
          tasksAssigned: { $sum: 1 },
          tasksCompleted: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
    ]);

    const statsMap = Object.fromEntries(taskStats.map((s) => [String(s._id), s]));
    const enriched = teams.map((t) => ({
      ...t,
      tasksAssigned: statsMap[String(t._id)]?.tasksAssigned || 0,
      tasksCompleted: statsMap[String(t._id)]?.tasksCompleted || 0,
    }));

    return res.status(200).json({ success: true, teams: enriched });
  } catch (error) {
    console.error('List teams error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load teams' });
  }
};

exports.createTeam = async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const description = (req.body.description || '').trim();
    const members = Array.isArray(req.body.members) ? req.body.members : [];
    const lead = req.body.lead || null;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Team name is required' });
    }

    const existing = await Team.findOne({ name });
    if (existing) {
      return res.status(409).json({ success: false, message: 'A team with this name already exists' });
    }

    const validMemberIds = members.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const foundMembers = await Employee.find({ _id: { $in: validMemberIds } }).select('_id').lean();
    const memberIds = foundMembers.map((m) => m._id);

    let validLead = null;
    if (lead && mongoose.Types.ObjectId.isValid(lead)) {
      const leadDoc = await Employee.findById(lead).select('_id').lean();
      if (leadDoc) validLead = leadDoc._id;
    }

    const team = await Team.create({
      name,
      description,
      members: memberIds,
      lead: validLead,
      createdBy: req.user.id,
      createdByModel: req.user.userType === 'Admin' ? 'Admin' : 'Employee',
    });

    const populated = await Team.findById(team._id)
      .populate('members', 'name username role accessRole')
      .populate('lead', 'name username role')
      .lean();

    return res.status(201).json({
      success: true,
      team: { ...populated, tasksAssigned: 0, tasksCompleted: 0 },
      message: 'Team created successfully!',
    });
  } catch (error) {
    console.error('Create team error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create team' });
  }
};

exports.updateTeam = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid team ID' });
    }
    const team = await Team.findById(id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      team.name = req.body.name.trim();
    }
    if (typeof req.body.description === 'string') {
      team.description = req.body.description.trim();
    }
    if (Array.isArray(req.body.members)) {
      const validIds = req.body.members.filter((m) => mongoose.Types.ObjectId.isValid(m));
      const found = await Employee.find({ _id: { $in: validIds } }).select('_id').lean();
      team.members = found.map((m) => m._id);
    }
    if (req.body.lead !== undefined) {
      team.lead =
        req.body.lead && mongoose.Types.ObjectId.isValid(req.body.lead)
          ? req.body.lead
          : null;
    }

    await team.save();
    const populated = await Team.findById(team._id)
      .populate('members', 'name username role accessRole')
      .populate('lead', 'name username role')
      .lean();

    return res.status(200).json({
      success: true,
      team: populated,
      message: 'Team updated successfully!',
    });
  } catch (error) {
    console.error('Update team error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update team' });
  }
};

exports.deleteTeam = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid team ID' });
    }
    const team = await Team.findById(id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    await Task.updateMany({ team: id }, { $set: { team: null } });
    await Team.deleteOne({ _id: id });

    return res.status(200).json({ success: true, message: 'Team deleted successfully' });
  } catch (error) {
    console.error('Delete team error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete team' });
  }
};
