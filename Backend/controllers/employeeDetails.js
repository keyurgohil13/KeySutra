exports.employeeDetails = async (req, res) => {
  try {
    const user = { ...req.user };
    if (user.name) {
      user.name = user.name.charAt(0).toUpperCase() + user.name.slice(1);
    }
    return res.status(200).json({
      success: true,
      message: 'User details fetched successfully',
      data: user,
    });
  } catch (error) {
    console.error('Employee details error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
};
