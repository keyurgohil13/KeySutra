import React, { useEffect, useState } from 'react';
import { CgNotes } from 'react-icons/cg';
import { IoPersonSharp, IoBarChartOutline, IoSettingsOutline, IoLogOutOutline } from 'react-icons/io5';
import { FaCheckDouble, FaPeopleGroup } from 'react-icons/fa6';
import { analyticsApi, teamApi } from '../../services/api';
import { useAuth } from '../../Context/AuthContext';
import { useNavigate } from 'react-router-dom';
import KeySutraLogo from '../Brand/KeySutraLogo';
import ProfilePic from '../ProfilePic';
import toast from 'react-hot-toast';

const Sidebar = ({ onSelectSection, selectedSection, onCloseMobile }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState({
    totalTasks: 0,
    completedTasks: 0,
    completionRate: 0,
    totalTeams: 0,
  });
  const [topTeams, setTopTeams] = useState([]);

  useEffect(() => {
    const fetchSidebarData = async () => {
      try {
        const [analyticsRes, teamsRes] = await Promise.allSettled([
          analyticsApi.get(),
          teamApi.list(),
        ]);

        if (analyticsRes.status === 'fulfilled' && analyticsRes.value.data.success) {
          const summary = analyticsRes.value.data.analytics.summary;
          setMetrics((prev) => ({
            ...prev,
            totalTasks: summary.totalTasks,
            completedTasks: summary.completedTasks,
            completionRate: summary.completionRate,
          }));
        }

        if (teamsRes.status === 'fulfilled' && teamsRes.value.data.success) {
          const list = teamsRes.value.data.teams || [];
          setMetrics((prev) => ({ ...prev, totalTeams: list.length }));
          setTopTeams(list.slice(0, 3));
        }
      } catch (err) {
        console.warn('Failed to load sidebar metrics:', err.message);
      }
    };

    fetchSidebarData();
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Signed out of KeySutra');
    navigate('/admin-login');
  };

  const navItems = [
    {
      title: 'Kanban Tasks',
      icon: <CgNotes />,
      key: 'AllTasks',
      count: `${metrics.completedTasks}/${metrics.totalTasks}`,
      progress: metrics.completionRate,
    },
    {
      title: 'Analytics & Reports',
      icon: <IoBarChartOutline />,
      key: 'Analytics',
      count: `${metrics.completionRate}% Done`,
      progress: metrics.completionRate,
    },
    {
      title: 'All Members',
      icon: <IoPersonSharp />,
      key: 'AllEmployees',
      count: 'RBAC Directory',
    },
    {
      title: 'Completed Tasks',
      icon: <FaCheckDouble />,
      key: 'CompletedTasks',
      count: `${metrics.completedTasks} Done`,
    },
    {
      title: 'Teams & Groups',
      icon: <FaPeopleGroup />,
      key: 'AllGroups',
      count: `${metrics.totalTeams} Teams`,
    },
    {
      title: 'Settings',
      icon: <IoSettingsOutline />,
      key: 'Settings',
      count: 'Scheduler Config',
    },
  ];

  return (
    <aside className="w-72 h-full bg-ks-surface text-ks-heading border-r border-ks-border flex flex-col justify-between p-4 overflow-y-auto">
      <div>
        {/* Compact KeySutra Sidebar Brand */}
        <div className="pb-4 mb-4 border-b border-ks-border flex items-center justify-between">
          <KeySutraLogo variant="compact" size="sm" />
        </div>

        {/* User Badge */}
        <div className="p-3 mb-4 rounded-2xl bg-ks-secondary/60 border border-ks-border flex items-center gap-3">
          <ProfilePic name={user?.name || 'Administrator'} size="w-9 h-9" textSize="text-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-ks-heading truncate">
              {user?.name || 'Administrator'}
            </p>
            <p className="text-[10px] text-ks-subtle font-mono truncate">
              {user?.username || 'admin'}
            </p>
          </div>
          <span
            className="px-2 py-0.5 text-[10px] font-bold rounded-full border"
            style={{
              backgroundColor: 'var(--ks-ai-soft)',
              color: 'var(--ks-ai-accent)',
              borderColor: 'var(--ks-ai-border)',
            }}
          >
            Admin
          </span>
        </div>

        {/* Navigation Sections */}
        <nav className="flex flex-col gap-1.5" aria-label="Admin navigation">
          {navItems.map((item) => {
            const isSelected = selectedSection === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  onSelectSection(item.key);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full text-left p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                  isSelected
                    ? 'shadow-ks-xs'
                    : 'border-transparent hover:border-ks-border hover:bg-ks-secondary/50 text-ks-body'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: 'var(--ks-brand-primary)',
                        borderColor: 'var(--ks-brand-primary)',
                        color: 'var(--ks-text-on-brand)',
                      }
                    : undefined
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="text-lg flex-shrink-0"
                    style={{ color: isSelected ? 'var(--ks-text-on-brand)' : 'var(--ks-brand-primary)' }}
                  >
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <p
                      className="text-xs font-bold truncate"
                      style={{ color: isSelected ? 'var(--ks-text-on-brand)' : 'var(--ks-text-heading)' }}
                    >
                      {item.title}
                    </p>
                    <p
                      className="text-[10px]"
                      style={{
                        color: isSelected ? 'var(--ks-text-on-brand)' : 'var(--ks-text-muted)',
                        opacity: isSelected ? 0.85 : 1,
                      }}
                    >
                      {item.count}
                    </p>
                  </div>
                </div>

                {typeof item.progress === 'number' && item.progress > 0 && !isSelected && (
                  <span className="text-[10px] font-bold text-ks-subtle">{item.progress}%</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Teams Summary */}
        {topTeams.length > 0 && (
          <div className="mt-6 p-3.5 bg-ks-secondary/45 rounded-2xl border border-ks-border">
            <h3 className="text-[11px] font-bold text-ks-subtle uppercase tracking-wider mb-2">
              Active Teams
            </h3>
            <div className="flex flex-col gap-1.5">
              {topTeams.map((team) => (
                <div key={team._id} className="flex justify-between items-center text-xs text-ks-body">
                  <span className="truncate max-w-[150px] font-medium text-ks-heading">{team.name}</span>
                  <span className="text-[10px] text-ks-subtle">{team.members?.length || 0} members</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Logout Button */}
      <div className="pt-4 border-t border-ks-border mt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-ks-secondary hover:bg-ks-muted text-ks-heading font-semibold rounded-xl text-xs transition active:scale-95 border border-ks-border shadow-ks-xs"
          style={{ color: 'var(--ks-danger)' }}
        >
          <IoLogOutOutline className="text-lg" /> Sign Out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
