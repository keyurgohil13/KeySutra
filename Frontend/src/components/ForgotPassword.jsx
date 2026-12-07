import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi } from "../services/api";
import KeySutraLogo from "./Brand/KeySutraLogo";
import ThemeToggle from "./Brand/ThemeToggle";

const ForgotPassword = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 80);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword({ email });
      setSentMessage(res.data.message);
      toast.success("Password recovery request processed");
    } catch (error) {
      toast.error(error.response?.data?.message || "Please enter a valid email address");
    } finally {
      setSubmitting(false);
    }
  };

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
            <h1 className="font-display text-3xl font-bold text-ks-heading">
              Recover Access
            </h1>
            <p className="text-xs text-ks-body mt-1.5">
              Enter your registered work email to receive recovery instructions.
            </p>
          </div>

          <div className="sutra-divider" />

          {sentMessage ? (
            <div
              className="p-4 rounded-xl border text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--ks-ai-soft)",
                borderColor: "var(--ks-ai-border)",
                color: "var(--ks-text-heading)",
              }}
            >
              {sentMessage}
            </div>
          ) : (
            <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-xs font-semibold text-ks-heading mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="you@company.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full px-6 py-3 rounded-xl font-semibold text-sm shadow-ks-sm active:scale-95 transition disabled:opacity-60"
                style={{
                  backgroundColor: "var(--ks-brand-primary)",
                  color: "var(--ks-text-on-brand)",
                }}
              >
                {submitting ? "Processing..." : "Send Recovery Instructions"}
              </button>
            </form>
          )}

          <div className="text-center text-xs text-ks-body pt-2 border-t border-ks-border flex justify-between">
            <NavLink to="/employee-login" className="font-semibold text-ks-primary hover:underline">
              ← Back to Sign In
            </NavLink>
            <NavLink to="/" className="text-ks-subtle hover:text-ks-heading">
              Home
            </NavLink>
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-ks-subtle">
        KeySutra • Work, Connected Intelligently.
      </div>
    </div>
  );
};

export default ForgotPassword;
