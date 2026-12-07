const Project = require('../models/project');

exports.fetchCompletedProject = async (req, res) => {
  try {
    const filter =
      req.user.accessRole === 'Admin'
        ? { status: 'completed' }
        : {
            $or: [{ contributors: req.user.id }, { createdBy: req.user.id }],
            status: 'completed',
          };

    const projects = await Project.find(filter)
      .populate('contributors', 'name username role accessRole')
      .sort({ completedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      projects,
      message: projects.length === 0 ? 'No projects found' : 'Completed projects fetched',
    });
  } catch (error) {
    console.error('Fetch completed projects error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server Error',
    });
  }
};
