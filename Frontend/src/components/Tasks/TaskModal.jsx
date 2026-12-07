import React, { useState, useEffect } from 'react';
import { RxCross2 } from 'react-icons/rx';
import { taskApi, userApi, teamApi, projectApi } from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['To Do', 'In Progress', 'In Review', 'Completed'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Urgent'];

const TaskModal = ({ isOpen, onClose, onTaskSaved, initialTask = null }) => {
  const isEditing = Boolean(initialTask && initialTask._id);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'To Do',
    priority: 'Medium',
    startDate: '',
    dueDate: '',
    assignees: [],
    team: '',
    project: '',
    tags: '',
  });

  const [employees, setEmployees] = useState([]);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const loadOptions = async () => {
      try {
        const [empRes, teamRes, projRes] = await Promise.allSettled([
          userApi.list(),
          teamApi.list(),
          projectApi.getEmployeeProjects(),
        ]);

        if (empRes.status === 'fulfilled' && empRes.value.data.success) {
          setEmployees(empRes.value.data.data || []);
        }
        if (teamRes.status === 'fulfilled' && teamRes.value.data.success) {
          setTeams(teamRes.value.data.teams || []);
        }
        if (projRes.status === 'fulfilled' && projRes.value.data.success) {
          setProjects(projRes.value.data.projects || []);
        }
      } catch (err) {
        console.warn('Failed to load task form options:', err.message);
      }
    };

    loadOptions();
  }, [isOpen]);

  useEffect(() => {
    if (initialTask) {
      setFormData({
        title: initialTask.title || '',
        description: initialTask.description || '',
        status: initialTask.status || 'To Do',
        priority: initialTask.priority || 'Medium',
        startDate: initialTask.startDate ? initialTask.startDate.slice(0, 10) : '',
        dueDate: initialTask.dueDate ? initialTask.dueDate.slice(0, 10) : '',
        assignees: (initialTask.assignees || []).map((a) => (typeof a === 'object' ? a._id : a)),
        team: initialTask.team ? (typeof initialTask.team === 'object' ? initialTask.team._id : initialTask.team) : '',
        project: initialTask.project ? (typeof initialTask.project === 'object' ? initialTask.project._id : initialTask.project) : '',
        tags: Array.isArray(initialTask.tags) ? initialTask.tags.join(', ') : '',
      });
    } else {
      const today = new Date().toISOString().slice(0, 10);
      const in3Days = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      setFormData({
        title: '',
        description: '',
        status: 'To Do',
        priority: 'Medium',
        startDate: today,
        dueDate: in3Days,
        assignees: [],
        team: '',
        project: '',
        tags: '',
      });
    }
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleAssignee = (id) => {
    setFormData((prev) => ({
      ...prev,
      assignees: prev.assignees.includes(id)
        ? prev.assignees.filter((aid) => aid !== id)
        : [...prev.assignees, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Task title is required');
      return;
    }
    if (!formData.description.trim()) {
      toast.error('Task description is required');
      return;
    }
    if (!formData.dueDate) {
      toast.error('Due date is required');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      status: formData.status,
      priority: formData.priority,
      startDate: formData.startDate ? new Date(formData.startDate).toISOString() : undefined,
      dueDate: new Date(formData.dueDate).toISOString(),
      assignees: formData.assignees,
      team: formData.team || null,
      project: formData.project || null,
      tags: formData.tags
        ? formData.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        const res = await taskApi.update(initialTask._id, payload);
        toast.success('Task updated successfully!');
        if (onTaskSaved) onTaskSaved(res.data.task);
      } else {
        const res = await taskApi.create(payload);
        toast.success('Task created successfully!');
        if (onTaskSaved) onTaskSaved(res.data.task);
      }
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save task';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 text-sm rounded-xl border border-ks-border bg-ks-bg text-ks-heading placeholder-ks-subtle focus:ring-2 focus:ring-ks-copper outline-none transition';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto"
      style={{ backgroundColor: 'var(--ks-bg-overlay)' }}
    >
      <div className="bg-ks-surface border border-ks-border rounded-3xl shadow-ks-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 md:p-8">
        <div className="flex justify-between items-center pb-4 border-b border-ks-border">
          <h2 className="font-display text-2xl font-bold text-ks-heading">
            {isEditing ? 'Edit Task' : 'Create New Task'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="text-ks-subtle hover:text-ks-heading p-2 rounded-full hover:bg-ks-secondary transition"
          >
            <RxCross2 className="text-xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold text-ks-heading mb-1.5">
              Task Title <span style={{ color: 'var(--ks-danger)' }}>*</span>
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Implement interactive Kanban synchronization"
              maxLength={150}
              required
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ks-heading mb-1.5">
              Description <span style={{ color: 'var(--ks-danger)' }}>*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Provide detailed instructions, acceptance criteria, and technical context..."
              rows={4}
              maxLength={5000}
              required
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">Priority</label>
              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className={inputCls}
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">Status</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className={inputCls}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">Start Date</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">
                Due Date <span style={{ color: 'var(--ks-danger)' }}>*</span>
              </label>
              <input
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                required
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">Project (Optional)</label>
              <select
                name="project"
                value={formData.project}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="">No Project</option>
                {projects.map((proj) => (
                  <option key={proj._id} value={proj._id}>
                    {proj.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ks-heading mb-1.5">Team (Optional)</label>
              <select
                name="team"
                value={formData.team}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="">No Team</option>
                {teams.map((tm) => (
                  <option key={tm._id} value={tm._id}>
                    {tm.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ks-heading mb-1.5">
              Assign Team Members
            </label>
            <div className="max-h-36 overflow-y-auto border border-ks-border bg-ks-bg rounded-xl p-2 divide-y divide-ks-border">
              {employees.length === 0 ? (
                <p className="text-xs text-ks-subtle p-2">No team members loaded</p>
              ) : (
                employees.map((emp) => {
                  const isAssigned = formData.assignees.includes(emp._id);
                  return (
                    <div
                      key={emp._id}
                      onClick={() => toggleAssignee(emp._id)}
                      className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition text-xs ${
                        isAssigned
                          ? 'bg-ks-secondary font-semibold text-ks-primary'
                          : 'hover:bg-ks-secondary/50 text-ks-heading'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isAssigned}
                          onChange={() => {}}
                          className="rounded cursor-pointer accent-ks-terracotta"
                        />
                        <span>{emp.name}</span>
                        <span className="text-[11px] text-ks-subtle">({emp.role || emp.accessRole})</span>
                      </div>
                      <span className="text-[11px] text-ks-subtle">{emp.username}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ks-heading mb-1.5">Tags (Comma-separated)</label>
            <input
              type="text"
              name="tags"
              value={formData.tags}
              onChange={handleChange}
              placeholder="frontend, architecture, sprint-4"
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-ks-border">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl border border-ks-border bg-ks-secondary hover:bg-ks-muted text-ks-heading text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl text-xs font-semibold shadow-ks-sm active:scale-95 transition disabled:opacity-50"
              style={{
                backgroundColor: 'var(--ks-brand-primary)',
                color: 'var(--ks-text-on-brand)',
              }}
            >
              {submitting ? 'Saving...' : isEditing ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
