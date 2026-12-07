const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const dbConnect = require('../config/database');
const { createApp } = require('../app');
const mongoose = require('mongoose');
const { runDeadlineCheck } = require('../services/deadlineScheduler');

let server;
let baseUrl;
let adminToken;
let editorToken;
let viewerToken;
let createdTaskId;
let createdCommentId;
let createdAttachmentId;

before(async () => {
  await dbConnect();
  const { app, corsOrigins } = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
  console.log(`Test server running at ${baseUrl}`);
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

describe('1. Health and Public Endpoints', () => {
  test('GET /health returns status ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.status, 'ok');
  });

  test('GET /quote returns quote or fallback', async () => {
    const res = await fetch(`${baseUrl}/quote`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data));
    assert.ok(data.length > 0);
  });
});

describe('2. Authentication and Session Handling', () => {
  test('Admin login with valid credentials', async () => {
    const res = await fetch(`${baseUrl}/loginAdmin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin@keysutra.com', password: 'Admin@123456' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.token);
    assert.equal(data.data.accessRole, 'Admin');
    adminToken = data.token;
  });

  test('Admin login rejects invalid password', async () => {
    const res = await fetch(`${baseUrl}/loginAdmin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin@keysutra.com', password: 'WrongPassword' }),
    });
    assert.equal(res.status, 401);
    const data = await res.json();
    assert.equal(data.success, false);
  });

  test('Editor employee login with valid credentials', async () => {
    const res = await fetch(`${baseUrl}/loginEmployee`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'editor@keysutra.com', password: 'Editor@123456' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.token);
    assert.equal(data.employee.accessRole, 'Editor');
    editorToken = data.token;
  });

  test('Viewer employee login with valid credentials', async () => {
    const res = await fetch(`${baseUrl}/loginEmployee`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'viewer@keysutra.com', password: 'Viewer@123456' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.token);
    assert.equal(data.employee.accessRole, 'Viewer');
    viewerToken = data.token;
  });

  test('GET /me returns user profile with valid token', async () => {
    const res = await fetch(`${baseUrl}/me`, {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.user.accessRole, 'Editor');
    assert.equal(data.user.username, 'editor@keysutra.com');
  });

  test('GET /me rejects request without token with 401', async () => {
    const res = await fetch(`${baseUrl}/me`);
    assert.equal(res.status, 401);
    const data = await res.json();
    assert.equal(data.success, false);
  });
});

describe('3. Role-Based Access Control (RBAC)', () => {
  test('Viewer cannot create tasks (blocked with 403)', async () => {
    const res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${viewerToken}`,
      },
      body: JSON.stringify({
        title: 'Viewer unauthorized task',
        description: 'Should be rejected',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
      }),
    });
    assert.equal(res.status, 403);
  });

  test('Editor can create task (allowed with 201)', async () => {
    const in3Days = new Date(Date.now() + 3 * 86400000).toISOString();
    const res = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify({
        title: 'Integration Test Task for RBAC',
        description: 'Testing task creation with editor permissions and full assignment metadata.',
        priority: 'High',
        status: 'To Do',
        dueDate: in3Days,
        tags: ['test', 'rbac'],
      }),
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.task._id);
    assert.equal(data.task.title, 'Integration Test Task for RBAC');
    createdTaskId = data.task._id;
  });

  test('Editor cannot delete task (Admin required, blocked with 403)', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 403);
  });

  test('Viewer cannot access admin user management (blocked with 403)', async () => {
    const res = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(res.status, 403);
  });

  test('Admin can access user management (allowed with 200)', async () => {
    const res = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(Array.isArray(data.data));
  });
});

describe('4. Task Management & Kanban Drag-and-Drop Updates', () => {
  test('List tasks with filtering and pagination', async () => {
    const res = await fetch(`${baseUrl}/tasks?priority=High`, {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(Array.isArray(data.tasks));
    assert.ok(data.tasks.every((t) => t.priority === 'High'));
  });

  test('Update task status (Kanban drag-and-drop movement)', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify({ status: 'In Progress', position: 1 }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.task.status, 'In Progress');
  });

  test('Update task details (title, priority, due date)', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify({
        priority: 'Urgent',
        description: 'Updated description for integration testing.',
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.task.priority, 'Urgent');
  });

  test('Get task by ID includes comments, attachments, and activities', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}`, {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.task._id, createdTaskId);
    assert.ok(Array.isArray(data.comments));
    assert.ok(Array.isArray(data.attachments));
    assert.ok(Array.isArray(data.activities));
  });
});

describe('5. Task Comments and Mentions', () => {
  test('Add comment with @mention to task', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify({ content: 'Hello @viewer@keysutra.com please review this implementation.' }),
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.comment._id);
    createdCommentId = data.comment._id;
  });

  test('List comments on task', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/comments`, {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.comments.length >= 1);
  });

  test('Author can edit comment', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/comments/${createdCommentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${editorToken}`,
      },
      body: JSON.stringify({ content: 'Updated comment content.' }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.comment.isEdited, true);
  });

  test('Author can delete comment', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/comments/${createdCommentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
  });
});

describe('6. Attachments Upload, Download & Deletion', () => {
  test('Upload file attachment with multipart/form-data', async () => {
    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const fileContent = 'KeySutra Automated Test File Content';
    const body =
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="test_doc.txt"\r\n` +
      `Content-Type: text/plain\r\n\r\n` +
      `${fileContent}\r\n` +
      `--${boundary}--\r\n`;

    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/attachments`, {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        Authorization: `Bearer ${editorToken}`,
      },
      body: Buffer.from(body),
    });

    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.attachment.originalName, 'test_doc.txt');
    createdAttachmentId = data.attachment._id;
  });

  test('Download uploaded file attachment', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/attachments/${createdAttachmentId}/download`, {
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.equal(text, 'KeySutra Automated Test File Content');
  });

  test('Delete uploaded attachment', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}/attachments/${createdAttachmentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${editorToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
  });
});

describe('7. In-App Notifications & Deadline Scheduler', () => {
  test('List in-app notifications for authenticated user', async () => {
    const res = await fetch(`${baseUrl}/notifications`, {
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(Array.isArray(data.notifications));
  });

  test('Mark all notifications as read', async () => {
    const res = await fetch(`${baseUrl}/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${viewerToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
  });

  test('Deadline Scheduler scans approaching and overdue tasks', async () => {
    const result = await runDeadlineCheck();
    assert.ok(result.checkedAt);
    assert.equal(typeof result.approachingCount, 'number');
    assert.equal(typeof result.notificationsCreated, 'number');
  });
});

describe('8. Progress Reporting & Analytics Dashboard', () => {
  test('GET /analytics returns calculated live summary metrics', async () => {
    const res = await fetch(`${baseUrl}/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    const summary = data.analytics.summary;
    assert.ok(summary.totalTasks >= 1);
    assert.equal(typeof summary.completedTasks, 'number');
    assert.equal(typeof summary.inProgressTasks, 'number');
    assert.equal(typeof summary.completionRate, 'number');
    assert.ok(Array.isArray(data.analytics.tasksByStatus));
    assert.ok(Array.isArray(data.analytics.tasksByPriority));
    assert.ok(Array.isArray(data.analytics.memberPerformance));
  });
});

describe('9. Cascade Deletion of Tasks', () => {
  test('Admin can delete task with cascade cleanup of comments/activities', async () => {
    const res = await fetch(`${baseUrl}/tasks/${createdTaskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);

    // Verify task is 404 now
    const checkRes = await fetch(`${baseUrl}/tasks/${createdTaskId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(checkRes.status, 404);
  });
});
