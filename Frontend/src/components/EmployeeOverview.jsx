import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { BsPinAngle } from 'react-icons/bs';
import { AiOutlineThunderbolt } from 'react-icons/ai';
import { IoAlertCircleOutline } from 'react-icons/io5';
import EmployeeProjectModal from './EmployeeProject';
import { projectApi, analyticsApi } from '../services/api';
import { useAuth } from '../Context/AuthContext';
import { useTheme } from '../Context/ThemeContext';
import { AIInsightPanel } from './Brand/AIBadge';
import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';

const EmployeeOverview = ({ employee }) => {
  const { user, canCreateEditTask } = useAuth();
  const { isDark } = useTheme();
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [pendingProjects, setPendingProjects] = useState([]);
  const [quote, setQuote] = useState(null);
  const [metrics, setMetrics] = useState({
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
  });

  const today = new Date();
  const finalDate = today.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    let isMounted = true;
    const fetchQuote = async () => {
      try {
        const res = await axios.get(`${apiUrl}/quote`);
        if (isMounted && res.data) {
          const item = Array.isArray(res.data) ? res.data[0] : res.data;
          setQuote(item);
        }
      } catch {
        if (isMounted) {
          setQuote({
            q: 'Productivity is never an accident. It is always the result of a commitment to excellence.',
            a: 'Paul J. Meyer',
          });
        }
      }
    };
    fetchQuote();
    return () => {
      isMounted = false;
    };
  }, []);

  const fetchPendingProjects = async () => {
    try {
      const res = await projectApi.getEmployeeProjects();
      if (res.data.success) {
        setPendingProjects(res.data.projects || []);
      }
    } catch (err) {
      console.warn('Failed to fetch pending projects:', err.message);
    }
  };

  const fetchMetrics = async () => {
    try {
      const res = await analyticsApi.get();
      if (res.data.success && res.data.analytics?.summary) {
        setMetrics(res.data.analytics.summary);
      }
    } catch (err) {
      console.warn('Failed to load metrics:', err.message);
    }
  };

  useEffect(() => {
    fetchPendingProjects();
    fetchMetrics();
  }, []);

  useEffect(() => {
    if (projectModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [projectModalOpen]);

  const progressData = [
    { name: 'To Do', count: metrics.pendingTasks },
    { name: 'In Progress', count: metrics.inProgressTasks },
    { name: 'Completed', count: metrics.completedTasks },
  ];

  const firstName = employee?.name
    ? employee.name.split(' ')[0]
    : user?.name
    ? user.name.split(' ')[0]
    : 'Colleague';

  return (
    <div className="mb-8 flex flex-col gap-6">
      {/* Parchment & Architectural Hero Banner */}
      <section className="rounded-3xl bg-ks-surface border border-ks-border shadow-ks-sm texture-parchment texture-arch p-6 md:p-8 flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="text-xs font-semibold text-ks-subtle uppercase tracking-widest">
            {finalDate}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-ks-heading mt-1">
            Welcome back,{' '}
            <span className="text-ks-primary italic">{firstName}</span>
          </h1>
          <p className="text-sm text-ks-body mt-1">
            KeySutra Workspace — Work, Connected Intelligently.
          </p>
        </div>

        {canCreateEditTask && (
          <button
            onClick={() => setProjectModalOpen(true)}
            className="px-5 py-2.5 text-sm font-semibold rounded-xl shadow-ks-sm transition active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--ks-brand-primary)',
              color: 'var(--ks-text-on-brand)',
            }}
          >
            + New Project
          </button>
        )}
      </section>

      {projectModalOpen && (
        <EmployeeProjectModal
          setProject={setProjectModalOpen}
          project={projectModalOpen}
          onProjectCreated={fetchPendingProjects}
        />
      )}

      {/* Grid Dashboard */}
      <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* KPI Column */}
        <div className="md:row-span-2 p-4 gap-3.5 flex flex-col bg-ks-surface shadow-ks-sm rounded-3xl border border-ks-border">
          {/* Total Tasks Card */}
          <div className="bg-ks-secondary/70 p-4 rounded-2xl border border-ks-border">
            <div className="flex gap-4 items-center">
              <div className="bg-ks-surface border border-ks-border rounded-xl w-12 h-12 flex justify-center items-center text-ks-primary shadow-ks-xs flex-shrink-0">
                <BsPinAngle className="text-2xl" />
              </div>
              <div className="min-w-0">
                <p className="text-ks-body font-semibold text-xs">Total Tasks</p>
                <p className="text-2xl font-bold text-ks-heading">
                  {metrics.completedTasks}/{metrics.totalTasks}
                </p>
              </div>
            </div>
            <div className="relative w-full bg-ks-muted h-2 rounded-full mt-3 overflow-hidden">
              <div
                className="h-2 rounded-full transition-all duration-500"
                style={{
                  width: `${metrics.completionRate}%`,
                  backgroundColor: 'var(--ks-brand-primary)',
                }}
              />
            </div>
            <p className="text-[11px] text-ks-primary font-bold mt-1.5">
              {metrics.completionRate}% completed
            </p>
          </div>

          {/* In Progress Tasks Card */}
          <div
            className="p-4 rounded-2xl border"
            style={{
              backgroundColor: 'var(--ks-ai-soft)',
              borderColor: 'var(--ks-ai-border)',
            }}
          >
            <div className="flex gap-4 items-center">
              <div
                className="bg-ks-surface border rounded-xl w-12 h-12 flex justify-center items-center shadow-ks-xs flex-shrink-0"
                style={{ borderColor: 'var(--ks-ai-border)', color: 'var(--ks-ai-accent)' }}
              >
                <AiOutlineThunderbolt className="text-2xl" />
              </div>
              <div className="min-w-0">
                <p className="text-ks-body font-semibold text-xs">In Progress</p>
                <p className="text-2xl font-bold text-ks-heading">{metrics.inProgressTasks}</p>
              </div>
            </div>
            <p className="text-[11px] font-medium mt-2" style={{ color: 'var(--ks-ai-accent)' }}>
              Active tasks in flow
            </p>
          </div>

          {/* Overdue Tasks Card */}
          <div
            className="p-4 rounded-2xl border"
            style={{
              backgroundColor: 'var(--ks-danger-soft)',
              borderColor: 'var(--ks-border)',
            }}
          >
            <div className="flex gap-4 items-center">
              <div
                className="bg-ks-surface border border-ks-border rounded-xl w-12 h-12 flex justify-center items-center shadow-ks-xs flex-shrink-0"
                style={{ color: 'var(--ks-danger)' }}
              >
                <IoAlertCircleOutline className="text-2xl" />
              </div>
              <div className="min-w-0">
                <p className="text-ks-body font-semibold text-xs">Overdue Tasks</p>
                <p className="text-2xl font-bold" style={{ color: 'var(--ks-danger)' }}>
                  {metrics.overdueTasks}
                </p>
              </div>
            </div>
            <p className="text-[11px] font-semibold mt-2" style={{ color: 'var(--ks-danger)' }}>
              {metrics.overdueTasks > 0
                ? 'Requires immediate attention'
                : 'All deadlines on schedule'}
            </p>
          </div>

          {/* Mini Workflow Trend */}
          <div className="mt-1 p-2">
            <h4 className="text-xs font-bold text-ks-subtle uppercase tracking-wider mb-2">
              Workflow Distribution
            </h4>
            <div className="h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? '#604435' : '#E8D6C9'}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: isDark ? '#D0AD96' : '#66564C' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: isDark ? '#D0AD96' : '#66564C' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#35231B' : '#FFFFFF',
                      borderColor: isDark ? '#604435' : '#E8D6C9',
                      borderRadius: '12px',
                      color: isDark ? '#F5DCC3' : '#38251D',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke={isDark ? '#F6B58D' : '#8E3214'}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: isDark ? '#76B7A8' : '#397F78' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Middle: Workspace Role & Status */}
        <div className="bg-ks-surface p-6 shadow-ks-sm rounded-3xl border border-ks-border flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-ks-heading mb-3">
              Workspace Profile
            </h3>
            <div className="space-y-2.5 text-xs text-ks-body">
              <div className="flex justify-between py-2 border-b border-ks-border">
                <span className="font-medium text-ks-subtle">Access Role</span>
                <span className="font-bold text-ks-primary">{user?.accessRole || 'Viewer'}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-ks-border">
                <span className="font-medium text-ks-subtle">Job Title</span>
                <span className="font-semibold text-ks-heading">{user?.role || 'Team Member'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-medium text-ks-subtle">Queued To Do</span>
                <span className="font-bold text-ks-copper">{metrics.pendingTasks}</span>
              </div>
            </div>
          </div>
          <div className="p-3.5 mt-4 bg-ks-secondary/70 border border-ks-border rounded-2xl text-[11px] text-ks-body font-medium leading-relaxed">
            Drag and drop task cards in the <strong className="text-ks-heading">Tasks (Kanban)</strong> tab to synchronize team momentum in real time.
          </div>
        </div>

        {/* Right: Sutra Intelligence / Daily Perspective Panel */}
        <AIInsightPanel
          title="Daily Sutra"
          badge="Workspace Focus"
          className="rounded-3xl flex flex-col justify-between"
        >
          <div className="flex flex-col gap-2 my-auto">
            {quote ? (
              <>
                <p className="font-display text-base text-ks-heading italic leading-relaxed">
                  &ldquo;{quote.q}&rdquo;
                </p>
                <p className="text-xs font-semibold text-ks-body text-right mt-1">
                  — {quote.a}
                </p>
              </>
            ) : (
              <p className="text-xs text-ks-subtle">Loading daily perspective...</p>
            )}
          </div>
          <div className="text-[10px] font-medium text-ks-subtle text-right mt-4 pt-2 border-t border-ks-border">
            KeySutra Intelligence Layer
          </div>
        </AIInsightPanel>

        {/* Bottom Col-Span-2: Active Team Projects Table (clean flat surface for table legibility) */}
        <div className="bg-ks-surface shadow-ks-sm p-6 md:col-span-2 rounded-3xl border border-ks-border">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display font-bold text-lg text-ks-heading">
              Active Team Projects
            </h3>
            <span className="text-xs bg-ks-secondary px-3 py-1 rounded-full font-semibold text-ks-primary border border-ks-border">
              {pendingProjects.length} Pending
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="bg-ks-secondary/70 text-ks-heading font-bold border-b border-ks-border">
                  <th className="p-3 rounded-tl-xl">Project Title</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Created Date</th>
                  <th className="p-3 rounded-tr-xl">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ks-border">
                {pendingProjects.length > 0 ? (
                  pendingProjects.map((p) => (
                    <tr key={p._id} className="hover:bg-ks-secondary/35 transition">
                      <td className="p-3 font-semibold text-ks-heading max-w-[14rem] truncate">
                        {p.title}
                      </td>
                      <td className="p-3 text-ks-body max-w-[18rem] truncate">
                        {p.description}
                      </td>
                      <td className="p-3 text-ks-subtle">
                        {p.createdAt ? format(new Date(p.createdAt), 'dd MMM yyyy') : '—'}
                      </td>
                      <td className="p-3 font-semibold text-ks-primary">
                        {p.deadline ? format(new Date(p.deadline), 'dd MMM yyyy') : '—'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-10 text-center text-ks-subtle texture-floral">
                      No pending projects. Create one above to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeOverview;
