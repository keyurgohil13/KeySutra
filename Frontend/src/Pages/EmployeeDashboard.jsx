import React, { useState } from "react";
import { CiLogout } from "react-icons/ci";
import { AiOutlineMenu, AiOutlineClose } from "react-icons/ai";
import EmployeeOverview from "../components/EmployeeOverview";
import EmployeeProjects from "../components/modals/EmployeeProjects";
import EmployeeTasks from "../components/EmployeeTasks";
import EmployeeReports from "../components/EmployeeReports";
import NotificationCenter from "../components/Notifications/NotificationCenter";
import TaskDetailModal from "../components/Tasks/TaskDetailModal";
import ProfilePic from "../components/ProfilePic";
import KeySutraLogo from "../components/Brand/KeySutraLogo";
import ThemeToggle from "../components/Brand/ThemeToggle";
import { useAuth } from "../Context/AuthContext";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const EmployeeDashboard = () => {
  const { user, logout, accessRole } = useAuth();
  const [activeTab, setActiveTab] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const navigate = useNavigate();

  function logoutHandler() {
    toast((t) => (
      <div className="flex flex-col gap-2 p-1">
        <span className="text-sm font-medium text-ks-heading">
          Sign out of KeySutra?
        </span>
        <div className="flex gap-2 justify-end mt-1">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1 text-xs bg-ks-secondary hover:bg-ks-muted text-ks-heading rounded-md border border-ks-border"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              toast.dismiss(t.id);
              logout();
              navigate("/employee-login");
            }}
            className="px-3 py-1 text-xs font-semibold rounded-md shadow-ks-xs"
            style={{
              backgroundColor: "var(--ks-danger)",
              color: "#FFFFFF",
            }}
          >
            Confirm Logout
          </button>
        </div>
      </div>
    ));
  }

  const tabs = [
    { key: "Overview", label: "Overview" },
    { key: "Tasks", label: "Tasks (Kanban)" },
    { key: "Projects", label: "Projects" },
    { key: "Reports", label: "Analytics" },
  ];

  return (
    <div className="min-h-screen bg-ks-bg text-ks-heading flex flex-col transition-colors duration-200">
      {/* Top Navigation Bar */}
      <nav className="w-full px-4 sm:px-8 md:px-14 py-3 flex justify-between items-center bg-ks-surface/95 backdrop-blur-md border-b border-ks-border sticky top-0 z-40 shadow-ks-xs">
        <div className="flex items-center gap-6 md:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab("Overview")}
            className="flex items-center focus:outline-none"
            aria-label="KeySutra Overview"
          >
            <KeySutraLogo variant="horizontal" size="sm" />
          </button>

          {/* Desktop Tabs */}
          <div className="hidden md:flex gap-1.5 bg-ks-secondary/70 p-1 rounded-2xl border border-ks-border">
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`py-1.5 px-4 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? "bg-ks-surface text-ks-primary shadow-ks-xs border border-ks-border"
                      : "text-ks-body hover:text-ks-heading hover:bg-ks-surface/50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-xl border border-ks-border bg-ks-secondary text-ks-heading"
            >
              {menuOpen ? <AiOutlineClose className="text-xl" /> : <AiOutlineMenu className="text-xl" />}
            </button>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2.5 md:gap-3">
          <ThemeToggle />
          <NotificationCenter onSelectTask={(taskId) => setSelectedTaskId(taskId)} />

          <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-ks-border">
            <ProfilePic name={user?.name || "User"} size="w-8 h-8" textSize="text-xs" />
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold text-ks-heading leading-tight">
                {user?.name || "Team Member"}
              </span>
              <span className="text-[10px] text-ks-body font-medium">
                {user?.role || "Staff"} •{" "}
                <span className="font-bold text-ks-primary uppercase">
                  {accessRole || "Viewer"}
                </span>
              </span>
            </div>
          </div>

          <button
            onClick={logoutHandler}
            title="Log out"
            aria-label="Log out"
            className="p-2 text-ks-body hover:text-ks-primary hover:bg-ks-secondary rounded-xl transition cursor-pointer"
          >
            <CiLogout className="text-2xl" />
          </button>
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {menuOpen && (
        <div className="md:hidden bg-ks-surface border-b border-ks-border px-6 py-4 flex flex-col gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setActiveTab(tab.key);
                setMenuOpen(false);
              }}
              className={`py-2.5 px-4 rounded-xl text-left font-semibold text-sm transition ${
                activeTab === tab.key
                  ? "text-ks-on-brand"
                  : "text-ks-body hover:bg-ks-secondary"
              }`}
              style={
                activeTab === tab.key
                  ? { backgroundColor: "var(--ks-brand-primary)", color: "var(--ks-text-on-brand)" }
                  : undefined
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Active Tab Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6">
        {activeTab === "Overview" && <EmployeeOverview employee={user} />}
        {activeTab === "Tasks" && <EmployeeTasks />}
        {activeTab === "Projects" && <EmployeeProjects />}
        {activeTab === "Reports" && <EmployeeReports />}
      </main>

      {/* Modal opened directly from notification */}
      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          isOpen={Boolean(selectedTaskId)}
          onClose={() => setSelectedTaskId(null)}
        />
      )}
    </div>
  );
};

export default EmployeeDashboard;
