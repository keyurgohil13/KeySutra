import React, { useState, useEffect } from 'react';
import { taskApi } from '../../services/api';
import { IoCheckmarkDoneCircleOutline, IoCalendarOutline } from 'react-icons/io5';
import ProfilePic from '../../components/ProfilePic';
import TaskDetailModal from '../../components/Tasks/TaskDetailModal';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const CompletedTasks = () => {
  const [completedTasks, setCompletedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const fetchCompleted = async () => {
    try {
      setLoading(true);
      const res = await taskApi.list({ status: 'Completed', sortBy: 'createdAt', sortOrder: 'desc' });
      if (res.data.success) {
        setCompletedTasks(res.data.tasks || []);
      }
    } catch {
      toast.error('Failed to load completed tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompleted();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-ks-surface p-5 md:p-6 rounded-3xl shadow-ks-sm border border-ks-border texture-parchment texture-arch flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading">
            Completed Tasks Archive
          </h1>
          <p className="text-sm text-ks-body mt-0.5">
            Historical record of deliverables completed across teams and initiatives.
          </p>
        </div>
        <span
          className="px-3 py-1 font-bold text-xs rounded-full border z-10"
          style={{
            backgroundColor: 'var(--ks-success-soft)',
            color: 'var(--ks-success)',
            borderColor: 'var(--ks-ai-border)',
          }}
        >
          {completedTasks.length} Completed
        </span>
      </div>

      <div className="bg-ks-surface rounded-2xl shadow-ks-sm border border-ks-border overflow-hidden">
        {loading && completedTasks.length === 0 ? (
          <div className="p-16 text-center text-sm text-ks-subtle">Loading completed tasks...</div>
        ) : completedTasks.length === 0 ? (
          <div className="p-16 text-center text-sm text-ks-subtle texture-floral">
            No completed tasks on record yet.
          </div>
        ) : (
          <div className="divide-y divide-ks-border">
            {completedTasks.map((task) => (
              <div
                key={task._id}
                onClick={() => setSelectedTaskId(task._id)}
                className="p-4 hover:bg-ks-secondary/35 transition flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1 pr-4">
                  <IoCheckmarkDoneCircleOutline
                    className="text-2xl flex-shrink-0 mt-0.5"
                    style={{ color: 'var(--ks-success)' }}
                  />
                  <div className="min-w-0">
                    <h4 className="font-semibold text-ks-heading text-sm truncate">{task.title}</h4>
                    <p className="text-xs text-ks-body line-clamp-1 mt-0.5">{task.description}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-ks-subtle">
                      <span className="flex items-center gap-1">
                        <IoCalendarOutline />
                        Completed:{' '}
                        {task.completedAt
                          ? format(new Date(task.completedAt), 'dd MMM yyyy')
                          : format(new Date(task.updatedAt), 'dd MMM yyyy')}
                      </span>
                      <span>•</span>
                      <span>Priority: {task.priority}</span>
                      {task.team && (
                        <>
                          <span>•</span>
                          <span>Team: {task.team.name}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center -space-x-1.5 flex-shrink-0">
                  {(task.assignees || []).map((a) => (
                    <div key={a._id || a} title={a.name}>
                      <ProfilePic name={a.name} size="w-7 h-7" textSize="text-xs" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          isOpen={Boolean(selectedTaskId)}
          onClose={() => setSelectedTaskId(null)}
          onTaskUpdated={() => fetchCompleted()}
        />
      )}
    </div>
  );
};

export default CompletedTasks;
