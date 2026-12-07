const Employee = require('../models/employee');
const { resolveAccessRole } = require('../middlewares/authMiddleware');

exports.fetchAllEmployee = async (_req, res) => {
  try {
    const employees = await Employee.find({ isActive: { $ne: false } })
      .select('-password')
      .sort({ name: 1 })
      .lean();

    const normalized = employees.map((emp) => ({
      ...emp,
      accessRole: resolveAccessRole(emp, 'Employee'),
    }));

    return res.status(200).json({
      success: true,
      data: normalized,
      message: 'All employees fetched successfully!',
    });
  } catch (error) {
    console.error('Fetch all employees error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};
