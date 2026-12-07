import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  IoCheckmarkCircleOutline,
  IoTimeOutline,
  IoAlertCircleOutline,
  IoTrendingUpOutline,
  IoCalendarOutline,
} from 'react-icons/io5';
import { analyticsApi, teamApi, userApi } from '../../services/api';
import { useAuth } from '../../Context/AuthContext';
import { useTheme } from '../../Context/ThemeContext';
import { AIBadge } from '../Brand/AIBadge';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const AnalyticsDashboard = () => {
  const { isAdmin } = useAuth();
  const { isDark } = useTheme();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [teamId, setTeamId] = useState('');
  const [memberId, setMemberId] = useState('');

  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);

  const STATUS_COLORS = {
    'To Do': isDark ? '#A98670' : '#8C786C',
    'In Progress': isDark ? '#76B7A8' : '#397F78',
    'In Review': '#D47C4B',
    Completed: isDark ? '#F6B58D' : '#8E3214',
  };

  const PRIORITY_COLORS = {
    Urgent: isDark ? '#F08A7E' : '#A62C22',
    High: '#D47C4B',
    Medium: isDark ? '#F6B58D' : '#A94B20',
    Low: isDark ? '#76B7A8' : '#397F78',
  };

  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const [teamsRes, usersRes] = await Promise.allSettled([
          teamApi.list(),
          userApi.list(),
        ]);
        if (teamsRes.status === 'fulfilled' && teamsRes.value.data.success) {
          setTeams(teamsRes.value.data.teams || []);
        }
        if (usersRes.status === 'fulfilled' && usersRes.value.data.success) {
          setMembers(usersRes.value.data.data || []);
        }
      } catch (err) {
        console.warn('Failed to load analytics filters:', err.message);
      }
    };
    if (isAdmin) loadFilterOptions();
  }, [isAdmin]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (teamId) params.teamId = teamId;
      if (memberId) params.memberId = memberId;

      const res = await analyticsApi.get(params);
      if (res.data.success) {
        setData(res.data.analytics);
      }
    } catch {
      toast.error('Failed to load analytics metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [startDate, endDate, teamId, memberId]);

  const summary = data?.summary || {
    totalTasks: 0,
    completedTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
  };

  const statusChartData = (data?.tasksByStatus || []).map((s) => ({
    name: s.name || s.status,
    count: s.count,
    color: STATUS_COLORS[s.name || s.status] || '#8E3214',
  }));

  const priorityChartData = (data?.tasksByPriority || []).map((p) => ({
    name: p.name || p.priority,
    count: p.count,
    color: PRIORITY_COLORS[p.name || p.priority] || '#D47C4B',
  }));

  const memberPerformance = data?.memberPerformance || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const recentActivities = data?.recentActivities || [];

  const tooltipStyle = {
    backgroundColor: isDark ? '#35231B' : '#FFFFFF',
    borderColor: isDark ? '#604435' : '#E8D6C9',
    borderRadius: '12px',
    color: isDark ? '#F5DCC3' : '#38251D',
    fontSize: '12px',
  };

  return (
    <div className="flex flex-col gap-6 p-2 md:p-4 max-w-7xl mx-auto">
      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-ks-surface p-6 rounded-3xl shadow-ks-sm border border-ks-border texture-parchment texture-arch">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading">
              Analytics &amp; Progress Telemetry
            </h1>
            <AIBadge label="Live Metrics" />
          </div>
          <p className="text-sm text-ks-body">
            Real-time completion velocity, team workload balance, and deadline forecasts.
          </p>
        </div>

        {/* Date and entity filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs z-10">
          <div className="flex items-center gap-1.5 bg-ks-bg border border-ks-border px-3 py-1.5 rounded-xl text-ks-heading">
            <IoCalendarOutline className="text-ks-subtle" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-transparent outline-none text-ks-heading"
              title="Start Date"
            />
            <span className="text-ks-subtle">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-transparent outline-none text-ks-heading"
              title="End Date"
            />
          </div>

          {isAdmin && (
            <>
              <select
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                className="bg-ks-bg border border-ks-border px-3 py-2 rounded-xl text-ks-heading font-medium outline-none"
              >
                <option value="">All Teams</option>
                {teams.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="bg-ks-bg border border-ks-border px-3 py-2 rounded-xl text-ks-heading font-medium outline-none"
              >
                <option value="">All Members</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </>
          )}

          {(startDate || endDate || teamId || memberId) && (
            <button
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setTeamId('');
                setMemberId('');
              }}
              className="text-xs font-semibold text-ks-primary hover:underline px-2"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {loading && !data ? (
        <div className="p-16 text-center text-ks-subtle font-medium">Calculating live metrics...</div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-ks-surface p-5 rounded-2xl shadow-ks-xs border border-ks-border flex flex-col justify-between">
              <span className="text-xs font-semibold text-ks-body">Total Tasks</span>
              <p className="text-3xl font-extrabold text-ks-heading mt-2">{summary.totalTasks}</p>
              <span className="text-[11px] text-ks-subtle mt-1">Across accessible scope</span>
            </div>

            <div className="bg-ks-surface p-5 rounded-2xl shadow-ks-xs border border-ks-border flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-ks-primary">Completed</span>
                <IoCheckmarkCircleOutline className="text-ks-primary text-lg" />
              </div>
              <p className="text-3xl font-extrabold text-ks-primary mt-2">{summary.completedTasks}</p>
              <div className="w-full bg-ks-secondary rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${summary.completionRate}%`, backgroundColor: 'var(--ks-brand-primary)' }}
                />
              </div>
              <span className="text-[11px] text-ks-primary font-semibold mt-1">
                {summary.completionRate}% completion rate
              </span>
            </div>

            <div
              className="p-5 rounded-2xl shadow-ks-xs border flex flex-col justify-between"
              style={{ backgroundColor: 'var(--ks-ai-soft)', borderColor: 'var(--ks-ai-border)' }}
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold" style={{ color: 'var(--ks-ai-accent)' }}>
                  In Progress
                </span>
                <IoTrendingUpOutline className="text-lg" style={{ color: 'var(--ks-ai-accent)' }} />
              </div>
              <p className="text-3xl font-extrabold text-ks-heading mt-2">{summary.inProgressTasks}</p>
              <span className="text-[11px] mt-1" style={{ color: 'var(--ks-ai-accent)' }}>
                Actively underway
              </span>
            </div>

            <div className="bg-ks-surface p-5 rounded-2xl shadow-ks-xs border border-ks-border flex flex-col justify-between">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-ks-body">Pending / To Do</span>
                <IoTimeOutline className="text-ks-subtle text-lg" />
              </div>
              <p className="text-3xl font-extrabold text-ks-heading mt-2">{summary.pendingTasks}</p>
              <span className="text-[11px] text-ks-subtle mt-1">Queued for execution</span>
            </div>

            <div
              className="p-5 rounded-2xl shadow-ks-xs border flex flex-col justify-between"
              style={{ backgroundColor: 'var(--ks-danger-soft)', borderColor: 'var(--ks-border)' }}
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold" style={{ color: 'var(--ks-danger)' }}>
                  Overdue Tasks
                </span>
                <IoAlertCircleOutline className="text-lg" style={{ color: 'var(--ks-danger)' }} />
              </div>
              <p className="text-3xl font-extrabold mt-2" style={{ color: 'var(--ks-danger)' }}>
                {summary.overdueTasks}
              </p>
              <span className="text-[11px] font-medium mt-1" style={{ color: 'var(--ks-danger)' }}>
                Passed scheduled deadline
              </span>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-ks-surface p-6 rounded-2xl shadow-ks-sm border border-ks-border flex flex-col">
              <h2 className="font-display text-lg font-bold text-ks-heading mb-4">Tasks by Status</h2>
              <div className="h-64 w-full">
                {statusChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-ks-subtle texture-floral">
                    No tasks recorded
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#604435' : '#E8D6C9'} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: isDark ? '#D0AD96' : '#66564C' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: isDark ? '#D0AD96' : '#66564C' }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {statusChartData.map((entry, index) => (
                          <Cell key={`status-cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-ks-surface p-6 rounded-2xl shadow-ks-sm border border-ks-border flex flex-col">
              <h2 className="font-display text-lg font-bold text-ks-heading mb-4">Tasks by Priority</h2>
              <div className="h-64 w-full">
                {priorityChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-ks-subtle texture-floral">
                    No tasks recorded
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priorityChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#604435' : '#E8D6C9'} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: isDark ? '#D0AD96' : '#66564C' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: isDark ? '#D0AD96' : '#66564C' }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {priorityChartData.map((entry, index) => (
                          <Cell key={`priority-cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Member Performance & Upcoming Deadlines */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-ks-surface p-6 rounded-2xl shadow-ks-sm border border-ks-border">
              <h2 className="font-display text-lg font-bold text-ks-heading mb-4">
                Team Member Performance
              </h2>
              <div className="overflow-x-auto">
                {memberPerformance.length === 0 ? (
                  <p className="text-xs text-ks-subtle py-8 text-center texture-floral">
                    No member performance data available.
                  </p>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-ks-border bg-ks-secondary/50 text-ks-heading">
                        <th className="py-2.5 px-3 font-semibold">Member</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Completed</th>
                        <th className="py-2.5 px-3 font-semibold text-center">In Progress</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Overdue</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Completion</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ks-border">
                      {memberPerformance.map((m) => {
                        const totalAssigned =
                          m.assigned || m.assignedTasks || m.totalTasks || m.completed + m.inProgress + m.overdue || 1;
                        const pct = Math.round((m.completed / totalAssigned) * 100);

                        return (
                          <tr key={m.memberId || m._id} className="hover:bg-ks-secondary/30">
                            <td className="py-3 px-3 font-medium text-ks-heading">
                              {m.name || 'Unknown'}
                              <span className="block text-[10px] text-ks-subtle">{m.role || m.accessRole}</span>
                            </td>
                            <td className="py-3 px-3 text-center font-bold" style={{ color: 'var(--ks-success)' }}>
                              {m.completed}
                            </td>
                            <td className="py-3 px-3 text-center font-semibold" style={{ color: 'var(--ks-ai-accent)' }}>
                              {m.inProgress}
                            </td>
                            <td className="py-3 px-3 text-center font-semibold" style={{ color: 'var(--ks-danger)' }}>
                              {m.overdue}
                            </td>
                            <td className="py-3 px-3 text-right font-bold text-ks-heading">{pct}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-ks-surface p-6 rounded-2xl shadow-ks-sm border border-ks-border flex flex-col texture-manuscript">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-ks-heading">
                  Upcoming Deadlines (7 Days)
                </h2>
                <AIBadge label="Deadline Watch" />
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-ks-border max-h-72">
                {upcomingDeadlines.length === 0 ? (
                  <p className="text-xs text-ks-subtle py-8 text-center texture-floral">
                    No approaching deadlines in the next 7 days.
                  </p>
                ) : (
                  upcomingDeadlines.map((t) => (
                    <div key={t._id} className="py-3 flex items-center justify-between">
                      <div className="min-w-0 flex-1 pr-3">
                        <p className="text-xs font-semibold text-ks-heading truncate">{t.title}</p>
                        <span className="text-[10px] text-ks-subtle">
                          Due: {t.dueDate ? format(new Date(t.dueDate), 'dd MMM yyyy') : 'No due date'}
                        </span>
                      </div>
                      <span
                        className="px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider border border-ks-border"
                        style={{
                          backgroundColor: 'var(--ks-bg-secondary)',
                          color: PRIORITY_COLORS[t.priority] || 'var(--ks-text-heading)',
                        }}
                      >
                        {t.priority}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Recent Task Activities */}
          <div className="bg-ks-surface p-6 rounded-2xl shadow-ks-sm border border-ks-border">
            <h2 className="font-display text-lg font-bold text-ks-heading mb-4">
              Recent Task Activities &amp; Audit Trail
            </h2>
            <div className="overflow-y-auto max-h-64 divide-y divide-ks-border text-xs">
              {recentActivities.length === 0 ? (
                <p className="text-xs text-ks-subtle py-8 text-center texture-floral">
                  No recent task activities.
                </p>
              ) : (
                recentActivities.map((act) => (
                  <div key={act._id} className="py-2.5 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-semibold text-ks-heading">{act.actorName}</span>{' '}
                      <span className="text-ks-body">{act.details || act.action}</span>
                    </div>
                    <span className="text-[10px] text-ks-subtle flex-shrink-0">
                      {act.createdAt ? format(new Date(act.createdAt), 'dd MMM HH:mm') : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
