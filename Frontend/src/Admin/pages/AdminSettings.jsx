import React, { useState, useEffect } from 'react';
import { settingsApi, notificationApi } from '../../services/api';
import { IoTimeOutline, IoMailOutline, IoNotificationsOutline } from 'react-icons/io5';
import { AIBadge } from '../../components/Brand/AIBadge';
import toast from 'react-hot-toast';

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    reminderLeadHours: 24,
    reminderIntervalMinutes: 15,
    overdueRemindersEnabled: true,
    emailNotificationsEnabled: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [triggering, setTriggering] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await settingsApi.get();
        if (res.data.success && res.data.settings) {
          setSettings(res.data.settings);
        }
      } catch {
        toast.error('Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await settingsApi.update({
        reminderLeadHours: Number(settings.reminderLeadHours),
        reminderIntervalMinutes: Number(settings.reminderIntervalMinutes),
        overdueRemindersEnabled: Boolean(settings.overdueRemindersEnabled),
        emailNotificationsEnabled: Boolean(settings.emailNotificationsEnabled),
      });
      if (res.data.success) {
        setSettings(res.data.settings);
        toast.success('Settings saved successfully!');
      }
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleRunRemindersNow = async () => {
    setTriggering(true);
    try {
      const res = await notificationApi.triggerReminders();
      if (res.data.success) {
        toast.success(
          `Deadline check complete! Approaching: ${res.data.approachingCount}, Notifications sent: ${res.data.notificationsCreated}`
        );
      }
    } catch {
      toast.error('Failed to run deadline check');
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return <div className="p-16 text-center text-sm text-ks-subtle">Loading system settings...</div>;
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div className="bg-ks-surface p-5 md:p-6 rounded-3xl shadow-ks-sm border border-ks-border texture-parchment texture-arch">
        <div className="flex flex-wrap items-center gap-3 mb-1">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading">
            System &amp; Reminder Configuration
          </h1>
          <AIBadge label="Scheduler Engine" />
        </div>
        <p className="text-sm text-ks-body mt-0.5">
          Configure automated background deadline monitoring intervals, lead times, and alert policies.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-ks-surface p-6 rounded-3xl shadow-ks-sm border border-ks-border flex flex-col gap-6 text-sm"
      >
        {/* Reminder Lead Hours */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-ks-border">
          <div>
            <span className="font-bold text-ks-heading flex items-center gap-2">
              <IoTimeOutline className="text-ks-primary text-lg" /> Deadline Reminder Lead Time (Hours)
            </span>
            <p className="text-xs text-ks-body mt-0.5">
              How many hours prior to task due date to notify assigned members (1 to 168 hours).
            </p>
          </div>
          <input
            type="number"
            min={1}
            max={168}
            value={settings.reminderLeadHours}
            onChange={(e) => setSettings({ ...settings, reminderLeadHours: e.target.value })}
            className="w-28 px-3 py-2 border border-ks-border bg-ks-bg text-ks-heading rounded-xl font-semibold text-center outline-none focus:ring-2 focus:ring-ks-copper"
          />
        </div>

        {/* Reminder Interval Minutes */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-ks-border">
          <div>
            <span className="font-bold text-ks-heading flex items-center gap-2">
              <IoNotificationsOutline className="text-ks-ai text-lg" /> Background Check Frequency (Minutes)
            </span>
            <p className="text-xs text-ks-body mt-0.5">
              Interval between automated deadline scheduler scans (1 to 1440 minutes).
            </p>
          </div>
          <input
            type="number"
            min={1}
            max={1440}
            value={settings.reminderIntervalMinutes}
            onChange={(e) => setSettings({ ...settings, reminderIntervalMinutes: e.target.value })}
            className="w-28 px-3 py-2 border border-ks-border bg-ks-bg text-ks-heading rounded-xl font-semibold text-center outline-none focus:ring-2 focus:ring-ks-copper"
          />
        </div>

        {/* Overdue Reminders Enabled */}
        <div className="flex items-center justify-between pb-5 border-b border-ks-border">
          <div>
            <span className="font-bold text-ks-heading">Overdue Task Alerts</span>
            <p className="text-xs text-ks-body mt-0.5">
              Continuously alert assignees when an uncompleted task passes its due date.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.overdueRemindersEnabled}
            onChange={(e) => setSettings({ ...settings, overdueRemindersEnabled: e.target.checked })}
            className="w-5 h-5 rounded cursor-pointer accent-ks-terracotta"
          />
        </div>

        {/* Email Notifications Toggle */}
        <div className="flex items-center justify-between pb-5 border-b border-ks-border">
          <div>
            <span className="font-bold text-ks-heading flex items-center gap-2">
              <IoMailOutline className="text-ks-ai text-lg" /> Email Delivery Dispatch
            </span>
            <p className="text-xs text-ks-body mt-0.5">
              Dispatch email notifications via SMTP configuration when credentials are configured.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.emailNotificationsEnabled}
            onChange={(e) => setSettings({ ...settings, emailNotificationsEnabled: e.target.checked })}
            className="w-5 h-5 rounded cursor-pointer accent-ks-terracotta"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={handleRunRemindersNow}
            disabled={triggering}
            className="px-4 py-2.5 rounded-xl border border-ks-border bg-ks-secondary hover:bg-ks-muted text-ks-heading text-xs font-semibold transition disabled:opacity-50"
          >
            {triggering ? 'Running check...' : 'Run Scheduled Check Now'}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl font-semibold text-xs shadow-ks-sm transition disabled:opacity-50"
            style={{
              backgroundColor: 'var(--ks-brand-primary)',
              color: 'var(--ks-text-on-brand)',
            }}
          >
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminSettings;
