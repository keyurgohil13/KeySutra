const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { loadAuthenticatedUser } = require('./middlewares/authMiddleware');

let ioInstance = null;

const initSocket = (httpServer, corsOrigins) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: corsOrigins || '*',
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

      if (!token) {
        return next(new Error('Authentication required'));
      }
      if (!process.env.JWT_SECRET) {
        return next(new Error('Server configuration error'));
      }
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await loadAuthenticatedUser(payload);
      if (!user) {
        return next(new Error('User not found or inactive'));
      }
      socket.user = user;
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const user = socket.user;
    socket.join(`user:${user.id}`);
    socket.join(`role:${user.accessRole}`);
    (user.teamIds || []).forEach((teamId) => {
      socket.join(`team:${teamId}`);
    });

    socket.on('task:join', (taskId) => {
      if (typeof taskId === 'string' && /^[a-f\d]{24}$/i.test(taskId)) {
        socket.join(`task:${taskId}`);
      }
    });

    socket.on('task:leave', (taskId) => {
      if (typeof taskId === 'string') {
        socket.leave(`task:${taskId}`);
      }
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
};

const emitToTaskSubscribers = (task, event, payload) => {
  if (!ioInstance || !task) return;
  const targets = new Set();
  if (task.createdBy) {
    const cid = task.createdBy._id ? task.createdBy._id : task.createdBy;
    targets.add(`user:${String(cid)}`);
  }
  (task.assignees || []).forEach((a) => {
    const aid = a._id ? a._id : a;
    targets.add(`user:${String(aid)}`);
  });
  if (task.team) {
    const tid = task.team._id ? task.team._id : task.team;
    targets.add(`team:${String(tid)}`);
  }
  targets.add('role:Admin');
  if (task._id) {
    targets.add(`task:${String(task._id)}`);
  }

  let emitter = ioInstance;
  targets.forEach((room) => {
    emitter = emitter.to(room);
  });
  emitter.emit(event, payload);
};

module.exports = {
  initSocket,
  getIO,
  emitToUser,
  emitToTaskSubscribers,
};
