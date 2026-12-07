import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { NavLink, useNavigate } from "react-router-dom";
import { authApi } from "../services/api";
import { useAuth } from "../Context/AuthContext";
import KeySutraLogo from "./Brand/KeySutraLogo";
import ThemeToggle from "./Brand/ThemeToggle";
import { IoShieldCheckmarkOutline } from "react-icons/io5";

const AdminLogin = () => {
  const { login } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [adminFormData, setAdminFormData] = useState({
    username: "",
    password: "",
  });

  function changeHandler(event) {
    const { name, value } = event.target;
    setAdminFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  const navigate = useNavigate();

  async function submitHandler(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await authApi.loginAdmin(adminFormData);
      login(response.data.token, response.data.data, true);
      toast.success(response.data.message || "Logged in as Administrator");
      navigate("/admin-home");
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid administrator credentials");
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
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider border mb-3"
              style={{
                backgroundColor: "var(--ks-ai-soft)",
                color: "var(--ks-ai-accent)",
                borderColor: "var(--ks-ai-border)",
              }}
            >
              <IoShieldCheckmarkOutline className="text-sm" /> Governance & Control
            </span>
            <h1 className="font-display text-3xl font-bold text-ks-heading">
              Administrator Portal
            </h1>
            <p className="text-xs text-ks-body mt-1.5">
              Sign in to manage KeySutra teams, permissions, and analytics.
            </p>
          </div>

          <div className="sutra-divider" />

          <form onSubmit={submitHandler} className="w-full flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">
                Admin Username / Email
              </label>
              <input
                type="text"
                name="username"
                required
                value={adminFormData.username}
                onChange={changeHandler}
                placeholder="Enter admin username or email"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">
                Password
              </label>
              <input
                type="password"
                name="password"
                required
                value={adminFormData.password}
                onChange={changeHandler}
                placeholder="Enter administrator password"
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
              {submitting ? "Authenticating..." : "Enter Admin Console"}
            </button>
          </form>

          <div className="text-center text-xs text-ks-body pt-2 border-t border-ks-border flex justify-between items-center">
            <NavLink to="/" className="font-medium text-ks-body hover:text-ks-primary transition">
              ← Back to Home
            </NavLink>
            <NavLink to="/employee-login" className="font-semibold text-ks-primary hover:underline">
              Member Sign In →
            </NavLink>
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-ks-subtle">
        KeySutra • Enterprise Governance Console
      </div>
    </div>
  );
};

export default AdminLogin;
