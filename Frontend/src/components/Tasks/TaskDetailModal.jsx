import React, { useState, useEffect, useRef } from 'react';
import {
  IoClose,
  IoChatbubbleOutline,
  IoAttachOutline,
  IoTimeOutline,
  IoCalendarOutline,
  IoTrashOutline,
  IoPencilOutline,
  IoDownloadOutline,
  IoCloudUploadOutline,
} from 'react-icons/io5';
import { taskApi } from '../../services/api';
import { useAuth } from '../../Context/AuthContext';
import { useSocket } from '../../Context/SocketContext';
import ProfilePic from '../ProfilePic';
import { format, formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const getPriorityStyle = (priority) => {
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

const getStatusStyle = (status) => {
  switch (status) {
    case 'Completed':
      return { backgroundColor: 'var(--ks-success-soft)', color: 'var(--ks-success)', borderColor: 'var(--ks-ai-border)' };
    case 'In Progress':
      return { backgroundColor: 'var(--ks-ai-soft)', color: 'var(--ks-ai-accent)', borderColor: 'var(--ks-ai-border)' };
    case 'In Review':
      return { backgroundColor: 'var(--ks-warning-soft)', color: 'var(--ks-warning)', borderColor: 'var(--ks-border)' };
    default:
      return { backgroundColor: 'var(--ks-bg-secondary)', color: 'var(--ks-text-heading)', borderColor: 'var(--ks-border)' };
  }
};

const TaskDetailModal = ({ taskId, isOpen, onClose, onTaskUpdated, onEditTask, onDeleteTask }) => {
  const { user, isAdmin, canCreateEditTask, canDeleteTask } = useAuth();
  const { socket, joinTask, leaveTask } = useSocket();

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [activeTab, setActiveTab] = useState('comments');
  const [loading, setLoading] = useState(true);

  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  const fileInputRef = useRef(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  const fetchTaskDetails = async () => {
    if (!taskId) return;
    try {
      setLoading(true);
      const res = await taskApi.getById(taskId);
      if (res.data.success) {
        setTask(res.data.task);
        setComments(res.data.comments || []);
        setAttachments(res.data.attachments || []);
        setActivities(res.data.activities || []);
      }
    } catch {
      toast.error('Failed to load task details');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && taskId) {
      fetchTaskDetails();
      joinTask(taskId);
    }
    return () => {
      if (taskId) leaveTask(taskId);
    };
  }, [isOpen, taskId]);

  useEffect(() => {
    if (!socket || !taskId) return;

    const handleTaskUpdated = (updatedTask) => {
      if (String(updatedTask._id) === String(taskId)) {
        setTask((prev) => ({ ...prev, ...updatedTask }));
        if (onTaskUpdated) onTaskUpdated(updatedTask);
      }
    };

    const handleCommentCreated = ({ taskId: tid, comment }) => {
      if (String(tid) === String(taskId)) {
        setComments((prev) => {
          if (prev.some((c) => String(c._id) === String(comment._id))) return prev;
          return [...prev, comment];
        });
      }
    };

    const handleCommentUpdated = ({ taskId: tid, comment }) => {
      if (String(tid) === String(taskId)) {
        setComments((prev) => prev.map((c) => (String(c._id) === String(comment._id) ? comment : c)));
      }
    };

    const handleCommentDeleted = ({ taskId: tid, commentId }) => {
      if (String(tid) === String(taskId)) {
        setComments((prev) => prev.filter((c) => String(c._id) !== String(commentId)));
      }
    };

    const handleAttachmentCreated = ({ taskId: tid, attachment }) => {
      if (String(tid) === String(taskId)) {
        setAttachments((prev) => [attachment, ...prev]);
      }
    };

    const handleAttachmentDeleted = ({ taskId: tid, attachmentId }) => {
      if (String(tid) === String(taskId)) {
        setAttachments((prev) => prev.filter((a) => String(a._id) !== String(attachmentId)));
      }
    };

    socket.on('task:updated', handleTaskUpdated);
    socket.on('comment:created', handleCommentCreated);
    socket.on('comment:updated', handleCommentUpdated);
    socket.on('comment:deleted', handleCommentDeleted);
    socket.on('attachment:created', handleAttachmentCreated);
    socket.on('attachment:deleted', handleAttachmentDeleted);

    return () => {
      socket.off('task:updated', handleTaskUpdated);
      socket.off('comment:created', handleCommentCreated);
      socket.off('comment:updated', handleCommentUpdated);
      socket.off('comment:deleted', handleCommentDeleted);
      socket.off('attachment:created', handleAttachmentCreated);
      socket.off('attachment:deleted', handleAttachmentDeleted);
    };
  }, [socket, taskId]);

  if (!isOpen) return null;

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await taskApi.updateStatus(taskId, newStatus);
      setTask(res.data.task);
      toast.success(`Status updated to ${newStatus}`);
      if (onTaskUpdated) onTaskUpdated(res.data.task);
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setPostingComment(true);
    try {
      const res = await taskApi.addComment(taskId, newComment.trim());
      setComments((prev) => [...prev, res.data.comment]);
      setNewComment('');
      toast.success('Comment added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add comment');
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveEditComment = async (commentId) => {
    if (!editingCommentText.trim()) return;
    try {
      const res = await taskApi.updateComment(taskId, commentId, editingCommentText.trim());
      setComments((prev) => prev.map((c) => (c._id === commentId ? res.data.comment : c)));
      setEditingCommentId(null);
      setEditingCommentText('');
      toast.success('Comment updated');
    } catch {
      toast.error('Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    try {
      await taskApi.deleteComment(taskId, commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      toast.success('Comment deleted');
    } catch {
      toast.error('Failed to delete comment');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File exceeds the 10 MB limit');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingFile(true);
    try {
      const res = await taskApi.uploadAttachment(taskId, formData);
      setAttachments((prev) => [res.data.attachment, ...prev]);
      toast.success('File uploaded successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload file');
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    if (!window.confirm('Delete this attachment?')) return;
    try {
      await taskApi.deleteAttachment(taskId, attachmentId);
      setAttachments((prev) => prev.filter((a) => a._id !== attachmentId));
      toast.success('Attachment deleted');
    } catch {
      toast.error('Failed to delete attachment');
    }
  };

  const isOverdue = task?.status !== 'Completed' && task?.dueDate && new Date(task.dueDate) < new Date();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto"
      style={{ backgroundColor: 'var(--ks-bg-overlay)' }}
    >
      <div className="bg-ks-surface border border-ks-border rounded-3xl shadow-ks-lg w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-ks-border flex flex-wrap justify-between items-center gap-3 bg-ks-secondary/50 texture-parchment">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className="px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider"
              style={getStatusStyle(task?.status)}
            >
              {task?.status || 'Task'}
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-semibold border"
              style={getPriorityStyle(task?.priority)}
            >
              {task?.priority} Priority
            </span>
            {isOverdue && (
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-bold border animate-pulse"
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

          <div className="flex items-center gap-2">
            {canCreateEditTask && (
              <button
                onClick={() => {
                  onClose();
                  if (onEditTask) onEditTask(task);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-ks-heading bg-ks-surface border border-ks-border rounded-lg hover:bg-ks-secondary transition flex items-center gap-1.5 shadow-ks-xs"
              >
                <IoPencilOutline /> Edit
              </button>
            )}

            {canDeleteTask && (
              <button
                onClick={() => {
                  if (window.confirm(`Are you sure you want to delete task "${task.title}"?`)) {
                    if (onDeleteTask) onDeleteTask(task._id);
                    onClose();
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-ks-surface border border-ks-border rounded-lg hover:bg-ks-secondary transition flex items-center gap-1.5 shadow-ks-xs"
                style={{ color: 'var(--ks-danger)' }}
              >
                <IoTrashOutline /> Delete
              </button>
            )}

            <button
              onClick={onClose}
              aria-label="Close detail view"
              className="text-ks-subtle hover:text-ks-heading p-2 rounded-full hover:bg-ks-secondary transition"
            >
              <IoClose className="text-2xl" />
            </button>
          </div>
        </div>

        {/* Body */}
        {loading ? (
          <div className="p-12 text-center text-ks-subtle font-medium">Loading task details...</div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col gap-6">
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading leading-tight">
                {task?.title}
              </h1>
              <p className="mt-3 text-ks-body text-sm md:text-base whitespace-pre-wrap leading-relaxed bg-ks-bg p-4 rounded-2xl border border-ks-border">
                {task?.description}
              </p>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-2xl bg-ks-secondary/45 border border-ks-border text-xs">
              <div>
                <span className="text-ks-subtle font-medium block">Start Date</span>
                <span className="font-semibold text-ks-heading flex items-center gap-1 mt-0.5">
                  <IoCalendarOutline />{' '}
                  {task?.startDate ? format(new Date(task.startDate), 'dd MMM yyyy') : 'Not set'}
                </span>
              </div>
              <div>
                <span className="text-ks-subtle font-medium block">Due Date</span>
                <span
                  className="font-semibold flex items-center gap-1 mt-0.5"
                  style={{ color: isOverdue ? 'var(--ks-danger)' : 'var(--ks-text-heading)' }}
                >
                  <IoTimeOutline />{' '}
                  {task?.dueDate ? format(new Date(task.dueDate), 'dd MMM yyyy') : 'No due date'}
                </span>
              </div>
              <div>
                <span className="text-ks-subtle font-medium block">Team / Project</span>
                <span className="font-semibold text-ks-heading block truncate mt-0.5">
                  {task?.team?.name || task?.project?.title || 'None assigned'}
                </span>
              </div>
              <div>
                <span className="text-ks-subtle font-medium block">Created By</span>
                <span className="font-semibold text-ks-heading block truncate mt-0.5">
                  {task?.createdByName || 'System'}
                </span>
              </div>
            </div>

            {/* Quick Status Transitions */}
            {canCreateEditTask && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-ks-subtle uppercase tracking-wide">
                  Change Status:
                </span>
                <div className="flex flex-wrap gap-2">
                  {['To Do', 'In Progress', 'In Review', 'Completed'].map((s) => {
                    const active = task?.status === s;
                    return (
                      <button
                        key={s}
                        onClick={() => handleStatusChange(s)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition border ${
                          active
                            ? 'shadow-ks-xs'
                            : 'bg-ks-surface text-ks-body border-ks-border hover:bg-ks-secondary'
                        }`}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--ks-brand-primary)',
                                color: 'var(--ks-text-on-brand)',
                                borderColor: 'var(--ks-brand-primary)',
                              }
                            : undefined
                        }
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Assignees & Tags */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-ks-border">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ks-subtle uppercase tracking-wide">Assignees:</span>
                <div className="flex items-center -space-x-2">
                  {task?.assignees?.length > 0 ? (
                    task.assignees.map((assignee) => (
                      <div key={assignee._id} title={`${assignee.name} (${assignee.role || 'Member'})`}>
                        <ProfilePic name={assignee.name} size="w-8 h-8" textSize="text-xs" />
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-ks-subtle">Unassigned</span>
                  )}
                </div>
              </div>

              {task?.tags?.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {task.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 bg-ks-secondary border border-ks-border text-ks-body rounded-md text-xs font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Collaboration Tabs */}
            <div>
              <div className="flex border-b border-ks-border">
                <button
                  onClick={() => setActiveTab('comments')}
                  className={`py-2 px-4 font-semibold text-sm flex items-center gap-2 border-b-2 transition ${
                    activeTab === 'comments'
                      ? 'border-ks-primary text-ks-primary'
                      : 'border-transparent text-ks-body hover:text-ks-heading'
                  }`}
                >
                  <IoChatbubbleOutline /> Comments ({comments.length})
                </button>
                <button
                  onClick={() => setActiveTab('attachments')}
                  className={`py-2 px-4 font-semibold text-sm flex items-center gap-2 border-b-2 transition ${
                    activeTab === 'attachments'
                      ? 'border-ks-primary text-ks-primary'
                      : 'border-transparent text-ks-body hover:text-ks-heading'
                  }`}
                >
                  <IoAttachOutline /> Attachments ({attachments.length})
                </button>
                <button
                  onClick={() => setActiveTab('activity')}
                  className={`py-2 px-4 font-semibold text-sm flex items-center gap-2 border-b-2 transition ${
                    activeTab === 'activity'
                      ? 'border-ks-primary text-ks-primary'
                      : 'border-transparent text-ks-body hover:text-ks-heading'
                  }`}
                >
                  <IoTimeOutline /> Activity History
                </button>
              </div>

              {/* TAB 1: COMMENTS */}
              {activeTab === 'comments' && (
                <div className="mt-4 flex flex-col gap-4">
                  <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-2">
                    {comments.length === 0 ? (
                      <p className="text-xs text-ks-subtle py-8 text-center texture-floral">
                        No comments yet. Start the conversation below.
                      </p>
                    ) : (
                      comments.map((comment) => {
                        const isAuthor = String(comment.author) === String(user?.id);
                        const canManage = isAuthor || isAdmin;

                        return (
                          <div key={comment._id} className="flex gap-3 items-start">
                            <ProfilePic name={comment.authorName} size="w-8 h-8" textSize="text-xs" />
                            <div className="flex-1 min-w-0 bg-ks-bg p-3.5 rounded-2xl border border-ks-border">
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold text-xs text-ks-heading">
                                  {comment.authorName}
                                  {comment.isEdited && (
                                    <span className="text-[10px] text-ks-subtle font-normal ml-1">
                                      (edited)
                                    </span>
                                  )}
                                </span>
                                <span className="text-[10px] text-ks-subtle">
                                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                                </span>
                              </div>

                              {editingCommentId === comment._id ? (
                                <div className="mt-2 flex flex-col gap-2">
                                  <textarea
                                    value={editingCommentText}
                                    onChange={(e) => setEditingCommentText(e.target.value)}
                                    rows={2}
                                    className="w-full text-xs p-2 border border-ks-border bg-ks-surface text-ks-heading rounded-lg outline-none focus:ring-1 focus:ring-ks-copper"
                                  />
                                  <div className="flex gap-2 justify-end">
                                    <button
                                      onClick={() => setEditingCommentId(null)}
                                      className="text-xs px-2.5 py-1 rounded bg-ks-secondary text-ks-heading"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      onClick={() => handleSaveEditComment(comment._id)}
                                      className="text-xs px-2.5 py-1 rounded font-medium"
                                      style={{
                                        backgroundColor: 'var(--ks-brand-primary)',
                                        color: 'var(--ks-text-on-brand)',
                                      }}
                                    >
                                      Save
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-ks-body whitespace-pre-wrap leading-relaxed">
                                  {comment.content}
                                </p>
                              )}

                              {canManage && editingCommentId !== comment._id && (
                                <div className="mt-2 flex gap-3 text-[11px] text-ks-subtle justify-end">
                                  {isAuthor && (
                                    <button
                                      onClick={() => {
                                        setEditingCommentId(comment._id);
                                        setEditingCommentText(comment.content);
                                      }}
                                      className="hover:text-ks-primary transition"
                                    >
                                      Edit
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteComment(comment._id)}
                                    className="hover:underline transition"
                                    style={{ color: 'var(--ks-danger)' }}
                                  >
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {canCreateEditTask && (
                    <form onSubmit={handleAddComment} className="flex gap-2 items-start mt-2">
                      <ProfilePic name={user?.name} size="w-8 h-8" textSize="text-xs" />
                      <div className="flex-1 flex gap-2">
                        <textarea
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Write a comment or mention @username..."
                          rows={2}
                          className="flex-1 px-3 py-2 text-xs rounded-xl border border-ks-border bg-ks-bg text-ks-heading focus:ring-2 focus:ring-ks-copper outline-none transition"
                        />
                        <button
                          type="submit"
                          disabled={postingComment || !newComment.trim()}
                          className="px-4 py-2 font-semibold rounded-xl text-xs shadow-ks-xs transition disabled:opacity-50 self-end"
                          style={{
                            backgroundColor: 'var(--ks-brand-primary)',
                            color: 'var(--ks-text-on-brand)',
                          }}
                        >
                          {postingComment ? 'Sending...' : 'Post'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* TAB 2: ATTACHMENTS */}
              {activeTab === 'attachments' && (
                <div className="mt-4 flex flex-col gap-4">
                  {canCreateEditTask && (
                    <div className="flex justify-between items-center p-3.5 bg-ks-secondary/50 rounded-2xl border border-dashed border-ks-border-strong">
                      <div>
                        <p className="text-xs font-semibold text-ks-heading">Upload Task File</p>
                        <p className="text-[11px] text-ks-body">Max size: 10 MB (PDF, Images, Docs, Zip)</p>
                      </div>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingFile}
                        className="px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-ks-xs transition disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--ks-brand-primary)',
                          color: 'var(--ks-text-on-brand)',
                        }}
                      >
                        <IoCloudUploadOutline /> {uploadingFile ? 'Uploading...' : 'Choose File'}
                      </button>
                    </div>
                  )}

                  <div className="divide-y divide-ks-border max-h-64 overflow-y-auto">
                    {attachments.length === 0 ? (
                      <p className="text-xs text-ks-subtle py-8 text-center texture-floral">
                        No attachments uploaded for this task.
                      </p>
                    ) : (
                      attachments.map((att) => {
                        const isOwner = String(att.uploadedBy) === String(user?.id);
                        const canDelete = isOwner || isAdmin;
                        const downloadUrl = taskApi.getDownloadUrl(taskId, att._id);

                        return (
                          <div
                            key={att._id}
                            className="py-3 flex items-center justify-between hover:bg-ks-secondary/35 px-2 rounded-lg transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <IoAttachOutline className="text-ks-subtle text-lg flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-ks-heading truncate">
                                  {att.originalName}
                                </p>
                                <p className="text-[10px] text-ks-subtle">
                                  {Math.ceil(att.size / 1024)} KB • Uploaded by {att.uploadedByName} on{' '}
                                  {format(new Date(att.createdAt), 'dd MMM yyyy')}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <a
                                href={downloadUrl}
                                target="_blank"
                                rel="noreferrer"
                                download={att.originalName}
                                className="px-3 py-1.5 bg-ks-secondary hover:bg-ks-muted border border-ks-border text-ks-heading text-xs font-semibold rounded-lg flex items-center gap-1 transition"
                              >
                                <IoDownloadOutline /> Download
                              </a>
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteAttachment(att._id)}
                                  className="p-1.5 text-ks-subtle hover:text-ks-primary rounded transition"
                                  title="Delete attachment"
                                >
                                  <IoTrashOutline className="text-base" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: ACTIVITY HISTORY */}
              {activeTab === 'activity' && (
                <div className="mt-4 max-h-72 overflow-y-auto divide-y divide-ks-border">
                  {activities.length === 0 ? (
                    <p className="text-xs text-ks-subtle py-8 text-center texture-floral">
                      No activity logged yet.
                    </p>
                  ) : (
                    activities.map((act) => (
                      <div key={act._id} className="py-2.5 flex items-start gap-2.5 text-xs text-ks-body">
                        <IoTimeOutline className="text-ks-subtle text-sm mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <span className="font-semibold text-ks-heading">{act.actorName}</span>{' '}
                          <span>{act.details || act.action}</span>
                          <span className="text-[10px] text-ks-subtle block mt-0.5">
                            {formatDistanceToNow(new Date(act.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskDetailModal;
