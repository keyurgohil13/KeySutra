const express = require('express');
const { createProject } = require('../controllers/createProjectController');
const { fetchProjectOfEmployee } = require('../controllers/fetchProjectOfEmployee');
const { setProjectCompleted, deleteProject } = require('../controllers/setProjectCompleted');
const { fetchCompletedProject } = require('../controllers/fetchCompletedProject');
const { authenticate, requireRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/createProject', authenticate, requireRoles('Admin', 'Editor'), createProject);
router.get('/fetchEmployeeProjects', authenticate, fetchProjectOfEmployee);
router.post('/setProjectCompleted', authenticate, requireRoles('Admin', 'Editor'), setProjectCompleted);
router.get('/fetchCompletedProject', authenticate, fetchCompletedProject);
router.delete('/projects/:id', authenticate, requireRoles('Admin'), deleteProject);

module.exports = router;
