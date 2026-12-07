import React, { createContext, useState, useEffect } from "react";
import { userApi } from "../services/api";

export const EmployeeContext = createContext();

export default function EmployeeContextProvider({ children }) {
  const [allEmployees, setAllEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAllEmployees = async () => {
    try {
      setLoading(true);
      const response = await userApi.getAllEmployees();
      if (response.data.success) {
        setAllEmployees(response.data.data || []);
      }
    } catch (error) {
      console.warn("EmployeeContext fetch error:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEmployees();
  }, []);

  const value = {
    allEmployees,
    setAllEmployees,
    loading,
    refreshEmployees: fetchAllEmployees,
  };

  return (
    <EmployeeContext.Provider value={value}>
      {children}
    </EmployeeContext.Provider>
  );
}
