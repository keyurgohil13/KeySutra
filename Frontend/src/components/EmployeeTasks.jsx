import React from 'react';
import KanbanBoard from './Kanban/KanbanBoard';

const EmployeeTasks = () => {
  return (
    <div className="p-2 md:p-4 max-w-7xl mx-auto flex flex-col h-full">
      <div className="mb-5 rounded-3xl bg-ks-surface border border-ks-border shadow-ks-sm texture-parchment texture-arch p-5 md:p-6">
        <h1 className="font-display text-3xl font-bold text-ks-heading tracking-tight">
          Task Board &amp; Assignments
        </h1>
        <p className="text-sm text-ks-body mt-1">
          Organize, filter, and drag-and-drop tasks across workflow stages with real-time updates.
        </p>
      </div>
      <KanbanBoard />
    </div>
  );
};

export default EmployeeTasks;
