# ResearchOps Hub — Windows Setup Guide

---

## Prerequisites (Install These First)

### 1. Node.js (Required)
Download and install from: **https://nodejs.org** → choose the **LTS** version.

After installing, open **PowerShell** and verify:
```powershell
node --version
npm --version
```
Both should print a version number. If not, restart PowerShell after installing Node.

### 2. Git (Required)
Download from: **https://git-scm.com/download/win**

After installing, verify:
```powershell
git --version
```

---

## One-Time Full Setup (Copy & Paste This Entire Block)

Open **PowerShell** (search "PowerShell" in Start Menu — no need for admin).

**Replace the URL on the first line** with your actual GitHub repo URL, then copy and paste the entire block at once:

```powershell
git clone https://github.com/siddhantharsh/researchops.git ; `
cd researchops ; `
npm install --legacy-peer-deps ; `
cd backend ; npm install ; cd .. ; `
Set-Content -Path "backend\.env" -Value "PORT=3001`nJWT_SECRET=researchops_local_secret_key_change_in_prod`nJWT_EXPIRES_IN=7d`nUPLOAD_DIR=./uploads" ; `
New-Item -ItemType Directory -Force -Path "backend\uploads" | Out-Null ; `
New-Item -ItemType Directory -Force -Path "backend\exports" | Out-Null ; `
npm run dev
```

> The terminal will stay open showing live server logs. Both ports will be active when you see:
> ```
> [0]  ➜  Local:   http://localhost:5173/
> [1]  ResearchOps API running on http://localhost:3001
> ```

**Open your browser and go to:** `http://localhost:5173`

---

## Subsequent Runs (After First Setup)

Every time you want to start the project again (after the first setup is done), just run:

```powershell
cd researchops
npm run dev
```

---

## Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Researcher | `researcher@demo.com` | `demo1234` |
| Supervisor | `supervisor@demo.com` | `demo1234` |
| Collaborator | `collaborator@demo.com` | `demo1234` |

---

## If Ports Are Already Busy (EADDRINUSE Error)

Run these commands to kill what's blocking the ports, then try again:

```powershell
# Kill port 3001 (backend)
$p3001 = (netstat -ano | Select-String ":3001 ").ToString().Trim().Split()[-1]
if ($p3001) { taskkill /PID $p3001 /F }

# Kill port 5173 (frontend)
$p5173 = (netstat -ano | Select-String ":5173 ").ToString().Trim().Split()[-1]
if ($p5173) { taskkill /PID $p5173 /F }

# Now start
npm run dev
```

---

## Reset Everything (Fresh Database)

If something goes wrong and you want to wipe the database and start clean:

```powershell
Remove-Item -Force backend\researchops.db, backend\researchops.db-shm, backend\researchops.db-wal -ErrorAction SilentlyContinue
npm run dev
```

---

## Troubleshooting

### `better-sqlite3` fails to install
This requires C++ build tools. Run in PowerShell **as Administrator**:
```powershell
npm install -g --production windows-build-tools
```
Or install **"Desktop development with C++"** from Visual Studio Installer:
https://visualstudio.microsoft.com/visual-cpp-build-tools/

Then retry:
```powershell
cd backend
npm install
cd ..
```

### `npm install` throws peer dependency errors
Always include the flag:
```powershell
npm install --legacy-peer-deps
```

### `.env` file not found / server crashes immediately
Check that the file exists and has content:
```powershell
Get-Content backend\.env
```
If it's missing, recreate it:
```powershell
Set-Content -Path "backend\.env" -Value "PORT=3001`nJWT_SECRET=researchops_local_secret_key_change_in_prod`nJWT_EXPIRES_IN=7d`nUPLOAD_DIR=./uploads"
```

### Login works but no projects show / blank dashboard
The database may be empty. Reset it:
```powershell
Remove-Item -Force backend\researchops.db -ErrorAction SilentlyContinue
npm run dev
```

### Upload artifact fails
Make sure the uploads folder exists:
```powershell
New-Item -ItemType Directory -Force -Path "backend\uploads"
```

### Audit export fails
Make sure the exports folder exists:
```powershell
New-Item -ItemType Directory -Force -Path "backend\exports"
```
