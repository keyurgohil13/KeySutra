import React, { useState, useEffect, useRef } from 'react';
import {
  IoNotificationsOutline,
  IoCheckmarkDone,
  IoTimeOutline,
  IoAlertCircleOutline,
} from 'react-icons/io5';
import { notificationApi } from '../../services/api';
import { useSocket } from '../../Context/SocketContext';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const NotificationCenter = ({ onSelectTask }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const { socket } = useSocket();

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await notificationApi.list({ limit: 30 });
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.warn('Failed to load notifications:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleNew = (newNotif) => {
      setNotifications((prev) => [newNotif, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };
    socket.on('notification:new', handleNew);
    return () => {
      socket.off('notification:new', handleNew);
    };
  }, [socket]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id, e) => {
    e?.stopPropagation();
    try {
      await notificationApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      toast.error('Failed to update notification');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'task_overdue':
        return <IoAlertCircleOutline className="text-xl flex-shrink-0" style={{ color: 'var(--ks-danger)' }} />;
      case 'deadline_approaching':
        return <IoTimeOutline className="text-xl flex-shrink-0" style={{ color: 'var(--ks-warning)' }} />;
      default:
        return <IoNotificationsOutline className="text-xl flex-shrink-0" style={{ color: 'var(--ks-ai-accent)' }} />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 text-ks-heading hover:bg-ks-secondary rounded-xl border border-transparent hover:border-ks-border transition"
        title="Notifications"
        aria-label="Notifications"
      >
        <IoNotificationsOutline className="text-2xl" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 text-[10px] w-5 h-5 rounded-full flex items-center justify-center font-bold animate-pulse"
            style={{
              backgroundColor: 'var(--ks-brand-primary)',
              color: 'var(--ks-text-on-brand)',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 bg-ks-surface rounded-2xl shadow-ks-lg border border-ks-border z-50 overflow-hidden">
          <div className="px-4 py-3 bg-ks-secondary/70 border-b border-ks-border flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm text-ks-heading">Notifications</span>
              {unreadCount > 0 && (
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full border"
                  style={{
                    backgroundColor: 'var(--ks-ai-soft)',
                    color: 'var(--ks-ai-accent)',
                    borderColor: 'var(--ks-ai-border)',
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-xs text-ks-primary hover:underline font-semibold flex items-center gap-1"
              >
                <IoCheckmarkDone /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-ks-border">
            {loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-ks-subtle">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="p-10 text-center text-xs text-ks-subtle texture-floral">
                <IoNotificationsOutline className="text-3xl mx-auto mb-2 opacity-50" />
                No notifications yet. Everything is serene.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => {
                    if (!notif.isRead) handleMarkAsRead(notif._id);
                    if (notif.task && onSelectTask) {
                      onSelectTask(typeof notif.task === 'object' ? notif.task._id : notif.task);
                      setIsOpen(false);
                    }
                  }}
                  className={`p-3.5 flex gap-3 items-start transition cursor-pointer hover:bg-ks-secondary/45 ${
                    !notif.isRead ? 'bg-ks-secondary/35' : 'bg-ks-surface'
                  }`}
                >
                  <div className="mt-0.5">{getNotificationIcon(notif.type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-xs truncate ${!notif.isRead ? 'text-ks-heading font-bold' : 'text-ks-body font-semibold'}`}>
                        {notif.title}
                      </p>
                      {!notif.isRead && (
                        <span
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: 'var(--ks-brand-primary)' }}
                        />
                      )}
                    </div>
                    <p className="text-xs text-ks-body mt-0.5 line-clamp-2">{notif.message}</p>
                    <span className="text-[10px] text-ks-subtle mt-1 block">
                      {notif.createdAt ? formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true }) : ''}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
