import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  IoArrowForward,
  IoShieldCheckmarkOutline,
  IoGridOutline,
  IoAnalyticsOutline,
  IoNotificationsOutline,
} from "react-icons/io5";
import KeySutraLogo from "../components/Brand/KeySutraLogo";
import ThemeToggle from "../components/Brand/ThemeToggle";
import { AIBadge } from "../components/Brand/AIBadge";

const Home = ({ token, adminToken }) => {
  const [isVisible, setIsVisible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 60);
    return () => clearTimeout(timer);
  }, []);

  const features = [
    {
      icon: <IoGridOutline className="text-xl text-ks-primary" />,
      title: "Interactive Kanban Sutra",
      desc: "Drag-and-drop task orchestration across To Do, In Progress, In Review, and Completed with instant sync.",
    },
    {
      icon: <IoNotificationsOutline className="text-xl text-ks-ai" />,
      title: "Intelligent Deadline Watch",
      desc: "Automated scheduler monitors approaching due dates and delivers real-time alerts without noise.",
    },
    {
      icon: <IoAnalyticsOutline className="text-xl text-ks-copper" />,
      title: "Live Workspace Telemetry",
      desc: "Real database analytics tracking completion velocity, team workloads, and priority distribution.",
    },
    {
      icon: <IoShieldCheckmarkOutline className="text-xl text-ks-primary" />,
      title: "Granular RBAC Governance",
      desc: "Enforced Admin, Editor, and Viewer boundaries protecting sensitive workflows and audit trails.",
    },
  ];

  return (
    <div className="min-h-screen bg-ks-bg texture-jaali flex flex-col justify-between relative overflow-hidden">
      {/* Top Bar */}
      <header className="w-full max-w-7xl mx-auto px-6 md:px-12 py-5 flex items-center justify-between z-10">
        <KeySutraLogo variant="horizontal" size="md" showTagline />
        <div className="flex items-center gap-3">
          <ThemeToggle showLabel />
        </div>
      </header>

      {/* Hero Section */}
      <main className="w-full max-w-6xl mx-auto px-6 md:px-12 py-8 md:py-12 z-10 flex flex-col items-center">
        <div
          className={`w-full rounded-3xl bg-ks-surface border border-ks-border shadow-ks-lg texture-parchment texture-arch p-8 md:p-14 transition-all duration-700 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Editorial Narrative */}
            <div className="lg:col-span-7 flex flex-col items-start text-left">
              <AIBadge label="Work, Connected Intelligently." className="mb-5" />

              <h1 className="font-display text-4xl md:text-5xl font-bold text-ks-heading leading-tight tracking-tight">
                Crafted Precision for{" "}
                <span className="text-ks-primary italic">Connected</span> Teams.
              </h1>

              <p className="mt-4 text-base md:text-lg text-ks-body leading-relaxed max-w-xl">
                KeySutra unites structured task architecture, real-time Kanban collaboration,
                and automated deadline intelligence in a workspace built with enduring clarity.
              </p>

              {/* Portal Entry Actions */}
              <div className="mt-8 flex flex-wrap gap-4 w-full sm:w-auto">
                <NavLink
                  to={token ? "/employee-dashboard" : "/employee-login"}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold text-sm shadow-ks-md transition-all active:scale-95"
                  style={{
                    backgroundColor: "var(--ks-brand-primary)",
                    color: "var(--ks-text-on-brand)",
                  }}
                >
                  <span>{token ? "Open Employee Workspace" : "Member Sign In"}</span>
                  <IoArrowForward />
                </NavLink>

                <button
                  type="button"
                  onClick={() => {
                    adminToken ? navigate("/admin-home") : navigate("/admin-login");
                  }}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold text-sm border border-ks-border-strong bg-ks-secondary hover:bg-ks-muted text-ks-heading shadow-ks-xs transition-all active:scale-95"
                >
                  <span>{adminToken ? "Open Admin Console" : "Administrator Portal"}</span>
                  <IoArrowForward />
                </button>
              </div>

              <div className="mt-6 flex items-center gap-4 text-xs text-ks-subtle">
                <span>New team member?</span>
                <NavLink
                  to="/employee-signup"
                  className="font-semibold text-ks-primary hover:underline"
                >
                  Create an account
                </NavLink>
              </div>
            </div>

            {/* Right Architectural Feature Grid */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-ks-elevated/90 border border-ks-border shadow-ks-xs flex items-start gap-3.5 transition hover:border-ks-copper"
                >
                  <div className="p-2.5 rounded-xl bg-ks-secondary border border-ks-border flex-shrink-0">
                    {feat.icon}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-ks-heading">{feat.title}</h2>
                    <p className="text-xs text-ks-body mt-1 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 md:px-12 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-ks-subtle z-10">
        <div className="flex items-center gap-2">
          <KeySutraLogo variant="icon" size="sm" />
          <span>KeySutra Workspace Platform • Work, Connected Intelligently.</span>
        </div>
        <span>Built for clarity, governance, and real-time momentum.</span>
      </footer>
    </div>
  );
};

export default Home;
