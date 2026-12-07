import React, { useState, useEffect } from 'react';
import { IoAdd, IoTrashOutline, IoPencilOutline, IoSearchOutline } from 'react-icons/io5';
import { RxCross2 } from 'react-icons/rx';
import { userApi } from '../../services/api';
import ProfilePic from '../../components/ProfilePic';
import toast from 'react-hot-toast';

const AllEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    role: '',
    accessRole: 'Viewer',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.accessRole = roleFilter;
      const res = await userApi.list(params);
      if (res.data.success) {
        setEmployees(res.data.data || []);
      }
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter]);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      username: '',
      role: '',
      accessRole: 'Viewer',
      password: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setEditingUser(emp);
    setFormData({
      name: emp.name || '',
      username: emp.username || '',
      role: emp.role || '',
      accessRole: emp.accessRole || 'Viewer',
      password: '',
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to remove user "${name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await userApi.delete(id);
      setEmployees((prev) => prev.filter((e) => e._id !== id));
      toast.success('User removed successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.username.trim() || !formData.role.trim()) {
      toast.error('Please complete all required fields');
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        const payload = {
          name: formData.name.trim(),
          username: formData.username.trim(),
          role: formData.role.trim(),
          accessRole: formData.accessRole,
        };
        if (formData.password.trim()) {
          payload.password = formData.password.trim();
        }
        const res = await userApi.update(editingUser._id, payload);
        toast.success('User updated successfully!');
        setEmployees((prev) =>
          prev.map((e) => (e._id === editingUser._id ? res.data.data : e))
        );
      } else {
        if (!formData.password || formData.password.length < 6) {
          toast.error('Password must be at least 6 characters');
          setSubmitting(false);
          return;
        }
        const res = await userApi.create(formData);
        toast.success('User created successfully!');
        setEmployees((prev) => [res.data.data, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save user');
    } finally {
      setSubmitting(false);
    }
  };

  const getRoleBadgeStyle = (role) => {
    if (role === 'Admin') {
      return { backgroundColor: 'var(--ks-brand-soft)', color: 'var(--ks-brand-primary)', borderColor: 'var(--ks-border-strong)' };
    }
    if (role === 'Editor') {
      return { backgroundColor: 'var(--ks-ai-soft)', color: 'var(--ks-ai-accent)', borderColor: 'var(--ks-ai-border)' };
    }
    return { backgroundColor: 'var(--ks-bg-secondary)', color: 'var(--ks-text-body)', borderColor: 'var(--ks-border)' };
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-ks-surface p-5 md:p-6 rounded-3xl shadow-ks-sm border border-ks-border texture-parchment texture-arch">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading">
            User &amp; Access Governance
          </h1>
          <p className="text-sm text-ks-body mt-0.5">
            Manage organization members and enforce role-based access permissions (Admin, Editor, Viewer).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 z-10">
          <div className="relative">
            <IoSearchOutline className="absolute left-3 top-2.5 text-ks-subtle text-base" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or role..."
              className="pl-9 pr-4 py-2 text-xs bg-ks-bg border border-ks-border text-ks-heading placeholder-ks-subtle rounded-xl outline-none focus:ring-2 focus:ring-ks-copper w-56"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-ks-bg border border-ks-border text-ks-heading rounded-xl outline-none font-medium"
          >
            <option value="">All Access Roles</option>
            <option value="Admin">Admin</option>
            <option value="Editor">Editor</option>
            <option value="Viewer">Viewer</option>
          </select>

          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 font-semibold rounded-xl text-xs shadow-ks-sm flex items-center gap-1.5 transition active:scale-95"
            style={{
              backgroundColor: 'var(--ks-brand-primary)',
              color: 'var(--ks-text-on-brand)',
            }}
          >
            <IoAdd className="text-base" /> Add Member
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-ks-surface rounded-2xl shadow-ks-sm border border-ks-border overflow-x-auto">
        {loading && employees.length === 0 ? (
          <div className="p-16 text-center text-sm text-ks-subtle">Loading member directory...</div>
        ) : employees.length === 0 ? (
          <div className="p-16 text-center text-sm text-ks-subtle texture-floral">
            No users match your criteria.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-ks-secondary/50 border-b border-ks-border text-ks-heading font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Member</th>
                <th className="py-3.5 px-4">Email / Username</th>
                <th className="py-3.5 px-4">Job Role</th>
                <th className="py-3.5 px-4">RBAC Access Role</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ks-border">
              {employees.map((emp) => (
                <tr key={emp._id} className="hover:bg-ks-secondary/25 transition">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <ProfilePic name={emp.name} size="w-8 h-8" textSize="text-xs" />
                      <span className="font-semibold text-ks-heading text-sm">{emp.name}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-ks-body font-mono">{emp.username}</td>
                  <td className="py-3.5 px-4 text-ks-heading font-medium">{emp.role}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border"
                      style={getRoleBadgeStyle(emp.accessRole || 'Viewer')}
                    >
                      {emp.accessRole || 'Viewer'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold"
                      style={
                        emp.isActive !== false
                          ? { backgroundColor: 'var(--ks-success-soft)', color: 'var(--ks-success)' }
                          : { backgroundColor: 'var(--ks-danger-soft)', color: 'var(--ks-danger)' }
                      }
                    >
                      {emp.isActive !== false ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleOpenEdit(emp)}
                        className="p-1.5 text-ks-subtle hover:text-ks-primary rounded-lg hover:bg-ks-secondary transition"
                        title="Edit user details and role"
                      >
                        <IoPencilOutline className="text-base" />
                      </button>
                      <button
                        onClick={() => handleDelete(emp._id, emp.name)}
                        className="p-1.5 text-ks-subtle hover:bg-ks-secondary rounded-lg transition"
                        style={{ color: 'var(--ks-danger)' }}
                        title="Delete user"
                      >
                        <IoTrashOutline className="text-base" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit User Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: 'var(--ks-bg-overlay)' }}
        >
          <div className="bg-ks-surface border border-ks-border rounded-3xl shadow-ks-lg w-full max-w-lg p-6">
            <div className="flex justify-between items-center pb-3 border-b border-ks-border">
              <h3 className="font-display text-xl font-bold text-ks-heading">
                {editingUser ? 'Edit Member & Permissions' : 'Add New Member'}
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
                <label className="block font-semibold text-ks-heading mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Rohan Deshmukh"
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                />
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">Email / Username *</label>
                <input
                  type="email"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="e.g. rohan@keysutra.io"
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                />
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">Job Title / Role *</label>
                <input
                  type="text"
                  required
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  placeholder="e.g. Senior Frontend Architect"
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                />
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">RBAC System Role *</label>
                <select
                  value={formData.accessRole}
                  onChange={(e) => setFormData({ ...formData, accessRole: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                >
                  <option value="Viewer">Viewer (Read-only access to authorized projects &amp; tasks)</option>
                  <option value="Editor">Editor (Create/edit tasks, change status, comments, attachments)</option>
                  <option value="Admin">Admin (Full administrative control, user &amp; team management)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-ks-heading mb-1">
                  {editingUser ? 'Password (Leave blank to keep current)' : 'Password *'}
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={editingUser ? '••••••••' : 'Minimum 6 characters'}
                  className="w-full px-3 py-2 rounded-xl border border-ks-border bg-ks-bg text-ks-heading outline-none focus:ring-2 focus:ring-ks-copper"
                />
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
                  {submitting ? 'Saving...' : editingUser ? 'Update Member' : 'Create Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllEmployees;
