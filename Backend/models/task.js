const mongoose = require('mongoose');

const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Completed'];
const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxLength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxLength: 5000,
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'To Do',
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'Medium',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    assignees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
      },
    ],
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'createdByModel',
      required: true,
    },
    createdByModel: {
      type: String,
      enum: ['Employee', 'Admin'],
      default: 'Employee',
    },
    createdByName: {
      type: String,
      default: '',
    },
    tags: [
      {
        type: String,
        trim: true,
        maxLength: 40,
      },
    ],
    position: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

taskSchema.index({ status: 1, dueDate: 1 });
taskSchema.index({ priority: 1 });
taskSchema.index({ assignees: 1 });
taskSchema.index({ team: 1 });
taskSchema.index({ createdBy: 1 });
taskSchema.index({ createdAt: -1 });

taskSchema.statics.STATUSES = TASK_STATUSES;
taskSchema.statics.PRIORITIES = TASK_PRIORITIES;

module.exports = mongoose.model('Task', taskSchema);
