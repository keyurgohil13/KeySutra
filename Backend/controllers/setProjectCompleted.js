const mongoose = require('mongoose');
const Project = require('../models/project');

module.exports.setProjectCompleted = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Valid project ID is required.',
      });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const userId = String(req.user.id);
    const isAdmin = req.user.accessRole === 'Admin';
    const isCreator = project.createdBy && String(project.createdBy) === userId;
    const isContributor = (project.contributors || []).some((c) => String(c) === userId);

    if (!isAdmin && !isCreator && !isContributor) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to complete this project.',
      });
    }

    project.status = 'completed';
    project.completedAt = new Date();
    await project.save();

    return res.status(200).json({
      success: true,
      data: project,
      message: 'Project set as completed',
    });
  } catch (error) {
    console.error('Complete project error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};

module.exports.deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }
    const deleted = await Project.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    return res.status(200).json({ success: true, message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error.message);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
