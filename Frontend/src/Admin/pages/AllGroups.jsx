import React, { useState, useEffect } from 'react';
import { IoPeopleOutline, IoAdd, IoTrashOutline, IoPencilOutline } from 'react-icons/io5';
import { RxCross2 } from 'react-icons/rx';
import { teamApi, userApi } from '../../services/api';
import ProfilePic from '../../components/ProfilePic';
import toast from 'react-hot-toast';

const AllGroups = () => {
  const [teams, setTeams] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    lead: '',
    members: [],
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchTeamsAndEmployees = async () => {
    try {
      setLoading(true);
      const [teamRes, empRes] = await Promise.all([teamApi.list(), userApi.list()]);
      if (teamRes.data.success) {
        setTeams(teamRes.data.teams || []);
      }
      if (empRes.data.success) {
        setEmployees(empRes.data.data || []);
      }
    } catch {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeamsAndEmployees();
  }, []);

  const handleOpenAdd = () => {
    setEditingTeam(null);
    setFormData({
      name: '',
      description: '',
      lead: '',
      members: [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tm) => {
    setEditingTeam(tm);
    setFormData({
      name: tm.name || '',
      description: tm.description || '',
      lead: tm.lead ? (typeof tm.lead === 'object' ? tm.lead._id : tm.lead) : '',
      members: (tm.members || []).map((m) => (typeof m === 'object' ? m._id : m)),
    });
    setIsModalOpen(true);
  };

  const toggleMember = (id) => {
    setFormData((prev) => ({
      ...prev,
      members: prev.members.includes(id)
        ? prev.members.filter((mid) => mid !== id)
        : [...prev.members, id],
    }));
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete team "${name}"?`)) return;
    try {
      await teamApi.delete(id);
      setTeams((prev) => prev.filter((t) => t._id !== id));
      toast.success('Team deleted successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete team');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Team name is required');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        lead: formData.lead || null,
        members: formData.members,
      };

      if (editingTeam) {
        const res = await teamApi.update(editingTeam._id, payload);
        toast.success('Team updated successfully!');
        setTeams((prev) => prev.map((t) => (t._id === editingTeam._id ? res.data.team : t)));
      } else {
        const res = await teamApi.create(payload);
        toast.success('Team created successfully!');
        setTeams((prev) => [...prev, res.data.team]);
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save team');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-ks-surface p-5 md:p-6 rounded-3xl shadow-ks-sm border border-ks-border texture-parchment texture-arch">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading">
            Teams &amp; Guilds
          </h1>
          <p className="text-sm text-ks-body mt-0.5">
            Organize members into collaborative pods with designated leads and clear accountability.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 font-semibold rounded-xl text-xs shadow-ks-sm flex items-center gap-1.5 transition active:scale-95 z-10"
          style={{
            backgroundColor: 'var(--ks-brand-primary)',
            color: 'var(--ks-text-on-brand)',
          }}
        >
          <IoAdd className="text-base" /> Create Team
        </button>
      </div>

      {loading && teams.length === 0 ? (
        <div className="p-16 text-center text-sm text-ks-subtle bg-ks-surface rounded-2xl border border-ks-border">
          Loading teams...
        </div>
      ) : teams.length === 0 ? (
        <div className="p-16 text-center text-sm text-ks-subtle bg-ks-surface rounded-2xl border border-ks-border texture-floral">
          No teams found. Click &ldquo;Create Team&rdquo; to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map((tm) => (
            <div
              key={tm._id}
              className="bg-ks-surface p-5 rounded-2xl shadow-ks-xs border border-ks-border flex flex-col justify-between hover:border-ks-copper hover:shadow-ks-md transition"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-ks-secondary text-ks-primary border border-ks-border rounded-xl">
                      <IoPeopleOutline className="text-xl" />
                    </div>
                    <h3 className="font-display font-bold text-ks-heading text-base">{tm.name}</h3>
                  </div>

                  <div className="flex items-center gap-1 text-ks-subtle">
                    <button
                      onClick={() => handleOpenEdit(tm)}
                      className="p-1.5 hover:text-ks-primary rounded-lg hover:bg-ks-secondary transition"
                      title="Edit Team"
                    >
                      <IoPencilOutline className="text-base" />
                    </button>
                    <button
                      onClick={() => handleDelete(tm._id, tm.name)}
                      className="p-1.5 rounded-lg hover:bg-ks-secondary transition"
                      style={{ color: 'var(--ks-danger)' }}
                      title="Delete Team"
                    >
                      <IoTrashOutline className="text-base" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-ks-body line-clamp-3 leading-relaxed mt-2 min-h-[36px]">
                  {tm.description || 'No description provided.'}
                </p>

                {tm.lead && (
                  <div className="mt-3 text-xs flex items-center gap-2 text-ks-body">
                    <span className="font-semibold text-ks-subtle">Lead:</span>
                    <span className="font-semibold text-ks-heading">
                      {typeof tm.lead === 'object' ? tm.lead.name : 'Assigned Lead'}
                    </span>
                  </div>
                )}
              </div>

              <div className="pt-4 mt-4 border-t border-ks-border flex items-center justify-between text-xs">
                <span className="text-ks-subtle font-medium">
                  {tm.members?.length || 0} Member{tm.members?.length === 1 ? '' : 's'}
                </span>
                <div className="flex items-center -space-x-1.5">
                  {(tm.members || []).slice(0, 5).map((m) => (
                    <div key={m._id || m} title={m.name || 'Member'}>
                      <ProfilePic name={m.name} size="w-7 h-7" textSize="text-xs" />
                    </div>
                  ))}
                  {(tm.members || []).length > 5 && (
                    <span className="w-7 h-7 rounded-full bg-ks-secondary text-ks-heading font-bold text-[10px] flex items-center justify-center border border-ks-border">
                      +{tm.members.length - 5}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: 'var(--ks-bg-overlay)' }}
        >
          <div className="bg-ks-surface border border-ks-border rounded-3xl shadow-ks-lg w-full max-w-lg p-6">
            <div className="flex justify-between items-center pb-3 border-b border-ks-border">
              <h3 className="font-display text-xl font-bold text-ks-heading">
                {editingTeam ? 'Edit Team' : 'Create New Team'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-ks-subtle hover:text-ks-heading p-1.5 rounded-full hover:bg-ks-secondary transition"
              >
                <RxCross2 className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-ks-heading mb-1">Team Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Core Product Engineering"
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                />
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Goals, technical responsibilities, or project scope..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                />
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">Team Lead</label>
                <select
                  value={formData.lead}
                  onChange={(e) => setFormData({ ...formData, lead: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                >
                  <option value="">Select Team Lead (Optional)</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name} ({emp.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">Select Members</label>
                <div className="max-h-40 overflow-y-auto border border-ks-border bg-ks-bg rounded-xl p-2 divide-y divide-ks-border">
                  {employees.map((emp) => {
                    const selected = formData.members.includes(emp._id);
                    return (
                      <div
                        key={emp._id}
                        onClick={() => toggleMember(emp._id)}
                        className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition ${
                          selected
                            ? 'bg-ks-secondary font-semibold text-ks-primary'
                            : 'hover:bg-ks-secondary/50 text-ks-heading'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => {}}
                            className="rounded accent-ks-terracotta"
                          />
                          <span>{emp.name}</span>
                        </div>
                        <span className="text-[10px] text-ks-subtle">{emp.role}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-ks-border mt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-ks-border bg-ks-secondary text-ks-heading hover:bg-ks-muted font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl font-semibold shadow-ks-xs transition disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--ks-brand-primary)',
                    color: 'var(--ks-text-on-brand)',
                  }}
                >
                  {submitting ? 'Saving...' : editingTeam ? 'Update Team' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllGroups;
