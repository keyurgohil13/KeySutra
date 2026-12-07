import React, { useState, useEffect, useMemo } from 'react';
import {
  IoAdd,
  IoSearchOutline,
  IoCalendarOutline,
  IoChatbubbleOutline,
  IoAttachOutline,
  IoRefreshOutline,
} from 'react-icons/io5';
import { taskApi, userApi } from '../../services/api';
import { useAuth } from '../../Context/AuthContext';
import { useSocket } from '../../Context/SocketContext';
import ProfilePic from '../ProfilePic';
import TaskModal from '../Tasks/TaskModal';
import TaskDetailModal from '../Tasks/TaskDetailModal';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const COLUMNS = [
  { id: 'To Do', label: 'To Do', dotColor: '#8C786C' },
  { id: 'In Progress', label: 'In Progress', dotColor: '#397F78' },
  { id: 'In Review', label: 'In Review', dotColor: '#D47C4B' },
  { id: 'Completed', label: 'Completed', dotColor: '#2E6F5E' },
];

const getPriorityBadgeStyle = (priority) => {
  switch (priority) {
    case 'Urgent':
      return { backgroundColor: 'var(--ks-danger-soft)', color: 'var(--ks-danger)', borderColor: 'var(--ks-border)' };
    case 'High':
      return { backgroundColor: 'var(--ks-warning-soft)', color: 'var(--ks-warning)', borderColor: 'var(--ks-border)' };
    case 'Medium':
      return { backgroundColor: 'var(--ks-brand-soft)', color: 'var(--ks-brand-primary)', borderColor: 'var(--ks-border)' };
    default:
      return { backgroundColor: 'var(--ks-ai-soft)', color: 'var(--ks-ai-accent)', borderColor: 'var(--ks-ai-border)' };
  }
};

const KanbanBoard = () => {
  const { canCreateEditTask } = useAuth();
  const { socket } = useSocket();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [onlyUpcoming, setOnlyUpcoming] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (priorityFilter) params.priority = priorityFilter;
      if (assigneeFilter) params.assignee = assigneeFilter;
      if (onlyOverdue) params.overdue = 'true';
      if (onlyUpcoming) params.upcoming = 'true';
      if (onlyMine) params.mine = 'true';

      const res = await taskApi.list(params);
      if (res.data.success) {
        setTasks(res.data.tasks || []);
      }
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [search, priorityFilter, assigneeFilter, onlyOverdue, onlyUpcoming, onlyMine]);

  useEffect(() => {
    const loadEmployees = async () => {
      try {
        const res = await userApi.list();
        if (res.data.success) setEmployees(res.data.data || []);
      } catch (err) {
        console.warn('Failed to load team members:', err.message);
      }
    };
    loadEmployees();
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleCreated = (newTask) => {
      setTasks((prev) => {
        if (prev.some((t) => t._id === newTask._id)) return prev;
        return [newTask, ...prev];
      });
    };

    const handleUpdated = (updatedTask) => {
      setTasks((prev) => prev.map((t) => (t._id === updatedTask._id ? { ...t, ...updatedTask } : t)));
    };

    const handleDeleted = ({ taskId }) => {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    };

    socket.on('task:created', handleCreated);
    socket.on('task:updated', handleUpdated);
    socket.on('task:deleted', handleDeleted);

    return () => {
      socket.off('task:created', handleCreated);
      socket.off('task:updated', handleUpdated);
      socket.off('task:deleted', handleDeleted);
    };
  }, [socket]);

  const tasksByColumn = useMemo(() => {
    const grouped = {
      'To Do': [],
      'In Progress': [],
      'In Review': [],
      Completed: [],
    };
    tasks.forEach((task) => {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      } else {
        grouped['To Do'].push(task);
      }
    });
    return grouped;
  }, [tasks]);

  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e, columnId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleDragLeave = (e, columnId) => {
    if (dragOverColumn === columnId) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e, targetColumnId) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);

    if (!taskId) return;

    const targetTask = tasks.find((t) => String(t._id) === String(taskId));
    if (!targetTask || targetTask.status === targetColumnId) return;

    if (!canCreateEditTask) {
      toast.error('You do not have permission to change task statuses.');
      return;
    }

    const previousStatus = targetTask.status;

    setTasks((prev) =>
      prev.map((t) =>
        String(t._id) === String(taskId) ? { ...t, status: targetColumnId } : t
      )
    );

    try {
      const res = await taskApi.updateStatus(taskId, targetColumnId);
      if (res.data.success) {
        toast.success(`Moved to ${targetColumnId}`, { duration: 2000 });
      }
    } catch {
      setTasks((prev) =>
        prev.map((t) =>
          String(t._id) === String(taskId) ? { ...t, status: previousStatus } : t
        )
      );
      toast.error('Failed to update task status on server');
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await taskApi.delete(taskId);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      toast.success('Task deleted successfully');
    } catch {
      toast.error('Failed to delete task');
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top Controls Bar */}
      <div className="p-4 bg-ks-surface rounded-2xl shadow-ks-sm border border-ks-border mb-6 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          {/* Search box */}
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <IoSearchOutline className="absolute left-3 top-2.5 text-ks-subtle text-lg" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks, descriptions, tags..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-ks-bg border border-ks-border text-ks-heading placeholder-ks-subtle rounded-xl focus:ring-2 focus:ring-ks-copper outline-none transition"
            />
          </div>

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium text-ks-heading bg-ks-bg border border-ks-border rounded-xl outline-none focus:ring-2 focus:ring-ks-copper"
          >
            <option value="">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {/* Assignee filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium text-ks-heading bg-ks-bg border border-ks-border rounded-xl outline-none focus:ring-2 focus:ring-ks-copper"
          >
            <option value="">All Assignees</option>
            {employees.map((emp) => (
              <option key={emp._id} value={emp._id}>
                {emp.name}
              </option>
            ))}
          </select>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setOnlyMine((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                onlyMine
                  ? 'shadow-ks-xs'
                  : 'bg-ks-bg text-ks-body border-ks-border hover:bg-ks-secondary'
              }`}
              style={
                onlyMine
                  ? {
                      backgroundColor: 'var(--ks-brand-primary)',
                      color: 'var(--ks-text-on-brand)',
                      borderColor: 'var(--ks-brand-primary)',
                    }
                  : undefined
              }
            >
              My Tasks
            </button>
            <button
              onClick={() => setOnlyOverdue((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                onlyOverdue
                  ? 'shadow-ks-xs'
                  : 'bg-ks-bg text-ks-body border-ks-border hover:bg-ks-secondary'
              }`}
              style={
                onlyOverdue
                  ? {
                      backgroundColor: 'var(--ks-danger)',
                      color: '#FFFFFF',
                      borderColor: 'var(--ks-danger)',
                    }
                  : undefined
              }
            >
              Overdue
            </button>
            <button
              onClick={() => setOnlyUpcoming((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                onlyUpcoming
                  ? 'shadow-ks-xs'
                  : 'bg-ks-bg text-ks-body border-ks-border hover:bg-ks-secondary'
              }`}
              style={
                onlyUpcoming
                  ? {
                      backgroundColor: 'var(--ks-ai-accent)',
                      color: '#FFFFFF',
                      borderColor: 'var(--ks-ai-accent)',
                    }
                  : undefined
              }
            >
              Next 48h
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchTasks}
            className="p-2 text-ks-body hover:text-ks-heading hover:bg-ks-secondary rounded-xl border border-transparent hover:border-ks-border transition"
            title="Refresh tasks"
            aria-label="Refresh tasks"
          >
            <IoRefreshOutline className="text-xl" />
          </button>

          {canCreateEditTask && (
            <button
              onClick={() => {
                setEditingTask(null);
                setIsCreateOpen(true);
              }}
              className="px-4 py-2 font-semibold rounded-xl text-xs shadow-ks-sm flex items-center gap-1.5 transition active:scale-95"
              style={{
                backgroundColor: 'var(--ks-brand-primary)',
                color: 'var(--ks-text-on-brand)',
              }}
            >
              <IoAdd className="text-lg" /> New Task
            </button>
          )}
        </div>
      </div>

      {/* Kanban Board 4 Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 flex-1 items-start min-h-[500px]">
        {COLUMNS.map((col) => {
          const colTasks = tasksByColumn[col.id] || [];
          const isOver = dragOverColumn === col.id;

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={(e) => handleDragLeave(e, col.id)}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`rounded-2xl p-3 flex flex-col min-h-[540px] max-h-[calc(100vh-250px)] transition border-2 ${
                isOver
                  ? 'border-ks-copper bg-ks-secondary/80 shadow-ks-md scale-[1.01]'
                  : 'border-ks-border bg-ks-secondary/55'
              }`}
            >
              {/* Column Header */}
              <div className="p-3 rounded-xl border border-ks-border bg-ks-surface flex items-center justify-between mb-3 shadow-ks-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: col.dotColor }}
                  />
                  <h3 className="font-bold text-sm text-ks-heading">{col.label}</h3>
                </div>
                <span className="px-2.5 py-0.5 bg-ks-secondary text-ks-primary font-bold text-xs rounded-full border border-ks-border">
                  {colTasks.length}
                </span>
              </div>

              {/* Task Cards Container */}
              <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
                {loading && tasks.length === 0 ? (
                  <div className="p-8 text-center text-xs text-ks-subtle">Loading tasks...</div>
                ) : colTasks.length === 0 ? (
                  <div className="p-10 text-center text-xs text-ks-subtle border border-dashed border-ks-border-strong rounded-xl my-auto texture-floral">
                    No tasks in {col.label}
                  </div>
                ) : (
                  colTasks.map((t) => {
                    const isTaskOverdue =
                      t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < new Date();

                    return (
                      <div
                        key={t._id}
                        draggable={canCreateEditTask}
                        onDragStart={(e) => handleDragStart(e, t._id)}
                        onClick={() => setSelectedTaskId(t._id)}
                        className={`bg-ks-surface p-4 rounded-xl shadow-ks-xs border border-ks-border hover:border-ks-copper hover:shadow-ks-md transition cursor-pointer select-none group ${
                          draggedTaskId === t._id ? 'opacity-40' : 'opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider"
                            style={getPriorityBadgeStyle(t.priority)}
                          >
                            {t.priority}
                          </span>

                          {isTaskOverdue && (
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-bold border"
                              style={{
                                backgroundColor: 'var(--ks-danger-soft)',
                                color: 'var(--ks-danger)',
                                borderColor: 'var(--ks-border)',
                              }}
                            >
                              Overdue
                            </span>
                          )}
                        </div>

                        <h4 className="font-semibold text-ks-heading text-sm leading-snug line-clamp-2 group-hover:text-ks-primary transition">
                          {t.title}
                        </h4>
                        <p className="text-xs text-ks-body mt-1 line-clamp-2 leading-relaxed">
                          {t.description}
                        </p>

                        {t.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2.5">
                            {t.tags.slice(0, 3).map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 bg-ks-secondary text-ks-body text-[10px] font-medium rounded border border-ks-border"
                              >
                                #{tag}
                              </span>
                            ))}
                            {t.tags.length > 3 && (
                              <span className="text-[10px] text-ks-subtle">+{t.tags.length - 3}</span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-3 mt-3 border-t border-ks-border text-xs text-ks-subtle">
                          <div
                            className="flex items-center gap-1 text-[11px] font-medium"
                            style={{ color: isTaskOverdue ? 'var(--ks-danger)' : 'var(--ks-text-muted)' }}
                          >
                            <IoCalendarOutline />
                            <span>{t.dueDate ? format(new Date(t.dueDate), 'dd MMM') : 'No due date'}</span>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 text-ks-subtle text-xs">
                              {(t.commentsCount > 0 || t.comments?.length > 0) && (
                                <span className="flex items-center gap-0.5">
                                  <IoChatbubbleOutline />
                                  <span>{t.commentsCount || t.comments?.length}</span>
                                </span>
                              )}
                              {(t.attachmentsCount > 0 || t.attachments?.length > 0) && (
                                <span className="flex items-center gap-0.5">
                                  <IoAttachOutline />
                                  <span>{t.attachmentsCount || t.attachments?.length}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center -space-x-1.5">
                              {t.assignees?.length > 0 ? (
                                t.assignees.slice(0, 3).map((a) => (
                                  <div key={a._id || a} title={a.name || 'Assignee'}>
                                    <ProfilePic name={a.name} size="w-6 h-6" textSize="text-[10px]" />
                                  </div>
                                ))
                              ) : (
                                <span className="text-[10px] text-ks-subtle">Unassigned</span>
                              )}
                              {t.assignees?.length > 3 && (
                                <span className="w-6 h-6 rounded-full bg-ks-secondary text-ks-heading text-[10px] font-bold flex items-center justify-center border border-ks-border">
                                  +{t.assignees.length - 3}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isCreateOpen && (
        <TaskModal
          isOpen={isCreateOpen}
          initialTask={editingTask}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingTask(null);
          }}
          onTaskSaved={(savedTask) => {
            setTasks((prev) => {
              const exists = prev.some((t) => t._id === savedTask._id);
              if (exists) {
                return prev.map((t) => (t._id === savedTask._id ? savedTask : t));
              }
              return [savedTask, ...prev];
            });
          }}
        />
      )}

      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          isOpen={Boolean(selectedTaskId)}
          onClose={() => setSelectedTaskId(null)}
          onTaskUpdated={(updated) => {
            setTasks((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));
          }}
          onEditTask={(taskToEdit) => {
            setEditingTask(taskToEdit);
            setIsCreateOpen(true);
          }}
          onDeleteTask={handleDeleteTask}
        />
      )}
    </div>
  );
};

export default KanbanBoard;
