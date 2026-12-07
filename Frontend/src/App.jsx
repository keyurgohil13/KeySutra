import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Home from './Pages/Home';
import EmployeeLogin from './components/EmployeeLogin';
import AdminLogin from './components/AdminLogin';
import EmployeeSignup from './components/EmployeeSignup';
import ForgotPassword from './components/ForgotPassword';
import EmployeeDashboard from './Pages/EmployeeDashboard';
import AdminDashboard from './Pages/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './Context/AuthContext';
import { SocketProvider } from './Context/SocketContext';
import { ThemeProvider } from './Context/ThemeContext';
import EmployeeContextProvider from './Context/EmployeeContext';
import AdminHome from './Admin/pages/AdminHome';
import AllTasks from './Admin/pages/AllTasks';
import AllEmployees from './Admin/pages/AllEmployees';
import CompletedTasks from './Admin/pages/CompletedTasks';
import AllGroups from './Admin/pages/AllGroups';

const AppRoutes = () => {
  const { token, user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const changeHandler = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const adminToken =
    localStorage.getItem('adminToken') ||
    (user?.accessRole === 'Admin' ? token : '');

  return (
    <div className="font-sans min-h-screen bg-ks-bg text-ks-heading transition-colors duration-200">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--ks-bg-surface)',
            color: 'var(--ks-text-heading)',
            border: '1px solid var(--ks-border)',
            boxShadow: 'var(--ks-shadow-md)',
          },
        }}
      />
      <Routes>
        <Route
          index
          path="/"
          element={<Home token={token} adminToken={adminToken} />}
        />
        <Route
          path="/employee-login"
          element={<EmployeeLogin />}
        />
        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />
        <Route
          path="/employee-signup"
          element={
            <EmployeeSignup
              formData={formData}
              setFormData={setFormData}
              changeHandler={changeHandler}
            />
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Employee Workspace */}
        <Route
          path="/employee-dashboard/*"
          element={<ProtectedRoute element={<EmployeeDashboard />} />}
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin-dashboard/*"
          element={
            adminToken ? <AdminDashboard /> : <Navigate to="/admin-login" replace />
          }
        />

        {/* Admin Control Center */}
        <Route
          path="/admin-home/*"
          element={adminToken ? <AdminHome /> : <Navigate to="/admin-login" replace />}
        >
          <Route index element={<AllTasks />} />
          <Route path="allEmployees" element={<AllEmployees />} />
          <Route path="completedTasks" element={<CompletedTasks />} />
          <Route path="allTasks" element={<AllTasks />} />
          <Route path="allGroups" element={<AllGroups />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <EmployeeContextProvider>
            <AppRoutes />
          </EmployeeContextProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
