import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import Loading from "./Loading";

const apiUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api/v1";

const ProtectedRoute = ({ element }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem("token") || localStorage.getItem("adminToken");
      if (!token) {
        setIsAuthenticated(false);
        return;
      }
      try {
        const res = await axios.post(
          `${apiUrl}/verify-token`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setIsAuthenticated(res.data.valid);
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("adminToken");
        setIsAuthenticated(false);
      }
    };
    verifyToken();
  }, []);

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ks-bg">
        <Loading message="Verifying KeySutra session..." />
      </div>
    );
  }

  return isAuthenticated ? element : <Navigate to="/employee-login" replace />;
};

export default ProtectedRoute;
