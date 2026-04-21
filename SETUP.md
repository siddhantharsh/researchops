# ResearchOps Hub — Local Setup Guide

Complete, copy-paste setup instructions for getting ResearchOps Hub running on a fresh machine.

---

## Prerequisites

Before anything else, make sure you have the following installed:

| Tool | Min Version | Check Command |
|------|-------------|---------------|
| Node.js | v18+ (v20+ recommended) | `node --version` |
| npm | v9+ | `npm --version` |
| Git | any | `git --version` |

> **Install Node.js**: Go to https://nodejs.org and download the LTS version. This also installs npm automatically.

---

## Step 1 — Clone the Repository

```bash
git clone https://github.com/siddhantharsh/researchops.git
cd researchops
```

> Replace the URL above with the actual GitHub repo URL if it differs.

---

## Step 2 — Install Frontend Dependencies

Run this from the **root** of the project (the `researchops/` folder):

```bash
npm install --legacy-peer-deps
```

> The `--legacy-peer-deps` flag is required because one dependency (`react-quill`) has a peer dependency conflict with React 19. This flag safely bypasses it.

---

## Step 3 — Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

---

## Step 4 — Create the Backend Environment File

The `.env` file is **not** included in the repo (it's gitignored). You must create it manually.

**Linux / macOS** — run this one command:

```bash
cat > backend/.env << 'EOF'
PORT=3001
JWT_SECRET=researchops_local_secret_key_change_in_prod
JWT_EXPIRES_IN=7d
UPLOAD_DIR=./uploads
EOF
```

**Windows** — create `backend/.env` manually in Notepad with this content:

```
PORT=3001
JWT_SECRET=researchops_local_secret_key_change_in_prod
JWT_EXPIRES_IN=7d
UPLOAD_DIR=./uploads
```

---

## Step 5 — Create Required Directories

These folders are gitignored but needed at runtime:

```bash
mkdir -p backend/uploads
mkdir -p backend/exports
```

**Windows (PowerShell):**
```powershell
New-Item -ItemType Directory -Force backend\uploads
New-Item -ItemType Directory -Force backend\exports
```

---

## Step 6 — Run the Project

From the **root** of the project, run:

```bash
npm run dev
```

This starts **both** servers simultaneously using `concurrently`. You should see:

```
[0]   VITE v7.x.x  ready in ~200ms
[0]   ➜  Local:   http://localhost:5173/
[1]   ResearchOps API running on http://localhost:3001
[1]   Seeding initial database...
```

> **The SQLite database is created and seeded automatically** on first run. No manual SQL needed.

---

## Step 7 — Open the App

```
http://localhost:5173
```

---

## Demo Accounts (Auto-Seeded)

All accounts use the password `demo1234`.

| Role | Email | What they can do |
|------|-------|-----------------|
| **Researcher** | `researcher@demo.com` | Create projects, upload artifacts, request stage transitions, edit workspace |
| **Supervisor** | `supervisor@demo.com` | Approve/reject transitions, review artifacts, comment on workspace (read-only) |
| **Collaborator** | `collaborator@demo.com` | Upload artifacts, participate in projects |

> You can also register a brand-new account via the Sign Up page.

---

## Ports Used

| Service | URL |
|---------|-----|
| Frontend (Vite + React) | http://localhost:5173 |
| Backend API (Express + SQLite) | http://localhost:3001 |

---

## If a Port Is Already in Use

**Linux / macOS:**
```bash
# Kill whatever is on port 3001
lsof -ti:3001 | xargs kill -9

# Kill whatever is on port 5173
lsof -ti:5173 | xargs kill -9

# Then restart
npm run dev
```

**Windows (PowerShell):**
```powershell
# Find the PID using port 3001
netstat -ano | findstr :3001
# Kill it (replace 12345 with the actual PID)
taskkill /PID 12345 /F
```

---

## Full One-Line Setup (Linux / macOS)

Paste this entire block into your terminal to go from zero to running in one shot:

```bash
git clone https://github.com/siddhantharsh/researchops.git && \
cd researchops && \
npm install --legacy-peer-deps && \
cd backend && npm install && cd .. && \
cat > backend/.env << 'EOF'
PORT=3001
JWT_SECRET=researchops_local_secret_key_change_in_prod
JWT_EXPIRES_IN=7d
UPLOAD_DIR=./uploads
EOF
mkdir -p backend/uploads backend/exports && \
npm run dev
```

---

## Resetting to a Clean State

Wipe the database and start over with fresh seed data:

```bash
rm -f backend/researchops.db backend/researchops.db-shm backend/researchops.db-wal
npm run dev
```

---

## Troubleshooting

### `better-sqlite3` build fails
This native module requires Python and build tools.

```bash
# Ubuntu / Debian
sudo apt-get install python3 build-essential

# macOS (installs Xcode CLI tools)
xcode-select --install

# Then retry
npm install --legacy-peer-deps
```

### Login works but shows no projects / blank data
The database may be empty. Delete it and restart:
```bash
rm -f backend/researchops.db
npm run dev
```

### File upload fails
The `uploads/` directory must exist:
```bash
mkdir -p backend/uploads
```

### Audit export fails
The `exports/` directory must exist:
```bash
mkdir -p backend/exports
```

### `npm install` throws peer dependency errors
Always use `--legacy-peer-deps`:
```bash
npm install --legacy-peer-deps
```

---

## Project Structure

```
researchops/
├── src/                    ← React frontend (Vite)
│   ├── pages/              ← Full-page views (Dashboard, Projects, AuditHub, etc.)
│   ├── components/         ← Reusable UI (ArtifactRow, WorkspaceEditor, etc.)
│   ├── api/                ← Axios API bindings per feature
│   └── context/            ← Auth context (JWT storage + user state)
│
├── backend/                ← Express + SQLite backend
│   ├── routes/             ← API route handlers (auth, projects, artifacts, etc.)
│   ├── middleware/         ← JWT auth middleware
│   ├── utils/              ← Event writer + hash chain verifier
│   ├── uploads/            ← Uploaded artifact files (gitignored)
│   ├── exports/            ← Generated audit ZIP packages (gitignored)
│   ├── database.js         ← SQLite schema definition + demo data seeding
│   ├── server.js           ← Express app entry point + cron jobs
│   └── .env                ← Environment config (gitignored — create manually)
│
├── package.json            ← Root config (runs both frontend + backend via concurrently)
└── vite.config.js          ← Vite dev server config
```

---

## Feature Overview

| Feature | Location |
|---------|----------|
| User auth (login/signup/JWT) | `/login`, `/signup` |
| Dashboard + global stats | `/dashboard` (Overview tab) |
| Projects list with compliance % | `/dashboard` (Projects tab) |
| Project detail + stage tracker | Click any project |
| Artifact upload + versioning | Project → Artifacts tab |
| Version diff viewer | Expand artifact → Compare Versions |
| Rich-text workspace editor | Project → Workspace tab |
| Supervisor commenting on workspace | Login as supervisor → Workspace |
| Stage transition requests + approvals | Project → Request Transition |
| Compliance score + chain breakdown | Project detail right sidebar |
| Notifications + bell badge | Top-right navbar bell icon |
| Event timeline | Timeline page |
| Audit export (ZIP + SHA256 manifest) | Audit Hub page |
| Chain integrity verification | Audit Hub → Verify Chain |
