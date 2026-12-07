import React, { useState } from 'react';
import { AiOutlineMenu, AiOutlineClose } from 'react-icons/ai';
import AllTasks from './AllTasks';
import AllEmployees from './AllEmployees';
import AllGroups from './AllGroups';
import CompletedTasks from './CompletedTasks';
import AdminSettings from './AdminSettings';
import AnalyticsDashboard from '../../components/Analytics/AnalyticsDashboard';
import Sidebar from '../../components/Home/Sidebar';
import NotificationCenter from '../../components/Notifications/NotificationCenter';
import TaskDetailModal from '../../components/Tasks/TaskDetailModal';
import ThemeToggle from '../../components/Brand/ThemeToggle';

const AdminHome = () => {
  const [selectedSection, setSelectedSection] = useState('AllTasks');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderSection = () => {
    switch (selectedSection) {
      case 'AllTasks':
        return <AllTasks />;
      case 'Analytics':
        return <AnalyticsDashboard />;
      case 'AllEmployees':
        return <AllEmployees />;
      case 'AllGroups':
        return <AllGroups />;
      case 'CompletedTasks':
        return <CompletedTasks />;
      case 'Settings':
        return <AdminSettings />;
      default:
        return <AllTasks />;
    }
  };

  return (
    <div className="flex h-screen bg-ks-bg text-ks-heading overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full flex-shrink-0">
        <Sidebar onSelectSection={setSelectedSection} selectedSection={selectedSection} />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          style={{ backgroundColor: 'var(--ks-bg-overlay)' }}
        >
          <div className="relative h-full">
            <Sidebar
              onSelectSection={setSelectedSection}
              selectedSection={selectedSection}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-ks-surface border-b border-ks-border px-4 md:px-6 flex items-center justify-between shadow-ks-xs flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle admin sidebar"
              className="lg:hidden p-2 rounded-xl border border-ks-border bg-ks-secondary text-ks-heading"
            >
              {mobileMenuOpen ? <AiOutlineClose className="text-lg" /> : <AiOutlineMenu className="text-lg" />}
            </button>

            <span className="text-xs font-bold px-3 py-1 bg-ks-secondary text-ks-primary border border-ks-border rounded-lg uppercase tracking-wider">
              {selectedSection.replace(/([A-Z])/g, ' $1').trim()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <NotificationCenter onSelectTask={(taskId) => setSelectedTaskId(taskId)} />
          </div>
        </header>

        {/* Scrollable View Area */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          {renderSection()}
        </main>
      </div>

      {/* Task Detail Modal triggered from notification */}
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

export default AdminHome;
