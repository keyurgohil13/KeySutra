const express = require('express');
const { listUsers, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { authenticate, requireRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/users', authenticate, requireRoles('Admin'), listUsers);
router.post('/users', authenticate, requireRoles('Admin'), createUser);
router.patch('/users/:id', authenticate, requireRoles('Admin'), updateUser);
router.delete('/users/:id', authenticate, requireRoles('Admin'), deleteUser);

module.exports = router;
