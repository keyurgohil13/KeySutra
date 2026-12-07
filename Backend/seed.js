require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Admin = require('./models/admin');
const Employee = require('./models/employee');
const Team = require('./models/team');
const Project = require('./models/project');
const Task = require('./models/task');
const Comment = require('./models/comment');
const ActivityLog = require('./models/activityLog');
const AppSettings = require('./models/appSettings');
const dbConnect = require('./config/database');

const seed = async () => {
  try {
    await dbConnect();
    console.log('Seeding database with default demo accounts and initial tasks...');

    // 1. Global Settings
    let settings = await AppSettings.findOne({ key: 'global' });
    if (!settings) {
      settings = await AppSettings.create({
        key: 'global',
        reminderLeadHours: 24,
        reminderIntervalMinutes: 15,
        overdueRemindersEnabled: true,
      });
      console.log('Created default AppSettings');
    }

    // 2. Admin User
    const adminPasswordHash = await bcrypt.hash('Admin@123456', 10);
    let admin = await Admin.findOne({ username: 'admin@keysutra.com' });
    if (!admin) {
      admin = await Admin.create({
        name: 'KeySutra Administrator',
        username: 'admin@keysutra.com',
        password: adminPasswordHash,
        accessRole: 'Admin',
        isActive: true,
      });
      console.log('Created admin: admin@keysutra.com / Admin@123456');
    }

    // 3. Editor Employee
    const editorPasswordHash = await bcrypt.hash('Editor@123456', 10);
    let editor = await Employee.findOne({ username: 'editor@keysutra.com' });
    if (!editor) {
      editor = await Employee.create({
        name: 'Alex Rivera',
        username: 'editor@keysutra.com',
        role: 'Senior Full-Stack Developer',
        accessRole: 'Editor',
        password: editorPasswordHash,
        isActive: true,
      });
      console.log('Created editor: editor@keysutra.com / Editor@123456');
    }

    // 4. Viewer Employee
    const viewerPasswordHash = await bcrypt.hash('Viewer@123456', 10);
    let viewer = await Employee.findOne({ username: 'viewer@keysutra.com' });
    if (!viewer) {
      viewer = await Employee.create({
        name: 'Sam Chen',
        username: 'viewer@keysutra.com',
        role: 'QA & Compliance Analyst',
        accessRole: 'Viewer',
        password: viewerPasswordHash,
        isActive: true,
      });
      console.log('Created viewer: viewer@keysutra.com / Viewer@123456');
    }

    // 5. Team / Group
    let team = await Team.findOne({ name: 'Core Product Engineering' });
    if (!team) {
      team = await Team.create({
        name: 'Core Product Engineering',
        description: 'Primary engineering team responsible for core features and API infrastructure.',
        lead: editor._id,
        members: [editor._id, viewer._id],
      });
      console.log('Created team: Core Product Engineering');
    }

    // 6. Project
    let project = await Project.findOne({ title: 'Task Management System 2.0' });
    if (!project) {
      const projDeadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      project = await Project.create({
        title: 'Task Management System 2.0',
        description: 'Complete overhaul of the KeySutra Task Management platform with real-time Kanban and role-based controls.',
        deadline: projDeadline,
        status: 'pending',
        createdBy: editor._id,
        createdByModel: 'Employee',
        contributors: [editor._id, viewer._id],
      });
      console.log('Created project: Task Management System 2.0');
    }

    // 7. Initial Tasks
    const existingTasksCount = await Task.countDocuments();
    if (existingTasksCount === 0) {
      const now = new Date();
      const in2Days = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      const in5Days = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
      const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const tasksToCreate = [
        {
          title: 'Implement Interactive Kanban Board',
          description: 'Build drag-and-drop columns for To Do, In Progress, In Review, and Completed with immediate status persistence.',
          status: 'In Progress',
          priority: 'Urgent',
          startDate: now,
          dueDate: in2Days,
          assignees: [editor._id],
          project: project._id,
          team: team._id,
          createdBy: admin._id,
          createdByModel: 'Admin',
          createdByName: admin.name,
          tags: ['frontend', 'kanban', 'core'],
          position: 1,
        },
        {
          title: 'Role-Based Access Control Audit',
          description: 'Verify Admin, Editor, and Viewer permission boundaries across frontend navigation and backend API routes.',
          status: 'In Review',
          priority: 'High',
          startDate: yesterday,
          dueDate: in5Days,
          assignees: [editor._id, viewer._id],
          project: project._id,
          team: team._id,
          createdBy: admin._id,
          createdByModel: 'Admin',
          createdByName: admin.name,
          tags: ['security', 'rbac'],
          position: 2,
        },
        {
          title: 'Real-Time Notification Center',
          description: 'Implement notification center for assignment updates, approaching deadlines, and comment mentions.',
          status: 'To Do',
          priority: 'High',
          startDate: now,
          dueDate: in5Days,
          assignees: [editor._id],
          project: project._id,
          team: team._id,
          createdBy: editor._id,
          createdByModel: 'Employee',
          createdByName: editor.name,
          tags: ['notifications', 'socket'],
          position: 3,
        },
        {
          title: 'Database Indexing & Performance Benchmarking',
          description: 'Verify composite index performance on tasks, notifications, and analytics aggregation queries.',
          status: 'Completed',
          priority: 'Medium',
          startDate: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
          dueDate: yesterday,
          completedAt: yesterday,
          assignees: [editor._id],
          project: project._id,
          team: team._id,
          createdBy: editor._id,
          createdByModel: 'Employee',
          createdByName: editor.name,
          tags: ['database', 'performance'],
          position: 4,
        },
        {
          title: 'API Security Hardening and Input Sanitization',
          description: 'Review Helmet security headers, rate limiting, and parameter validation across all controllers.',
          status: 'To Do',
          priority: 'Medium',
          startDate: now,
          dueDate: in7Days,
          assignees: [viewer._id],
          project: project._id,
          team: team._id,
          createdBy: admin._id,
          createdByModel: 'Admin',
          createdByName: admin.name,
          tags: ['security', 'qa'],
          position: 5,
        },
      ];

      const createdTasks = await Task.insertMany(tasksToCreate);
      console.log(`Created ${createdTasks.length} initial tasks`);

      // Add a sample comment to the first task
      const firstTask = createdTasks[0];
      await Comment.create({
        task: firstTask._id,
        author: editor._id,
        authorModel: 'Employee',
        authorName: editor.name,
        content: 'Kanban columns and drag state handling are ready. Connecting backend sync API now!',
      });

      await ActivityLog.create({
        task: firstTask._id,
        actor: admin._id,
        actorModel: 'Admin',
        actorName: admin.name,
        action: 'task_created',
        details: `Created task "${firstTask.title}" (${firstTask.priority} priority)`,
      });
    }

    console.log('Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seed();
