# KeySutra Task Management System

A production-ready, full-stack enterprise Task Management System featuring real-time WebSocket synchronization, an interactive drag-and-drop Kanban board, automated deadline tracking and reminders, role-based access control (RBAC), team collaboration (comments, @mentions, and file attachments), and dynamic analytics reporting.

---

## 1. System Architecture & Tech Stack

```
+-----------------------------------------------------------------------------------+
|                                  REACT 19 FRONTEND                                |
|  - Tailwind CSS       - Headless UI           - Recharts Analytics Dashboard     |
|  - Socket.IO Client   - React Hot Toast       - Drag-and-Drop Kanban Board       |
|  - AuthProvider       - SocketProvider        - Notification Center              |
+-----------------------------------------------------------------------------------+
                                        |  REST API & WebSockets (Port 4000)
                                        v
+-----------------------------------------------------------------------------------+
|                                 EXPRESS 4 BACKEND                                 |
|  - Node.js / HTTP Server                      - Socket.IO WebSocket Server        |
|  - JWT Authentication                         - Bcrypt Password Hashing           |
|  - Helmet / Rate-Limiting / CORS              - Multer File Upload Handling       |
|  - Deadline Monitoring Scheduler              - In-App & Email Notification Hook  |
+-----------------------------------------------------------------------------------+
                                        |  Mongoose 8 ODM
                                        v
+-----------------------------------------------------------------------------------+
|                                 MONGODB DATABASE                                  |
|  - tasks         - employees       - admins         - teams                       |
|  - comments      - attachments     - notifications  - activitylogs  - appsettings |
+-----------------------------------------------------------------------------------+
```

### Technology Stack
- **Frontend:** React 19, Vite 6, Tailwind CSS 3, React Router 7, Recharts 2, Socket.IO Client 4, Date-fns, React Hot Toast, React Icons.
- **Backend:** Node.js (v18+), Express 4, MongoDB / Mongoose 8, Socket.IO 4, JSON Web Tokens (JWT), Bcrypt, Multer, Helmet, Express-Rate-Limit, Express-Validator.
- **Testing:** Node.js native test runner (`node:test`, `node:assert`).

---

## 2. Role-Based Access Control (RBAC) Matrix

The system implements three primary roles across both frontend views and backend route enforcement:

| Capability / Permission | Admin | Editor | Viewer |
| :--- | :---: | :---: | :---: |
| View accessible tasks and projects | Yes | Yes | Yes |
| View task details, comments, and attachments | Yes | Yes | Yes |
| View personal / assigned analytics | Yes | Yes | Yes |
| View team-wide / organization analytics | Yes | Team only | Scoped |
| Create, edit, and assign tasks | Yes | Yes | No |
| Change task statuses (Kanban drag-and-drop) | Yes | Yes | No |
| Add comments and upload file attachments | Yes | Yes | No |
| Delete own comments and uploaded attachments | Yes | Yes | No |
| Moderate / delete any comment or attachment | Yes | No | No |
| Delete tasks (with cascade cleanup) | Yes | No | No |
| Manage users, edit roles, and assign permissions | Yes | No | No |
| Create, edit, and delete teams/groups | Yes | No | No |
| Configure reminder intervals and scheduler lead time | Yes | No | No |

---

## 3. Core Features Guide

### 1. Interactive Kanban Board & Task Management
- **Workflow Columns:** `To Do`, `In Progress`, `In Review`, and `Completed`.
- **Drag-and-Drop:** Native HTML5 drag-and-drop with instantaneous optimistic UI updates and server rollback on network failure.
- **Rich Task Metadata:** Priority levels (`Low`, `Medium`, `High`, `Urgent`), start date, due date, assignees, project, team, and tags.
- **Search & Filters:** Real-time search across titles, descriptions, and tags; filtering by priority, assignee, overdue, and upcoming (next 48 hours).

### 2. Deadline Tracking & Notifications
- **Automated Deadline Scheduler:** Recurring background scanner checks tasks approaching due dates or overdue tasks and issues alerts.
- **Configurable Settings:** Admins can adjust reminder lead hours (1 to 168 hours) and scheduler frequency (1 to 1440 minutes).
- **In-App Notification Center:** Unread count badge, real-time push via Socket.IO, dropdown with read/unread status, and "Mark all read" action.
- **Extensible Notification Service:** Supports in-app delivery and clean SMTP email hook when configured.

### 3. Task Collaboration Hub
- **Comments & Mentions:** Threaded comment feed with timestamps, edit/delete permissions, and automatic `@username` mention detection.
- **File Attachments:** Upload files up to 10 MB with secure server-side storage, filename validation, and authorized download routes.
- **Activity Log Audit Trail:** Real-time chronological audit trail of all task modifications (creation, status transitions, assignee updates, attachments).

### 4. Analytics & Reporting Dashboard
- Calculated dynamically from live database records (no hardcoded demonstration data).
- KPI summaries: Total Tasks, Completed Tasks, Completion Rate %, In-Progress Tasks, Pending Tasks, Overdue Tasks.
- Visual charts: Status Breakdown, Priority Breakdown.
- Individual member performance metrics and 7-day upcoming deadline forecast.
- Date range filtering and team filtering.

---

## 4. Environment Variables

### Backend Configuration (`Backend/.env`)
Create or verify `Backend/.env`:
```env
PORT=4000
DATABASE_URL=mongodb://127.0.0.1:27017/task-manager
JWT_SECRET=your-secure-random-jwt-secret-key-min-32-chars
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Optional SMTP Settings for Email Notifications
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

### Frontend Configuration (`Frontend/.env`)
Create or verify `Frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:4000/api/v1
```

---

## 5. Local Setup & Execution Instructions

### Prerequisites
- Node.js (v18.0.0 or higher, tested on v25.1.0)
- MongoDB instance (local or MongoDB Atlas connection string)
- npm (v9+)

### Step 1: Install Dependencies
```bash
# Install backend dependencies
cd Backend
npm install

# Install frontend dependencies
cd ../Frontend
npm install
```

### Step 2: Seed the Database with Initial Data
Run the database seed script to initialize default roles, teams, projects, settings, and sample tasks:
```bash
cd Backend
npm run seed
```

This creates the following verified demo accounts:
- **Admin Account:** `admin@keysutra.com` / `Admin@123456` (Full Administrative Access)
- **Editor Account:** `editor@keysutra.com` / `Editor@123456` (Task Creator & Editor Access)
- **Viewer Account:** `viewer@keysutra.com` / `Viewer@123456` (Read-only Team Member Access)

### Step 3: Run the Backend Server
```bash
cd Backend
npm start
# Server starts on http://localhost:4000
```

### Step 4: Run the Frontend Application
```bash
cd Frontend
npm run dev
# Frontend runs on http://localhost:5173
```

---

## 6. Running the Automated Test Suite

The project includes an end-to-end integration test suite verifying health endpoints, authentication, RBAC boundaries, task CRUD, Kanban status transitions, comments, attachments, notifications, and analytics calculations:

```bash
cd Backend
npm test
```

### Build & Lint Verification
```bash
cd Frontend
npm run build   # Verifies production Vite bundle compilation
npm run lint    # Runs ESLint analysis across all frontend source files
```

---

## 7. Key REST API Endpoints

### Authentication & Profile
- `POST /api/v1/loginEmployee` — Authenticate employee account
- `POST /api/v1/loginAdmin` — Authenticate admin account
- `POST /api/v1/createEmployee` — Register new employee (defaults to Viewer)
- `POST /api/v1/createAdmin` — Create admin (requires admin token if admins exist)
- `GET /api/v1/me` — Retrieve current user profile and RBAC role
- `POST /api/v1/verify-token` — Verify active token validity

### Tasks & Kanban
- `GET /api/v1/tasks` — List tasks with filters (search, priority, status, assignee, team, date range, overdue, upcoming)
- `POST /api/v1/tasks` — Create new task (Admin, Editor)
- `GET /api/v1/tasks/:id` — Get task detail with comments, attachments, and activity history
- `PATCH /api/v1/tasks/:id` — Update task details (Admin, Editor)
- `PATCH /api/v1/tasks/:id/status` — Update status and Kanban position (Admin, Editor)
- `DELETE /api/v1/tasks/:id` — Delete task with cascade cleanup (Admin only)

### Collaboration (Comments & Attachments)
- `GET /api/v1/tasks/:taskId/comments` — List comments
- `POST /api/v1/tasks/:taskId/comments` — Add comment with @mention detection
- `PATCH /api/v1/tasks/:taskId/comments/:commentId` — Edit comment (author or Admin)
- `DELETE /api/v1/tasks/:taskId/comments/:commentId` — Delete comment (author or Admin)
- `POST /api/v1/tasks/:taskId/attachments` — Upload file attachment (max 10 MB)
- `GET /api/v1/tasks/:taskId/attachments/:attachmentId/download` — Download file attachment
- `DELETE /api/v1/tasks/:taskId/attachments/:attachmentId` — Remove file attachment

### Notifications & Reminders
- `GET /api/v1/notifications` — Fetch user notifications
- `PATCH /api/v1/notifications/:id/read` — Mark single notification as read
- `PATCH /api/v1/notifications/read-all` — Mark all user notifications as read
- `POST /api/v1/notifications/run-reminders` — Trigger manual deadline check (Admin)

### Analytics
- `GET /api/v1/analytics` — Dynamic KPI metrics, priority/status breakdown, member performance, and upcoming deadlines

### Administration (Users, Teams, Settings)
- `GET /api/v1/users` — List directory of users (Admin)
- `POST /api/v1/users` — Create user with designated RBAC role (Admin)
- `PATCH /api/v1/users/:id` — Update user details or RBAC role (Admin)
- `DELETE /api/v1/users/:id` — Deactivate / remove user (Admin)
- `GET /api/v1/teams` — List teams and member counts
- `POST /api/v1/teams` — Create team (Admin)
- `PATCH /api/v1/teams/:id` — Update team (Admin)
- `DELETE /api/v1/teams/:id` — Delete team (Admin)
- `GET /api/v1/settings` — Get reminder and scheduler configuration (Admin)
- `PATCH /api/v1/settings` — Update reminder lead hours and frequency (Admin)
