import React from 'react';
import KanbanBoard from '../../components/Kanban/KanbanBoard';

const AllTasks = () => {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-5 rounded-3xl bg-ks-surface border border-ks-border shadow-ks-sm texture-parchment texture-arch p-5 md:p-6">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-ks-heading">
          Task Management &amp; Kanban Board
        </h1>
        <p className="text-sm text-ks-body mt-1">
          Interactive Kanban workflow: drag and drop cards across columns to synchronize team progress in real time.
        </p>
      </div>
      <KanbanBoard />
    </div>
  );
};

export default AllTasks;
