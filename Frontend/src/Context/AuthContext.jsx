import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('token') || localStorage.getItem('adminToken') || '');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    const activeToken = localStorage.getItem('token') || localStorage.getItem('adminToken');
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const response = await authApi.getMe();
      if (response.data.success && response.data.user) {
        setUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (err) {
      console.warn('Failed to refresh user profile:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser, token]);

  const login = (newToken, userData, isAdmin = false) => {
    if (isAdmin) {
      localStorage.setItem('adminToken', newToken);
      localStorage.removeItem('token');
    } else {
      localStorage.setItem('token', newToken);
      localStorage.removeItem('adminToken');
    }
    setToken(newToken);
    if (userData) {
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
    } else {
      fetchCurrentUser();
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('adminToken');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
  };

  // RBAC permissions helper
  const accessRole = user?.accessRole || (user?.userType === 'Admin' ? 'Admin' : 'Viewer');
  const isAdmin = accessRole === 'Admin';
  const isEditor = accessRole === 'Editor';
  const isViewer = accessRole === 'Viewer';
  const canCreateEditTask = isAdmin || isEditor;
  const canDeleteTask = isAdmin;
  const canManageUsers = isAdmin;
  const canManageTeams = isAdmin;
  const canManageSettings = isAdmin;

  const value = {
    token,
    user,
    setUser,
    loading,
    login,
    logout,
    accessRole,
    isAdmin,
    isEditor,
    isViewer,
    canCreateEditTask,
    canDeleteTask,
    canManageUsers,
    canManageTeams,
    canManageSettings,
    refreshUser: fetchCurrentUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
