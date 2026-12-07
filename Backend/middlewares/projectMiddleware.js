const { authenticate } = require('./authMiddleware');

exports.projectMiddleware = authenticate;
