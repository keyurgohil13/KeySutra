const Project = require('../models/project');

exports.fetchProjectOfEmployee = async (req, res) => {
  try {
    const filter =
      req.user.accessRole === 'Admin'
        ? { status: 'pending' }
        : {
            $or: [{ contributors: req.user.id }, { createdBy: req.user.id }],
            status: 'pending',
          };

    const projects = await Project.find(filter)
      .populate('contributors', 'name username role accessRole')
      .sort({ deadline: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      projects,
      message: projects.length === 0 ? 'No projects found' : 'Pending projects fetched',
    });
  } catch (error) {
    console.error('Fetch pending projects error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server Error',
    });
  }
};
