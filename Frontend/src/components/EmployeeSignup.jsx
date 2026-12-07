import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { PiEyeClosed, PiEyeDuotone } from "react-icons/pi";
import { toast } from "react-hot-toast";
import { authApi } from "../services/api";
import { useAuth } from "../Context/AuthContext";
import KeySutraLogo from "./Brand/KeySutraLogo";
import ThemeToggle from "./Brand/ThemeToggle";

const EmployeeSignup = () => {
  const { login } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const [employee, setEmployee] = useState({
    name: "",
    username: "",
    password: "",
    confirmPassword: "",
    role: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const changeHandler = (event) => {
    const { name, value } = event.target;
    setError(false);
    setEmployee((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (employee.password !== employee.confirmPassword) {
      setError(true);
      toast.error("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      const response = await authApi.createEmployee(employee);
      if (response.data.token) {
        login(response.data.token, response.data.data, false);
      }
      toast.success("Welcome to KeySutra! Account created.");
      navigate("/employee-dashboard");
    } catch (err) {
      if (err.response?.data?.errors) {
        toast.error(err.response.data.errors[0].msg);
      } else {
        toast.error(err.response?.data?.message || "Registration failed");
      }
    } finally {
      setSubmitting(false);
    }
  };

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

      <div className="flex-1 flex items-center justify-center py-6">
        <div
          className={`w-full max-w-md bg-ks-surface border border-ks-border rounded-3xl shadow-ks-lg texture-parchment texture-arch p-8 md:p-9 flex flex-col gap-5 transition-all duration-500 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <div className="text-center">
            <h1 className="font-display text-3xl font-bold text-ks-heading">
              Join KeySutra
            </h1>
            <p className="text-xs text-ks-body mt-1">
              Create your workspace account to collaborate with your team.
            </p>
          </div>

          <div className="sutra-divider" />

          <form className="w-full flex flex-col gap-3.5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1">Full Name</label>
              <input
                type="text"
                placeholder="e.g. Ananya Sharma"
                required
                name="name"
                value={employee.name}
                onChange={changeHandler}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1">Job Role / Title</label>
              <input
                type="text"
                placeholder="e.g. Product Engineer"
                required
                name="role"
                value={employee.role}
                onChange={changeHandler}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1">Work Email</label>
              <input
                type="email"
                placeholder="ananya@company.com"
                required
                name="username"
                value={employee.username}
                onChange={changeHandler}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1">Password</label>
              <div className="relative w-full flex items-center">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Minimum 6 characters"
                  required
                  name="password"
                  value={employee.password}
                  onChange={changeHandler}
                  className={`w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition ${
                    error ? "border-red-500" : "border-ks-border"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 text-ks-subtle hover:text-ks-heading text-lg"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <PiEyeDuotone /> : <PiEyeClosed />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1">Confirm Password</label>
              <div className="relative w-full flex items-center">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  required
                  name="confirmPassword"
                  value={employee.confirmPassword}
                  onChange={changeHandler}
                  className={`w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition ${
                    error ? "border-red-500" : "border-ks-border"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 text-ks-subtle hover:text-ks-heading text-lg"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <PiEyeDuotone /> : <PiEyeClosed />}
                </button>
              </div>
              {error && (
                <p className="text-xs mt-1 font-medium" style={{ color: "var(--ks-danger)" }}>
                  Passwords must match.
                </p>
              )}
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
              {submitting ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <div className="text-center text-xs text-ks-body pt-2 border-t border-ks-border space-y-1.5">
            <p>
              Already have an account?{" "}
              <NavLink to="/employee-login" className="font-semibold text-ks-primary hover:underline">
                Sign In
              </NavLink>
            </p>
            <NavLink to="/" className="inline-block text-ks-subtle hover:text-ks-heading">
              ← Back to Home
            </NavLink>
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-ks-subtle">
        KeySutra • New accounts start with Viewer access; Administrators can elevate roles.
      </div>
    </div>
  );
};

export default EmployeeSignup;
