const mongoose = require('mongoose');
const Project = require('../models/project');
const Employee = require('../models/employee');
const { notifyMany } = require('../services/notificationService');

exports.createProject = async (req, res) => {
  try {
    const createdBy = req.user.id;
    const { title, description, deadline, contributors = [] } = req.body;

    if (!title || !title.trim() || !description || !description.trim() || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, and deadline are required.',
      });
    }

    const validIds = Array.isArray(contributors)
      ? contributors.filter((id) => mongoose.Types.ObjectId.isValid(id))
      : [];
    const foundContributors = await Employee.find({
      _id: { $in: validIds },
      isActive: { $ne: false },
    })
      .select('_id')
      .lean();
    const contributorIds = foundContributors.map((c) => c._id);

    const project = await Project.create({
      title: title.trim(),
      description: description.trim(),
      deadline: new Date(deadline),
      createdBy,
      createdByModel: req.user.userType === 'Admin' ? 'Admin' : 'Employee',
      contributors: contributorIds,
    });

    const populated = await Project.findById(project._id)
      .populate('contributors', 'name username role accessRole')
      .lean();

    const notifyIds = contributorIds
      .map((id) => String(id))
      .filter((id) => id !== String(req.user.id));

    if (notifyIds.length > 0) {
      await notifyMany(notifyIds, () => ({
        recipientModel: 'Employee',
        type: 'task_assigned',
        title: 'Added to Project',
        message: `${req.user.name} added you to project "${populated.title}".`,
        actorName: req.user.name,
      }));
    }

    return res.status(201).json({
      success: true,
      data: populated,
      message: 'Project Created Successfully!!',
    });
  } catch (error) {
    console.error('Create project error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error!!',
    });
  }
};
