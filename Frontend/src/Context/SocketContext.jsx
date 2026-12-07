import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);

  useEffect(() => {
    if (!token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1')
      .replace(/\/api\/v1\/?$/, '');

    const newSocket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Real-time socket connected');
    });

    newSocket.on('notification:new', (notification) => {
      setUnreadNotificationsCount((prev) => prev + 1);
      toast(
        () => (
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-sm">{notification.title}</span>
            <span className="text-xs text-gray-600">{notification.message}</span>
          </div>
        ),
        { icon: '🔔', duration: 4000 }
      );
    });

    newSocket.on('connect_error', (err) => {
      console.warn('Socket connection error:', err.message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token]);

  const joinTask = (taskId) => {
    if (socket && taskId) socket.emit('task:join', taskId);
  };

  const leaveTask = (taskId) => {
    if (socket && taskId) socket.emit('task:leave', taskId);
  };

  const value = {
    socket,
    unreadNotificationsCount,
    setUnreadNotificationsCount,
    joinTask,
    leaveTask,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  return context || { socket: null, unreadNotificationsCount: 0, setUnreadNotificationsCount: () => {} };
};

export default SocketContext;
