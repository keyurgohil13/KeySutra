const express = require('express');
const { listTeams, createTeam, updateTeam, deleteTeam } = require('../controllers/teamController');
const { authenticate, requireRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/teams', authenticate, listTeams);
router.post('/teams', authenticate, requireRoles('Admin'), createTeam);
router.patch('/teams/:id', authenticate, requireRoles('Admin'), updateTeam);
router.delete('/teams/:id', authenticate, requireRoles('Admin'), deleteTeam);

module.exports = router;
