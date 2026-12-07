const express = require('express');
const {
  listTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const {
  listComments,
  createComment,
  updateComment,
  deleteComment,
  uploadAttachment,
  downloadAttachment,
  deleteAttachment,
} = require('../controllers/collaborationController');
const { authenticate, requireRoles } = require('../middlewares/authMiddleware');
const { upload } = require('../middlewares/uploadMiddleware');

const router = express.Router();

router.get('/tasks', authenticate, listTasks);
router.post('/tasks', authenticate, requireRoles('Admin', 'Editor'), createTask);
router.get('/tasks/:id', authenticate, getTaskById);
router.patch('/tasks/:id', authenticate, requireRoles('Admin', 'Editor'), updateTask);
router.patch('/tasks/:id/status', authenticate, requireRoles('Admin', 'Editor'), updateTaskStatus);
router.delete('/tasks/:id', authenticate, requireRoles('Admin'), deleteTask);

// Comments
router.get('/tasks/:taskId/comments', authenticate, listComments);
router.post('/tasks/:taskId/comments', authenticate, requireRoles('Admin', 'Editor'), createComment);
router.patch('/tasks/:taskId/comments/:commentId', authenticate, requireRoles('Admin', 'Editor'), updateComment);
router.delete('/tasks/:taskId/comments/:commentId', authenticate, requireRoles('Admin', 'Editor'), deleteComment);

// Attachments
router.post(
  '/tasks/:taskId/attachments',
  authenticate,
  requireRoles('Admin', 'Editor'),
  upload.single('file'),
  uploadAttachment
);
router.get('/tasks/:taskId/attachments/:attachmentId/download', authenticate, downloadAttachment);
router.delete(
  '/tasks/:taskId/attachments/:attachmentId',
  authenticate,
  requireRoles('Admin', 'Editor'),
  deleteAttachment
);

module.exports = router;
