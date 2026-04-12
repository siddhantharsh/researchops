# ResearchOps Hub - Complete Implementation Report 

This document serves as a highly detailed manifesto of every architectural decision, file created, and logic sequence implemented to bring the ResearchOps Hub (Sprint 1 & Sprint 2) to a state of robust completion.

---

## 1. Project Configuration & Tooling

### `package.json` (Root)
- **Modifications**: Added the `concurrently` package as a devDependency.
- **Implementation**: Created the `npm run dev` script which simultaneously launches the Vite frontend (`npm run dev:frontend`) and the Express backend (`npm run dev:backend`).
- **Dependencies Installed**: `axios` (for robust API requests on the frontend) and `jwt-decode` (for reading token payloads safely).

---

## 2. Backend Infrastructure (Sprint 1 & Core Security)

The backend was built entirely from scratch in the `backend/` directory using Node.js, Express, and SQLite.

### `backend/database.js`
- **Purpose**: Instantiates the local `better-sqlite3` database embedded in the project.
- **Implementations**:
  - Auto-generation of tables using `IF NOT EXISTS`: `users`, `projects`, `project_members`, `stages`, `stage_transitions`, `artifacts`, `artifact_versions`, `reviews`, `review_comments`, `notifications`, and `events`.
  - Enforced structured seed data including `user`, `admin`, and `supervisor` accounts.
  - Automatically populated a 6-stage lifecycle model ("Proposal", "Data Collection", etc.) for demonstration projects.

### `backend/utils/hash.js` & `backend/utils/events.js`
- **Purpose**: Defines the cryptographically secure audit trail.
- **Implementations**:
  - `hash.js` incorporates Node's native `crypto` module to generate SHA-256 hashes of stringified event data and files.
  - `events.js` creates a blockchain-like append-only ledger via the `writeEvent(projectId, actorId, eventType, details)` function. Before inserting a new event, it retrieves the `previous_hash` of the last event in that project and hashes it alongside the new payload, ensuring an immutable sequence.

### `backend/middleware/auth.js`
- **Purpose**: Manages route access and privileges.
- **Implementations**:
  - `requireAuth`: Parses the `Bearer` token from the `Authorization` header, decodes using `jsonwebtoken`, and injects the user profile into `req.user`.
  - `requireRole(...)`: A factory middleware halting requests if users lack specific roles (e.g., stopping basic Researchers from approving Stage Transitions).

### `backend/server.js`
- **Purpose**: Acts as the central Express registry.
- **Implementations**:
  - Handles CORS to allow interactions from `localhost:5173`.
  - Injects body-parsing and file directories.
  - Registered routing paths to: `/api/auth`, `/api/projects`, `/api/stages`, `/api/artifacts`, `/api/reviews`, `/api/timeline`, `/api/notifications`.
  - Ensured `uploads/` directory automatically exists to prevent `multer` crashes.

### API Route Modules & Sprint 2 Enforcements
- **`routes/auth.js`**: `POST /signup`, `POST /login` (bcrypt hashing, JWT generation), `GET /me`.
- **`routes/projects.js`**: 
  - CRUD for workspaces, archive functionality.
  - Fetches and modifies `project_members` mapping. Added explicit guard preventing the underlying Principal Investigator (PI) from being deleted in user management flows via endpoint validation logic check `DELETE /projects/:id/members/:userId`.
  - **New**: `GET /users` API added to expose global list of platform registrants.
- **`routes/stages.js`**:
  - `POST /stage-transitions`: Evaluates target stage requirements automatically parsing JSON requirement arrays. *Strict protection added returning 400 error if alternate transitions are still pending.*
  - Transitions automatically run `UPDATE artifacts SET is_locked = 1` locking all parent artifacts of a completed phase.
  - Supervisors explicitly require dynamic text `note` bodies when pinging rejection controllers.
- **`routes/artifacts.js`**: 
  - Employs `multer` saving raw files to `uploads/`. Dynamically modifies timeline history—detecting if an active sequence `is_locked` thereby throwing `artifact.version.added_to_locked_stage` tracking modifications during sensitive review cycles.
- **`routes/reviews.js`**: 
  - Manages branching nested thread datasets. Reviewers parse text tied tightly to iteration ids. 
  - Added strict server blocks for 15-minute boundaries on commenting (`Date.now() - created > 15*60*1000`). Modification blocks applied for resolved phases (`approved` etc.) avoiding unauthorized edits out of cycle.
- **`routes/timeline.js`**: `verifyChain(projectId)` audits data hashes to detect node interference or alteration.
- **`routes/notifications.js`**: Alert routing structure for supervisors and requestors.

---

## 3. Frontend Architecture & Wiring (Sprint 2 UI Completion)

### Central Foundations
- **`src/main.jsx` & `src/context/AuthContext.jsx`**: Bootstraps the app parsing the JWT inside `<AuthProvider>`. Caches sessions indefinitely.
- **`src/api/client.js`**: Axios interceptor that wraps `Bearer` token parameters to all outgoing traffic. Automatically triggers an explicit log-off sequence if a `401 Unauthorized` propagates.
- **`src/utils/format.js`**: Houses utility structures (byte calculators, time-ago logic). Features the massive `formatEventType` dictionary seamlessly translating internal backend dot-notation (`project.created`, `comment.resolved`) to formatted human phrases utilized across the Timeline interface.

### Dynamic Routing Shell
- **`App.jsx`**: Dictates the state array utilizing programmatic rendering between Login, Landing, and authenticated pages using strict session enforcement. Implemented unified `onNavigate` pass-throughs dynamically feeding internal elements into the Sidebar without prop drilling contexts.
- **`Layout.jsx`**: Master wrapper deploying absolute positioning for the Side Navigation toolbar syncing closely with the Notification popout states.

### Refined Core Pages
1. **`Login.jsx` & `Signup.jsx`**: Validated local forms fetching tokens properly updating global memory hooks.
2. **`Home.jsx` (Dashboard)**: Fetches `getProjects()` tracking total system counts in the `StageTracker`.
3. **`Projects.jsx`**: An active layout determining Active/Archived statuses with instant search querying filtering.
4. **`AuditHub.jsx`**: Users select workspaces hitting `/api/timeline/verify` initiating deep cryptographic string matches illuminating a huge red warning screen if payload data ever changes.
5. **`Timeline.jsx`**: Displays `getTimeline` feeds sorting global instances utilizing colored dots generated mathematically linking directly to formatting mappers.
6. **`ProjectDetail.jsx`**: 
   - Massive dynamic payload fetch evaluating workspace components asynchronously.
   - Deploys the beautiful, active `StageTracker` graphic interpreting database iterations.
   - Hosts `ArtifactRows` and dictates complex Prop assignments downward to independent active modular states mapping exactly where to drop members or trigger views.

### Sub-Components & Granular Fixes

- **`AddMemberModal.jsx`**: Queries the global unassigned userbase rendering a select dropdown structure replacing old open text logic. Displays a dynamic row containing `Remove ✕` UI options directly mapping back to the backend. Built-in logic expressly disables removal for user roles tagged internally as the `PI`.
- **`UploadArtifactModal.jsx`**: Now dynamically implements a `<select>` field rendering active `stage_id` data mapped straight from parent context arrays making sure uploads natively bind to project progression.
- **`UploadVersionModal.jsx`**: Integrates new iteration sequences forcing mandatory `change_note` inputs dynamically blocking UI triggers past iterative stage jumps.
- **`ArtifactRow.jsx`**: Clickable accordions fetching localized iterations resolving specifically tied files using dedicated href download nodes linked sequentially (e.g. `/api/artifacts/:artifactId/versions/:versionNumber/download`). When backend logic confirms an element is locked—generates a subtle `<Lock>` icon.
- **`ReviewPanel.jsx`**: The core threaded system parsing 15-minute UI blocks dynamically removing "Edit" markers visually. Role mapping specifically ensures researchers and base collaborators cannot erroneously see or click 'Start Review'.
- **`StageTransitionBanner.jsx`**: The floating gatekeeper holding project transitions until approved. Integrated an active inline form replacement logic dropping simple API strikes for an expansive UI `textarea` demanding explicit rationale prior to confirmation firing.
- **`TransitionRequestModal.jsx`**: Dynamically interprets `422 Unprocessable Entity` payloads fetching explicitly `missing_requirements` mapping arrays into aggressive red textual prompts disabling the parent UI until compliance elements match perfectly.
- **`NotificationDrawer.jsx`**: Activated floating overlay displaying active supervisor hits. Hooked heavily into the layout tree invoking `onNavigate(projectId)` logic instantly transporting users cross-platform when alerts are triggered.

---

## 4. Unbroken Design Protocols
Across all implementations, exact adherence was maintained against original UI conditions defined strictly by the primary constraint:
- Not a single Tailwind library was evaluated or forcefully linked.
- The `src/index.css` design system rules remained the total source of truth deploying native `<var(--bg-card)>` implementations.
- No loose placeholders exist in code environments. 

## End Result
The ResearchOps Hub runs elegantly covering the full scope of Sprint 1 backend provisioning wrapped completely inside the complex state and design metrics assigned in Sprint 2. The entire demo lifecycle can be effectively modeled securely without logic flaws or compromised integrity loops!
