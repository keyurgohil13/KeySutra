import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi } from "../services/api";
import { useAuth } from "../Context/AuthContext";
import KeySutraLogo from "./Brand/KeySutraLogo";
import ThemeToggle from "./Brand/ThemeToggle";

const EmployeeLogin = () => {
  const { login } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [employeeFormData, setEmployeeFormData] = useState({
    username: "",
    password: "",
  });
  const navigate = useNavigate();

  function changeHandler(event) {
    const { name, value } = event.target;
    setEmployeeFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function submitHandler(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await authApi.loginEmployee(employeeFormData);
      login(response.data.token, response.data.employee, false);
      toast.success("Welcome back to KeySutra!");
      navigate("/employee-dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 80);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-ks-bg texture-jaali p-4 md:p-8">
      <div className="w-full max-w-6xl mx-auto flex justify-between items-center">
        <NavLink to="/" aria-label="KeySutra Home">
          <KeySutraLogo variant="horizontal" size="md" />
        </NavLink>
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center py-8">
        <div
          className={`w-full max-w-md bg-ks-surface border border-ks-border rounded-3xl shadow-ks-lg texture-parchment texture-arch p-8 md:p-10 flex flex-col gap-6 transition-all duration-500 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <div className="text-center">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-ks-secondary text-ks-primary border border-ks-border mb-3">
              Member Workspace
            </span>
            <h1 className="font-display text-3xl font-bold text-ks-heading">
              Sign in to KeySutra
            </h1>
            <p className="text-xs text-ks-body mt-1.5">
              Work, Connected Intelligently.
            </p>
          </div>

          <div className="sutra-divider" />

          <form onSubmit={submitHandler} className="w-full flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">
                Work Email
              </label>
              <input
                type="email"
                placeholder="you@company.com"
                onChange={changeHandler}
                name="username"
                required
                value={employeeFormData.username}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-xs font-semibold text-ks-heading">
                  Password
                </label>
                <NavLink
                  to="/forgot-password"
                  className="text-xs font-medium text-ks-primary hover:underline"
                >
                  Forgot password?
                </NavLink>
              </div>
              <input
                type="password"
                placeholder="Enter your password"
                onChange={changeHandler}
                name="password"
                required
                value={employeeFormData.password}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 px-6 py-3 rounded-xl font-semibold text-sm shadow-ks-sm active:scale-95 transition disabled:opacity-60"
              style={{
                backgroundColor: "var(--ks-brand-primary)",
                color: "var(--ks-text-on-brand)",
              }}
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="text-center text-xs text-ks-body space-y-2 pt-2 border-t border-ks-border">
            <p>
              Don&apos;t have an account?{" "}
              <NavLink className="font-semibold text-ks-primary hover:underline" to="/employee-signup">
                Create Account
              </NavLink>
            </p>
            <p>
              Administrator?{" "}
              <NavLink className="font-semibold text-ks-ai hover:underline" to="/admin-login">
                Open Admin Portal
              </NavLink>
            </p>
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-ks-subtle">
        KeySutra • Secure Role-Based Workspace
      </div>
    </div>
  );
};

export default EmployeeLogin;
