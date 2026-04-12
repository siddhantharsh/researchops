# ResearchOps Hub — Full Product Requirements Document

**Project:** ResearchOps Hub  
**Version:** 2.0 (Improved)  
**Date:** March 2026  
**Author:** Product Team  
**Build window:** 12 weeks · 4 sprints · 3 weeks per sprint  

---

## Table of Contents

1. [Product Overview & Tech Stack](#1-product-overview--tech-stack)
2. [Feature Specifications](#2-feature-specifications)
3. [UI/UX Design Specification](#3-uiux-design-specification)
4. [Backend Architecture & API Design](#4-backend-architecture--api-design)
5. [Build Roadmap — 4 Sprints / 12 Weeks](#5-build-roadmap--4-sprints--12-weeks)

---

# 1. Product Overview & Tech Stack

## 1.1 Sharpened Vision

**ResearchOps Hub is the "GitHub for research" — a structured, auditable workspace where every research project's lifecycle is tracked, every artifact is versioned, every approval is recorded, and every question about the data can be answered by an AI that has actually read it.**

It is not an analysis tool. It does not do statistics. It is the **process layer and memory layer** of a research team — the thing that answers *"what happened, when, who approved it, and what does this dataset actually contain?"*

## 1.2 Current State (As of March 2026)

| Layer | Status |
|---|---|
| React + Vite frontend | ✅ Scaffold exists (1 commit) |
| UI pages / components | ❌ Not built |
| Backend / API | ❌ Not started |
| Database | ❌ Not started |
| Auth | ❌ Not started |
| File storage | ❌ Not started |
| AI / RAG layer | ❌ Not started |

The entire product is greenfield from the backend down. Stack decisions are still open — recommendations below.

## 1.3 Recommended Tech Stack

### Frontend
| Tool | Reason |
|---|---|
| **React + Vite** (keep existing) | Already started. Fast, flexible. |
| **TypeScript** | Add now before codebase grows. Catches bugs early. |
| **TailwindCSS** | Replaces raw CSS. Faster UI development. |
| **React Router v6** | Page routing |
| **TanStack Query** | Server state, caching, loading states |
| **Zustand** | Lightweight global state (auth, user, active project) |
| **shadcn/ui** | Headless, accessible component library — customizable |

### Backend
| Tool | Reason |
|---|---|
| **FastAPI (Python)** | Best choice given RAG requirement. Python owns the AI tooling. Fast, typed, async. |
| **PostgreSQL** | Relational, supports JSONB for flexible metadata, mature, free |
| **SQLAlchemy + Alembic** | ORM + migrations |
| **Supabase** | Managed Postgres + Auth + Storage in one. Drastically reduces infra for a small team. |

### AI / RAG Layer
| Tool | Reason |
|---|---|
| **LangChain** | RAG orchestration — chunking, embedding, retrieval |
| **OpenAI `text-embedding-3-small`** | Embeddings. Cheap and high quality. |
| **pgvector** (Postgres extension) | Vector store inside existing Postgres DB. No separate Pinecone/Weaviate needed. |
| **Claude Sonnet (Anthropic API)** | Generation layer for Q&A, summaries, review insights |

### Infra / Deployment
| Tool | Reason |
|---|---|
| **Supabase** | Auth + DB + Storage |
| **Railway or Render** | Deploy FastAPI backend. Free tier available. |
| **Firebase Hosting** (keep existing) | Already set up. Keep for frontend. |
| **Celery + Redis** | Background job queue for RAG ingestion and audit export |

## 1.4 High-Level Architecture

```
┌─────────────────────────────────────────────────────┐
│              React + Vite (Frontend)                │
│        Firebase Hosting · TailwindCSS · shadcn      │
└────────────────────────┬────────────────────────────┘
                         │ REST / JSON
┌────────────────────────▼────────────────────────────┐
│              FastAPI Backend (Python)               │
│   Auth · Projects · Artifacts · Reviews · Events   │
│              Railway / Render                       │
└──────┬──────────────────────────┬───────────────────┘
       │                          │
┌──────▼──────┐         ┌─────────▼──────────────────┐
│  Supabase   │         │     AI / RAG Service        │
│  Postgres   │         │  LangChain · pgvector       │
│  Auth       │◄────────│  OpenAI Embeddings          │
│  Storage    │         │  Claude API (generation)    │
└─────────────┘         └────────────────────────────┘
```

---

# 2. Feature Specifications

## 2.1 Feature Map

```
Sprint 1 (Weeks 1–3)          Sprint 2 (Weeks 4–6)
────────────────────           ──────────────────────
F1  Auth & Roles               F4  Lifecycle Stages & Transitions
F2  Project Workspace          F5  Supervisor Review System
F3  Artifact Upload/Versioning F6  Timeline & Event Log

Sprint 3 (Weeks 7–9)          Sprint 4 (Weeks 10–12)
────────────────────           ───────────────────────
F7  Audit Export Package       F9  RAG Q&A on Datasets ⭐
F8  Smart Notifications        F10 Semantic Search
                               F11 AI Review Summaries
                               F12 Version Diff Viewer
```

---

## F1 — Authentication & Role Management

**Purpose:** Secure, role-aware access. Every action in the system is actor-attributed. Roles determine what you can see and do.

### Roles & Permissions Matrix

| Action | Researcher | Collaborator | Supervisor | Admin | Reader |
|---|:---:|:---:|:---:|:---:|:---:|
| Create project | ✅ | ❌ | ❌ | ✅ | ❌ |
| Upload artifact | ✅ | ✅ | ❌ | ✅ | ❌ |
| Request stage transition | ✅ | ❌ | ❌ | ✅ | ❌ |
| Approve/Reject transition | ❌ | ❌ | ✅ | ✅ | ❌ |
| Leave review comments | ✅ | ✅ | ✅ | ✅ | ❌ |
| View all projects (institution) | ❌ | ❌ | ❌ | ✅ | ❌ |
| Export audit package | ✅ | ❌ | ✅ | ✅ | ❌ |
| Configure lifecycle stages | ❌ | ❌ | ❌ | ✅ | ❌ |
| Ask RAG questions on dataset | ✅ | ✅ | ✅ | ✅ | ✅ |
| View project (read-only link) | ❌ | ❌ | ❌ | ❌ | ✅ |

### Behavior
- Auth via **Supabase Auth** (email/password + optional Google OAuth)
- On first signup, user selects role. Admin must approve Supervisor/Admin role assignments
- JWT tokens, refresh handled by Supabase client SDK
- Session stored in memory (not localStorage for security)
- Role changes are logged as system events in the timeline

### User Stories
- As a researcher, I can sign up with my institution email and start creating projects immediately
- As a supervisor, when I'm added to a project, I receive an email and in-app notification
- As an admin, I can view all projects at my institution and reassign roles

### API Endpoints
```
POST /auth/signup          → create account, returns JWT pair
POST /auth/login           → returns JWT pair
POST /auth/refresh         → returns new access_token
POST /auth/logout
GET  /users/me             → profile + role
PATCH /users/me            → update profile
GET  /users/:id            → public profile
POST /projects/:id/members → invite member with role
PATCH /projects/:id/members/:userId → change role
```

### Acceptance Criteria
- Unauthenticated users cannot access any project data via API (401 returned)
- A researcher cannot hit the approve-transition endpoint (403 returned)
- Changing a user's role is recorded as a timeline event

---

## F2 — Project Workspace

**Purpose:** The top-level home for a research project. Everything in the system belongs to a project.

### Core Metadata
```
title               (required)
abstract            (required, min 100 chars)
research_type       (empirical / review / case study / mixed / other)
tags                (e.g. ["machine learning", "healthcare"])
pi_id               (principal investigator)
supervisors[]       (user IDs)
collaborators[]     (user IDs)
start_date
expected_end_date
funding_source      (optional)
institution
privacy_level       (private | institutional | external-review | public)
current_stage_id
created_at / updated_at
```

### Behavior
- Researcher creates a project → system initializes default lifecycle stages
- Project has a unique slug (e.g. `researchops.app/p/ml-healthcare-study-2024`)
- Privacy settings control whether non-members can see the project at all
- Project card on dashboard shows: title, current stage, last activity, pending actions
- A project can be **archived** (read-only, preserved forever) but never deleted (audit integrity)

### User Stories
- As a researcher, I create a project and fill in metadata in one guided form
- As a supervisor, I see all projects where I'm assigned as supervisor
- As an admin, I see all projects at my institution with stage and compliance status

### API Endpoints
```
POST   /projects               → create
GET    /projects               → list (filtered by role)
GET    /projects/:id           → full project detail
PATCH  /projects/:id           → update metadata
POST   /projects/:id/archive   → archive (read-only forever)
GET    /projects/:id/members   → list members
```

### Acceptance Criteria
- Project creation fires a `project.created` event
- Archiving a project makes all artifacts and timeline read-only
- Admin can see all institution projects; researcher only sees their own

---

## F3 — Artifact Upload & Versioning

**Purpose:** The core data unit. Every file in a research project — datasets, code, drafts, images, notes — is an artifact. Artifacts are versioned. Old versions are never deleted.

### Artifact Types
```
dataset       → CSV, XLSX, JSON, parquet, zip of raw data
code          → .py, .R, .ipynb, .js, etc.
draft         → .docx, .pdf, .md (paper drafts)
image         → figures, diagrams, photos
log           → data collection logs, lab notes
presentation  → slides
other         → anything else
```

### Versioning Model
- Every upload creates a new `ArtifactVersion` record
- Version numbers are sequential: `v1, v2, v3...`
- Each version stores: `file_hash (SHA-256)`, `file_url`, `uploaded_by`, `uploaded_at`, `size_bytes`, `change_note` (required from v2 onwards)
- Versions are **immutable** once a stage is approved/locked — trying to overwrite creates a new version instead
- File storage: **Supabase Storage** buckets, scoped per project with access controls

### Metadata per Artifact
```
title
description
artifact_type
stage_id              (which stage it belongs to)
tags[]
is_primary            (flag: is this the main output of the stage?)
linked_artifacts[]    (references other artifacts)
```

### User Stories
- As a researcher, I drag-and-drop a CSV dataset, add a title and description, and it's versioned and stored
- As a researcher uploading v3 of my draft, I must write a change note ("Added methodology section")
- As a supervisor, I can browse all versions of an artifact and download any specific version
- As anyone on the project, I can see the full version history with who changed what and when

### API Endpoints
```
POST   /projects/:id/artifacts              → create artifact + upload v1
GET    /projects/:id/artifacts              → list (filterable by type, stage)
GET    /artifacts/:id                       → artifact detail + all versions
GET    /artifacts/:id/versions/:v           → specific version metadata
GET    /artifacts/:id/versions/:v/download  → 302 redirect to signed URL (15min expiry)
POST   /artifacts/:id/versions              → upload new version (change_note required from v2)
PATCH  /artifacts/:id                       → update metadata only (not file)
POST   /artifacts/:id/link                  → link two artifacts (uses/derived_from/documents/supersedes)
GET    /artifacts/:id/provenance            → all events touching this artifact
GET    /artifacts/:id/versions/:v/rag-status → ingestion status
POST   /artifacts/:id/versions/:v/reindex   → force re-ingest
```

### Acceptance Criteria
- Uploading a file computes SHA-256 hash and stores it alongside the file URL
- A second upload to the same artifact creates v2; v1 remains accessible and downloadable
- Downloading a version returns the exact file originally uploaded (hash matches)
- Artifacts in a locked stage can have new versions added but cannot have existing versions modified

---

## F4 — Lifecycle Stages & Transitions

**Purpose:** Define the explicit stages a research project moves through. Enforce that transitions are intentional, documented, and approved.

### Default Lifecycle
```
1. Proposal → 2. Data Collection → 3. Analysis
4. Draft Writing → 5. Supervisor Review → 6. Submission
```
Admin can customize stage names, order, and entry criteria per institution.

### Transition Model
```
TransitionRequest {
  id
  project_id
  from_stage_id
  to_stage_id
  requested_by
  requested_at
  transition_note   (required — researcher explains why they're ready)
  status            (pending | approved | rejected)
  supervisor_note   (required on rejection)
  resolved_by
  resolved_at
}
```

### Behavior
- Researcher clicks "Request Stage Transition" → fills a required transition note
- System checks stage entry criteria (required artifacts present?) — if not met, request is **blocked** with a list of exactly what's missing
- If criteria met, request is sent to all assigned supervisors
- Any assigned supervisor can approve or reject
- On approval: stage advances, `stage.transition.approved` event fires, previous stage artifacts locked (configurable)
- On rejection: researcher notified with supervisor's note, project stays in current stage
- **Stage lock:** Once approved, prior stage artifacts become version-append-only (new versions allowed, no deletion or modification)

### User Stories
- As a researcher, I request transition to "Analysis" — system tells me I'm missing a data collection log
- As a supervisor, I see a transition request in my dashboard, review attached artifacts, approve in one click
- As a researcher, my transition is rejected: "Dataset needs cleaning pass first" — I fix it and re-request

### API Endpoints
```
GET    /projects/:id/stages                          → list stages with status
POST   /projects/:id/stages                          → create stage (admin only)
POST   /projects/:id/stage-transitions               → create transition request
GET    /projects/:id/stage-transitions               → list all transition requests
GET    /projects/:id/stage-transitions/:rid          → specific request detail
POST   /projects/:id/stage-transitions/:rid/approve  → supervisor approves
POST   /projects/:id/stage-transitions/:rid/reject   → supervisor rejects (note required)
```

### Acceptance Criteria
- A transition request without required artifacts returns 422 with `missing_requirements[]` array
- Approving fires `stage.transition.approved` timeline event
- Locked artifact attempts to overwrite create a new version and fire `artifact.version.added_to_locked_stage` event

---

## F5 — Supervisor Review System

**Purpose:** Formal, structured review of artifacts. Not just comments — a traceable approval record tied to specific artifact versions.

### Data Model
```
Review {
  id
  artifact_version_id    (tied to EXACT version — not just artifact)
  reviewer_id
  status                 (in_progress | approved | rejected | revision_requested)
  overall_comment
  created_at / updated_at
}

ReviewComment {
  id
  review_id
  artifact_version_id
  author_id
  text
  is_resolved          (boolean)
  parent_comment_id    (for threading — 2 levels deep)
  created_at
  edited_at            (null if never edited)
}
```

### Behavior
- Reviews are **version-pinned** — if researcher uploads v3 after comments on v2, the v2 review stays visible alongside v3. Supervisor must explicitly re-review v3.
- Comment threads support replies (2 levels deep)
- Researcher can mark a comment as "resolved" once addressed
- Supervisor marks review as: Approved, Revision Requested, or Rejected
- All review states are immutable once set — a new review must be started on the new version (audit integrity)
- Edit window: own comments editable within 15 minutes of creation only

### User Stories
- As a supervisor, I leave three comments with concerns, mark review as "Revision Requested"
- As a researcher, I see the review, address each comment, upload v2, re-request review
- As an auditor, I see the full history: v1 had 3 unresolved comments, v2 was approved — and who did what

### API Endpoints
```
POST   /artifacts/:id/versions/:v/reviews   → start review
GET    /artifacts/:id/versions/:v/reviews   → list reviews for this version
GET    /reviews/:id                         → review detail with comments
PATCH  /reviews/:id                         → update status
POST   /reviews/:id/comments               → add comment
PATCH  /comments/:id                       → edit comment (own, within 15 min)
POST   /comments/:id/resolve               → mark resolved
POST   /comments/:id/replies               → reply to comment
```

### Acceptance Criteria
- Review status change fires corresponding timeline event and notifies the researcher
- A review on v1 remains visible even after v2 is uploaded
- Approval of primary artifact counts toward stage transition criteria

---

## F6 — Timeline & Event Log

**Purpose:** The immutable, append-only log of everything that happened in a project. This is the audit backbone.

### Event Types
```
project.created / project.metadata_updated / project.archived
member.added / member.removed / member.role_changed
artifact.created / artifact.version.uploaded / artifact.version.added_to_locked_stage
artifact.metadata_updated
stage.transition.requested / stage.transition.approved / stage.transition.rejected
review.started / review.approved / review.revision_requested / review.rejected
comment.added / comment.resolved
audit_package.generated
rag.query_asked   (anonymized — records that a query was made, not its content)
```

### Event Data Model
```
Event {
  id
  project_id
  actor_id
  event_type
  details_json          (flexible payload per event type)
  timestamp
  prev_hash             (hash of previous event in project chain)
  hash                  (SHA-256 of: event_type + timestamp + actor_id + prev_hash + details)
}
```

The hash chain makes the log **tamper-evident**. Any modification to a past event breaks the chain from that point forward — detectable by running the verification function.

### Behavior
- Every mutation in the system writes an event — no exceptions
- Timeline UI shows events in reverse chronological order
- Filterable by: event type, actor, date range, artifact, stage
- Clicking any event shows its `details_json` in a structured sidebar
- Provenance view: given an artifact version, show all events referencing it in chronological order

### API Endpoints
```
GET  /projects/:id/timeline                     → paginated event list
GET  /projects/:id/timeline?filter=...          → filtered events
GET  /events/:id                                → single event detail
GET  /artifacts/:id/provenance                  → all events touching this artifact
POST /projects/:id/timeline/verify              → run hash chain verification (admin)
```

### Acceptance Criteria
- Every API mutation endpoint writes an event before returning 200
- Hash chain verification on an unmodified log returns `{ valid: true }`
- A tampered event causes `{ valid: false, broken_at_event_id: "..." }`
- Timeline filter by event_type returns only matching types

---

## F7 — Audit Export Package

**Purpose:** One-click, downloadable, verifiable record of a project's full lifecycle. For submission to institutions, ethics committees, or grant bodies.

### Package Contents
```
audit_package/
├── manifest.json          ← metadata, file hashes, optional signature
├── project_metadata.json  ← project info, members, stages
├── timeline.json          ← full event log
├── artifacts/
│   ├── artifact_001_v1.pdf
│   ├── artifact_001_v2.pdf
│   ├── artifact_002_v1.csv
│   └── ...
├── reviews/
│   └── reviews_summary.json
└── README.txt             ← human-readable guide to the package
```

### manifest.json Structure
```json
{
  "generated_at": "2026-03-15T10:30:00Z",
  "generated_by": "user@university.edu",
  "project_id": "...",
  "artifact_count": 12,
  "event_count": 47,
  "file_hashes": {
    "timeline.json": "sha256:...",
    "artifacts/artifact_001_v1.pdf": "sha256:..."
  },
  "chain_verified": true,
  "signature": "..."
}
```

### Behavior
- User triggers export → system starts async job (Celery) → notifies when ready via in-app + email
- Export options: include actual files OR metadata/pointers only (for large datasets)
- Download as ZIP
- Re-running export creates a new package with a new timestamp (all preserved)

### API Endpoints
```
POST  /projects/:id/audit-export         → trigger export job (returns job_id)
GET   /audit-exports/:job_id             → check status (pending/processing/ready)
GET   /audit-exports/:job_id/download    → download ZIP when ready
GET   /projects/:id/audit-exports        → list all exports for this project
```

### Acceptance Criteria
- Generated ZIP contains all expected files
- `manifest.json` hashes match the actual files in the package
- Metadata-only export contains URLs (pointers) instead of files
- Export job completes in under 2 minutes for metadata-only; under 15 min for full file package

---

## F8 — Smart Notifications

**Purpose:** The right person gets the right notification at the right time. No noise.

### Notification Triggers

| Event | Who Gets Notified |
|---|---|
| New artifact uploaded | All supervisors on project |
| Stage transition requested | All supervisors |
| Stage transition approved/rejected | Researcher (PI) |
| Review comment added | Artifact uploader + all prior commenters in thread |
| Comment resolved | Comment author |
| Audit package ready | Requester |
| Artifact stuck in review > 7 days | Supervisor + researcher |
| Stage hasn't progressed in > 14 days | Researcher |

### Delivery Channels
- In-app (bell icon with badge count)
- Email via Resend API (digest or instant, user-configurable)
- Email digest options: Instant / Daily digest / Weekly digest / Off

---

## F9 — RAG Q&A on Datasets & Artifacts ⭐ (Flagship Feature)

**Purpose:** Allow any project member to ask natural language questions about uploaded datasets and documents. The system retrieves relevant chunks from the actual files and answers using Claude, citing exactly where the answer came from.

### Why This Matters
Research datasets are large, complex, and opaque. A supervisor shouldn't have to read 10,000 rows of CSV to understand what the data contains. A researcher shouldn't have to remember what their old dataset looked like. RAG solves this.

### Supported File Types for Ingestion
```
CSV, XLSX, JSON          → tabular data (each row becomes a chunk with context)
PDF, DOCX, MD            → documents (chunked by paragraph)
.py, .R, .ipynb          → code files (chunked by function/cell)
TXT                      → plain text
```

### Ingestion Pipeline (runs automatically on upload)
```
File uploaded
    → artifact_type detected
    → file parsed into raw text/rows
    → chunked (512-token chunks, 50-token overlap)
    → each chunk embedded (OpenAI text-embedding-3-small)
    → chunks + embeddings stored in pgvector table
    → rag_status updated to "ready"
    → UI badge updated to "AI ready"
```

### Query Flow (RAG pipeline)
```
User types question
    → question embedded (same model as ingestion)
    → cosine similarity search in pgvector
      (filtered to: this project's artifacts, or specific scope)
    → top-6 chunks retrieved
    → chunks assembled into context window with artifact metadata
    → sent to Claude with system prompt:
      "Answer based only on provided context.
       Cite the artifact name and version for each claim."
    → Claude returns streaming answer with citations
    → answer + source cards displayed in UI
    → conversation saved to rag_messages table
```

### Scope Options (user selects)
```
Ask about:  [ ] This artifact only
            [x] All artifacts in this project
            [ ] All artifacts in current stage
            [ ] Datasets only
```

### Example Questions the System Handles
```
"What are the column names in the main dataset?"
"How many rows does dataset v2 have?"
"What preprocessing steps were applied according to the analysis code?"
"Summarize the methodology section of draft v3"
"Were there any missing values mentioned in the data collection log?"
"What does the variable 'response_time' represent?"
"How does the dataset in stage 2 differ from stage 3?"
```

### Data Model
```sql
artifact_chunks (
  id                   UUID PRIMARY KEY,
  artifact_version_id  UUID REFERENCES artifact_versions(id),
  chunk_index          INT NOT NULL,
  text_content         TEXT NOT NULL,
  embedding            vector(1536),
  metadata             JSONB DEFAULT '{}'  -- row_range, page_num, etc.
)

rag_conversations (
  id               UUID PRIMARY KEY,
  project_id       UUID,
  user_id          UUID,
  scope            TEXT,  -- all | datasets | current_stage | single_artifact
  scope_artifact_id UUID,
  created_at / last_activity_at
)

rag_messages (
  id               UUID PRIMARY KEY,
  conversation_id  UUID,
  role             TEXT,  -- user | assistant
  content          TEXT,
  sources          JSONB  -- [{chunk_id, artifact_name, version, snippet}]
)
```

### API Endpoints
```
POST /projects/:id/rag/conversations            → start conversation
GET  /projects/:id/rag/conversations            → list conversations
GET  /rag/conversations/:id/messages            → message history
POST /rag/conversations/:id/messages            → send message (SSE streaming response)
DELETE /rag/conversations/:id                   → clear conversation
GET  /artifacts/:id/versions/:v/rag-status      → ingestion status + chunk_count
POST /artifacts/:id/versions/:v/reindex         → force re-ingest
```

### Streaming Response Format (SSE)
```
data: {"type":"token","value":"The dataset"}
data: {"type":"token","value":" contains 23 columns..."}
data: {"type":"sources","value":[{chunk_id, artifact_name, version, snippet}]}
data: {"type":"done"}
```

### Acceptance Criteria
- Uploading a CSV triggers ingestion; `rag-status` returns `ready` within 60s for files under 10MB
- A question about column names returns the correct column names from the actual file
- Each answer cites the artifact name and version it pulled from
- Questions about content not in any uploaded file return "I couldn't find information about this in the project artifacts" — not hallucinated
- RAG queries are rate-limited per user (30/hour) to control API costs

---

## F10 — Semantic Search Across Projects

**Purpose:** Find artifacts, events, and projects by meaning — not just keywords. "Show me all datasets related to survey responses" works even if no file is literally named "survey."

### Behavior
- Search bar on dashboard and project pages
- Cmd+K global search palette
- Query is embedded and run against artifact metadata + chunk embeddings
- Results ranked by semantic similarity, not string match
- Filterable by: artifact type, stage, date range, author
- Results show: artifact title, project name, matched snippet, relevance score

### API Endpoint
```
GET /search?q=...&type=artifact&project_id=...&stage=...&from=...&to=...&page=1&limit=20
```

### Acceptance Criteria
- Searching "participant responses survey" surfaces a CSV named "q3_responses.csv" with no keyword overlap
- Search results appear in under 2 seconds

---

## F11 — AI Review Summary Generator

**Purpose:** When a supervisor has left many comments across multiple versions, this feature generates a structured summary of all open review comments — grouping them by theme and listing actionable items.

### Behavior
- Button: "Summarize Review Feedback" on artifact page
- System collects all unresolved comments across all reviews for this artifact
- Sends to Claude: "Summarize the key concerns, group them by theme, list actionable items"
- Returns: categorized feedback summary + action item list
- Can also summarize at the stage level: "What's outstanding before I can move to the next stage?"

### Acceptance Criteria
- Summary accurately groups comments from different reviewers by theme
- Action items are concrete and reference specific reviewer concerns

---

## F12 — Version Diff Viewer

**Purpose:** When a researcher uploads v3 of a document, supervisors need to see what changed — not re-read the whole thing.

### Behavior by File Type
- `.md`, `.txt`: line-by-line diff (like GitHub's diff view) — additions in green, deletions in red
- `.pdf`, `.docx`: text-extracted diff (highlights added/removed paragraphs)
- `.csv`: column-level diff (new columns? removed rows? changed values in key columns?)
- code files: syntax-highlighted diff

### UI
- Side-by-side or unified diff view, toggle between versions from dropdowns

### Acceptance Criteria
- Selecting v1 vs v3 of a `.md` draft shows colored additions and deletions
- CSV diff shows rows added, rows removed, columns added/removed, and sample changed values

---

# 3. UI/UX Design Specification

## 3.1 Design System

### Visual Language
Academic-professional. The intersection of a well-designed academic journal and a dev tool. Clean whitespace, clear hierarchy, data-dense but never cluttered.

### Color Tokens
```
Primary accent:     Teal   (actions, links, stage badges)
Secondary accent:   Purple (AI/RAG features — visually distinct)
Success:            Green  (approved, complete)
Warning:            Amber  (pending, in-review)
Danger:             Red    (rejected, errors)
Neutral:            Gray   (structure, labels, disabled)
```

### Typography
```
Display headings:   "Fraunces" (serif, for project titles, page headers)
Body & UI:          "DM Sans" (clean, legible at small sizes)
Monospace:          "JetBrains Mono" (file hashes, version IDs, code diffs)
```

### Spacing Scale
`4 / 8 / 12 / 16 / 24 / 32 / 48 / 64px`

### Border Radius
`4px` components · `8px` cards · `12px` panels · `9999px` pills

---

## 3.2 Navigation Architecture

### Full Sitemap
```
ResearchOps Hub
├── Auth
│   ├── /login
│   ├── /signup
│   └── /profile
├── Dashboard (/dashboard)
│   ├── My projects
│   ├── Notifications
│   └── Search
└── Project (/p/:id)
    ├── Overview
    ├── Artifacts
    │   ├── Artifact detail (/a/:id)
    │   │   └── Version history
    │   └── RAG Q&A panel
    ├── Timeline
    ├── Members
    ├── Reviews
    └── Export / Audit
```

### Global Layout Shell (Desktop)

**Left Sidebar (240px, fixed):**
```
┌──────────────────────┐
│  🔬 ResearchOps      │  ← Logo
├──────────────────────┤
│  [Search... Cmd+K]   │
├──────────────────────┤
│  Dashboard           │
│  My Projects         │
│  Notifications  (3)  │
├──────────────────────┤
│  RECENT PROJECTS     │
│  · ML Healthcare     │
│  · Survey Study      │
├──────────────────────┤
│  Settings            │
│  [Avatar] Your name  │
└──────────────────────┘
```

**Project-scoped sidebar (when inside a project):**
```
┌──────────────────────┐
│  ← All Projects      │
│  ML Healthcare Study │
│  Stage: Analysis ●   │
├──────────────────────┤
│  Overview            │
│  Artifacts      (8)  │
│  Timeline            │
│  Members        (4)  │
│  Reviews        (2)  │
│  Export              │
├──────────────────────┤
│  Ask AI ✦            │  ← RAG (purple, visually distinct)
└──────────────────────┘
```

---

## 3.3 Screen Specifications

### Screen 1: Dashboard

**Layout:** Topbar (greeting + "New project" button) → 4 metric cards → 2-column grid (project list + action required)

**Metric cards:**
- Active projects (count + "X require action")
- Pending reviews (count + "Oldest: N days ago")
- Artifacts uploaded (count + "This month")
- AI queries (count + "Last 7 days")

**Project list columns:** Title · Stage pill (color-coded) · Artifact count · Last active

**Action required panel:** Color-coded dots (amber = pending, red = rejected, teal = AI ready) with event description, project name, and timestamp

---

### Screen 2: Project Overview

**Layout:** Header (project title + abstract + meta row) → Stage tracker → AI banner → 2-column grid (recent artifacts + members)

**Header meta row:** PI · Started · Due · Funding · Privacy

**Stage tracker:** 6 steps in a row with connecting lines. Done stages = teal filled circle with checkmark. Active = amber filled circle with step number. Pending = gray outlined circle.

**AI banner:** Teal-to-purple gradient bar showing "✦ AI Q&A available — N artifacts indexed" with "Ask AI" button

**Recent artifacts:** Type badge · Filename · Version tag · Review status pill

**Members:** Avatar (initials circle) · Name · Role label

---

### Screen 3: Artifact Detail + Version History

**Layout:** Header (filename + type/status badges + button row) → Description → Version history list → Integrity block → Linked artifacts

**Button row:** View diff · + New version · Download vN

**Version history columns:**
- Version tag (monospace, teal for current, gray for old)
- Change note + uploader + date + size
- SHA-256 hash (truncated monospace)
- Review status pill (Approved / Pending / Revision requested)

**Integrity block:** Gray secondary background, SHA-256 label, full hash in monospace

**Linked artifacts:** Source type badge · Artifact name (teal link) · Relationship label

---

### Screen 4: RAG Q&A Panel

**Layout:** Persistent side panel (right side of project, stays open while browsing)

**Components:**
- Topbar: "✦ Ask AI — [Project Name]" · Scope selector chips (All artifacts / Datasets only / Current stage)
- Message list: User bubbles (purple background, right-aligned) · Assistant bubbles (secondary background, left-aligned)
- Source cards per answer: Artifact name + version + matched snippet (purple border, small)
- Suggested questions: Pill buttons at bottom, 3-4 suggestions refreshed per session
- Input area: Textarea + "Ask ✦" send button (purple)

**Source card click:** Navigates to that artifact

**Mobile:** Full-screen bottom sheet instead of side panel

---

### Screen 5: Timeline View

**Layout:** Header (title + filter chips) → Vertical timeline list with colored dot indicators

**Event row structure:**
- Colored dot on vertical line (teal = upload, purple = review, amber = transition requested, red = rejected, gray = system)
- Card with event name (bold) + detail description + artifact link pill
- Footer: actor name · timestamp · event hash (monospace, truncated)

**Filter chips:** All · Uploads · Reviews · Stages

---

### Screen 6: Supervisor Dashboard (role-specific view)

**Extra sections added to dashboard when role = supervisor:**
- "Pending approvals" panel: transition requests awaiting action with artifact preview + Approve/Reject buttons inline
- "My projects to review" panel: projects where supervisor is assigned, sorted by last activity

---

## 3.4 Key Interaction Patterns

### Stage Transition Request Flow
1. User clicks "Request transition" in stage tracker
2. Modal appears: current stage → target stage, missing requirements checklist (auto-checked by API), required transition note field
3. Submit button disabled if requirements not met (tooltip explains what's missing)
4. On submit → "Pending" badge appears on stage tracker
5. Supervisor sees notification → Approve/Reject from dashboard in one click

### File Upload UX
1. Drag-and-drop zone (react-dropzone)
2. Client-side SHA-256 preview while uploading
3. Progress bar with percentage
4. On success: toast "Uploaded · AI indexing in progress…"
5. RAG status badge updates to "AI ready" when ingestion completes (polling every 5s)

### Cmd+K Global Search
1. Opens floating palette
2. Type query → debounced 300ms
3. Results grouped: Projects / Artifacts / Events
4. Keyboard navigation (arrow keys + Enter to open)
5. Each result shows name, project, matched snippet

### Notifications Bell
1. Badge count in sidebar
2. Click → notification drawer slides in
3. Each notification has direct action button (Review now / View artifact)
4. Mark all read button

---

## 3.5 Responsive Behavior

| Breakpoint | Layout |
|---|---|
| Desktop ≥ 1280px | Full sidebar + content area |
| Tablet 768–1280px | Collapsed sidebar (icon-only, expand on hover) |
| Mobile < 768px | Bottom tab bar (Dashboard / Projects / Notifications / Search), no sidebar |

RAG panel on mobile → full-screen bottom sheet (slide up from bottom).

---

# 4. Backend Architecture & API Design

## 4.1 Full Database Schema

```sql
-- ─────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  full_name     TEXT NOT NULL,
  avatar_url    TEXT,
  role          TEXT NOT NULL CHECK (role IN ('researcher','collaborator','supervisor','admin','reader')),
  institution   TEXT,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- PROJECTS
-- ─────────────────────────────────────────
CREATE TABLE projects (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title              TEXT NOT NULL,
  slug               TEXT UNIQUE NOT NULL,
  abstract           TEXT NOT NULL,
  research_type      TEXT CHECK (research_type IN ('empirical','review','case_study','mixed','other')),
  pi_id              UUID REFERENCES users(id),
  institution        TEXT,
  funding_source     TEXT,
  start_date         DATE,
  expected_end_date  DATE,
  privacy_level      TEXT DEFAULT 'private' CHECK (privacy_level IN ('private','institutional','external_review','public')),
  current_stage_id   UUID,
  tags               TEXT[] DEFAULT '{}',
  is_archived        BOOLEAN DEFAULT FALSE,
  created_at         TIMESTAMPTZ DEFAULT now(),
  updated_at         TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- PROJECT MEMBERS
-- ─────────────────────────────────────────
CREATE TABLE project_members (
  project_id   UUID REFERENCES projects(id) ON DELETE CASCADE,
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL CHECK (role IN ('researcher','collaborator','supervisor','reader')),
  invited_at   TIMESTAMPTZ DEFAULT now(),
  accepted_at  TIMESTAMPTZ,
  PRIMARY KEY  (project_id, user_id)
);

-- ─────────────────────────────────────────
-- STAGES
-- ─────────────────────────────────────────
CREATE TABLE stages (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id               UUID REFERENCES projects(id) ON DELETE CASCADE,
  name                     TEXT NOT NULL,
  order_index              INT NOT NULL,
  description              TEXT,
  required_artifact_types  TEXT[] DEFAULT '{}',
  lock_on_approval         BOOLEAN DEFAULT TRUE,
  created_at               TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- STAGE TRANSITIONS
-- ─────────────────────────────────────────
CREATE TABLE stage_transitions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID REFERENCES projects(id),
  from_stage_id   UUID REFERENCES stages(id),
  to_stage_id     UUID REFERENCES stages(id),
  requested_by    UUID REFERENCES users(id),
  requested_at    TIMESTAMPTZ DEFAULT now(),
  transition_note TEXT NOT NULL,
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  supervisor_note TEXT,
  resolved_by     UUID REFERENCES users(id),
  resolved_at     TIMESTAMPTZ
);

-- ─────────────────────────────────────────
-- ARTIFACTS
-- ─────────────────────────────────────────
CREATE TABLE artifacts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       UUID REFERENCES projects(id) ON DELETE CASCADE,
  uploader_id      UUID REFERENCES users(id),
  stage_id         UUID REFERENCES stages(id),
  artifact_type    TEXT NOT NULL CHECK (artifact_type IN ('dataset','code','draft','image','log','presentation','other')),
  title            TEXT NOT NULL,
  description      TEXT,
  tags             TEXT[] DEFAULT '{}',
  is_primary       BOOLEAN DEFAULT FALSE,
  is_locked        BOOLEAN DEFAULT FALSE,
  current_version  INT DEFAULT 1,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- ARTIFACT VERSIONS (immutable records)
-- ─────────────────────────────────────────
CREATE TABLE artifact_versions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artifact_id    UUID REFERENCES artifacts(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  file_url       TEXT NOT NULL,
  file_hash      TEXT NOT NULL,    -- SHA-256
  size_bytes     BIGINT,
  mime_type      TEXT,
  change_note    TEXT,             -- required from v2 onwards
  uploaded_by    UUID REFERENCES users(id),
  uploaded_at    TIMESTAMPTZ DEFAULT now(),
  rag_status     TEXT DEFAULT 'pending' CHECK (rag_status IN ('pending','indexing','ready','failed','unsupported')),
  UNIQUE (artifact_id, version_number)
);

-- ─────────────────────────────────────────
-- ARTIFACT LINKS (provenance graph)
-- ─────────────────────────────────────────
CREATE TABLE artifact_links (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id    UUID REFERENCES artifacts(id),
  target_id    UUID REFERENCES artifacts(id),
  relationship TEXT NOT NULL,   -- uses | derived_from | documents | supersedes
  created_by   UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- REVIEWS
-- ─────────────────────────────────────────
CREATE TABLE reviews (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artifact_version_id  UUID REFERENCES artifact_versions(id),
  reviewer_id          UUID REFERENCES users(id),
  status               TEXT DEFAULT 'in_progress'
                         CHECK (status IN ('in_progress','approved','rejected','revision_requested')),
  overall_comment      TEXT,
  created_at           TIMESTAMPTZ DEFAULT now(),
  updated_at           TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- REVIEW COMMENTS (threaded)
-- ─────────────────────────────────────────
CREATE TABLE review_comments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id         UUID REFERENCES reviews(id) ON DELETE CASCADE,
  author_id         UUID REFERENCES users(id),
  parent_comment_id UUID REFERENCES review_comments(id),
  text              TEXT NOT NULL,
  is_resolved       BOOLEAN DEFAULT FALSE,
  created_at        TIMESTAMPTZ DEFAULT now(),
  edited_at         TIMESTAMPTZ
);

-- ─────────────────────────────────────────
-- EVENTS (append-only, hash-chained)
-- ─────────────────────────────────────────
CREATE TABLE events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID REFERENCES projects(id),
  actor_id    UUID REFERENCES users(id),
  event_type  TEXT NOT NULL,
  details     JSONB NOT NULL DEFAULT '{}',
  timestamp   TIMESTAMPTZ DEFAULT now(),
  prev_hash   TEXT,
  hash        TEXT NOT NULL
);

-- No UPDATE or DELETE allowed — enforced at API layer
-- Supabase RLS: INSERT only for service_role

CREATE INDEX idx_events_project ON events(project_id, timestamp DESC);
CREATE INDEX idx_events_type    ON events(project_id, event_type);

-- ─────────────────────────────────────────
-- PGVECTOR (enable extension first)
-- ─────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE artifact_chunks (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artifact_version_id  UUID REFERENCES artifact_versions(id) ON DELETE CASCADE,
  chunk_index          INT NOT NULL,
  text_content         TEXT NOT NULL,
  embedding            vector(1536),
  metadata             JSONB DEFAULT '{}',
  created_at           TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_chunks_version   ON artifact_chunks(artifact_version_id);
CREATE INDEX idx_chunks_embedding ON artifact_chunks
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- ─────────────────────────────────────────
-- RAG CONVERSATIONS & MESSAGES
-- ─────────────────────────────────────────
CREATE TABLE rag_conversations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID REFERENCES projects(id),
  user_id           UUID REFERENCES users(id),
  scope             TEXT DEFAULT 'all' CHECK (scope IN ('all','datasets','current_stage','single_artifact')),
  scope_artifact_id UUID REFERENCES artifacts(id),
  created_at        TIMESTAMPTZ DEFAULT now(),
  last_activity_at  TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE rag_messages (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id  UUID REFERENCES rag_conversations(id) ON DELETE CASCADE,
  role             TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content          TEXT NOT NULL,
  sources          JSONB DEFAULT '[]',
  created_at       TIMESTAMPTZ DEFAULT now()
);

-- ─────────────────────────────────────────
-- AUDIT PACKAGES
-- ─────────────────────────────────────────
CREATE TABLE audit_packages (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id     UUID REFERENCES projects(id),
  generated_by   UUID REFERENCES users(id),
  status         TEXT DEFAULT 'pending' CHECK (status IN ('pending','processing','ready','failed')),
  include_files  BOOLEAN DEFAULT TRUE,
  file_url       TEXT,
  manifest       JSONB,
  generated_at   TIMESTAMPTZ DEFAULT now(),
  completed_at   TIMESTAMPTZ
);

-- ─────────────────────────────────────────
-- NOTIFICATIONS
-- ─────────────────────────────────────────
CREATE TABLE notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id),
  project_id   UUID REFERENCES projects(id),
  event_id     UUID REFERENCES events(id),
  type         TEXT NOT NULL,
  title        TEXT NOT NULL,
  body         TEXT,
  action_url   TEXT,
  is_read      BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

---

## 4.2 Full API Reference

**Base URL:** `https://api.researchops.app/v1`  
**Auth:** All endpoints require `Authorization: Bearer <jwt>` except `/auth/*`

### Auth
```
POST   /auth/signup                 Body: { email, password, full_name, role, institution }
POST   /auth/login                  Body: { email, password }
POST   /auth/refresh                Body: { refresh_token }
POST   /auth/logout
GET    /users/me
PATCH  /users/me                    Body: { full_name?, avatar_url?, institution? }
GET    /users/:id
PATCH  /users/me/notification-prefs Body: { email_frequency: instant|daily|weekly|off }
```

### Projects
```
POST   /projects
GET    /projects                    Query: ?role=supervisor&archived=false&page=1&limit=20
GET    /projects/:id
PATCH  /projects/:id
POST   /projects/:id/archive
GET    /projects/:id/members
POST   /projects/:id/members        Body: { user_id, role }
PATCH  /projects/:id/members/:userId Body: { role }
DELETE /projects/:id/members/:userId
```

### Stages & Transitions
```
GET    /projects/:id/stages
POST   /projects/:id/stages                          Admin only
POST   /projects/:id/stage-transitions               Body: { to_stage_id, transition_note }
                                                     → 422 with missing_requirements[] if criteria not met
GET    /projects/:id/stage-transitions
GET    /projects/:id/stage-transitions/:rid
POST   /projects/:id/stage-transitions/:rid/approve  Body: { note? }
POST   /projects/:id/stage-transitions/:rid/reject   Body: { note } (required)
```

### Artifacts & Versions
```
POST   /projects/:id/artifacts                Multipart: { file, title, description, artifact_type, stage_id, tags[], is_primary, change_note? }
GET    /projects/:id/artifacts                Query: ?type=dataset&stage_id=...&page=1&limit=50
GET    /artifacts/:id
GET    /artifacts/:id/versions/:v
GET    /artifacts/:id/versions/:v/download    302 → signed Supabase URL (15min expiry)
POST   /artifacts/:id/versions                Multipart: { file, change_note }
PATCH  /artifacts/:id                         Body: { title?, description?, tags?, is_primary? }
POST   /artifacts/:id/link                    Body: { target_artifact_id, relationship }
GET    /artifacts/:id/provenance
GET    /artifacts/:id/versions/:v/rag-status  Returns: { status, chunk_count }
POST   /artifacts/:id/versions/:v/reindex
```

### Reviews & Comments
```
POST   /artifacts/:id/versions/:v/reviews    Body: { overall_comment? }
GET    /artifacts/:id/versions/:v/reviews
GET    /reviews/:id
PATCH  /reviews/:id                          Body: { status, overall_comment? }
POST   /reviews/:id/comments                Body: { text, parent_comment_id? }
POST   /reviews/:id/ai-summary              Returns: { summary, action_items[] }
PATCH  /comments/:id                        Body: { text }  (own comment, within 15 min)
POST   /comments/:id/resolve
POST   /comments/:id/replies               Body: { text }
```

### Timeline & Events
```
GET  /projects/:id/timeline              Query: ?event_type=...&actor_id=...&from=...&to=...&page=1&limit=50
GET  /events/:id
GET  /artifacts/:id/provenance
POST /projects/:id/timeline/verify       Admin only → { valid: true } or { valid: false, broken_at_event_id: "..." }
```

### RAG Q&A
```
POST   /projects/:id/rag/conversations         Body: { scope, scope_artifact_id? }
GET    /projects/:id/rag/conversations
GET    /rag/conversations/:id/messages         Query: ?page=1&limit=50
POST   /rag/conversations/:id/messages         Body: { content }  → SSE streaming
DELETE /rag/conversations/:id
POST   /projects/:id/rag/suggest               Returns: { suggestions: string[] }
```

### Audit Export
```
POST  /projects/:id/audit-export             Body: { include_files: true|false }
GET   /audit-exports/:job_id
GET   /audit-exports/:job_id/download        302 → signed download URL
GET   /projects/:id/audit-exports
```

### Search
```
GET  /search?q=...&type=artifact&project_id=...&stage=...&from=...&to=...&page=1&limit=20
```

### Notifications
```
GET   /notifications                Query: ?is_read=false&page=1&limit=20
PATCH /notifications/:id/read
POST  /notifications/read-all
```

---

## 4.3 RAG Pipeline — Full Implementation

### Ingestion Worker (`rag/ingest.py`)

```python
import hashlib
from langchain.text_splitter import RecursiveCharacterTextSplitter
from openai import AsyncOpenAI
import pandas as pd

CHUNK_SIZE    = 512    # tokens
CHUNK_OVERLAP = 50

async def ingest_artifact_version(version_id: str, file_url: str, mime_type: str):
    content = await download_file(file_url)

    if mime_type == "text/csv":
        text = parse_csv(content)
    elif mime_type == "application/pdf":
        text = parse_pdf(content)
    elif mime_type in ("text/markdown", "text/plain"):
        text = content.decode("utf-8")
    elif "jupyter" in mime_type or file_url.endswith(".ipynb"):
        text = parse_notebook(content)
    elif "word" in mime_type:
        text = parse_docx(content)
    else:
        await mark_unsupported(version_id)
        return

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        length_function=token_count,   # tiktoken
    )
    chunks = splitter.split_text(text)

    client = AsyncOpenAI()
    embeddings = []
    for batch in batched(chunks, 256):
        resp = await client.embeddings.create(
            model="text-embedding-3-small",
            input=batch
        )
        embeddings.extend([e.embedding for e in resp.data])

    await store_chunks(version_id, chunks, embeddings)
    await mark_ready(version_id, chunk_count=len(chunks))


def parse_csv(content: bytes) -> str:
    """Turn CSV rows into readable text blocks for chunking."""
    df = pd.read_csv(BytesIO(content))
    parts = [f"Columns: {', '.join(df.columns.tolist())}"]
    parts.append(f"Total rows: {len(df)}")
    for _, row in df.head(50).iterrows():
        parts.append(" | ".join(f"{k}: {v}" for k, v in row.items()))
    return "\n".join(parts)
```

### Query Handler (`rag/query.py`)

```python
import anthropic

SYSTEM_PROMPT = """You are a research assistant helping researchers understand
their own project artifacts. Answer questions using ONLY the provided context.
For every factual claim you make, cite the source as: [artifact_name vN].
If the answer is not in the context, say clearly: "I couldn't find information
about this in the project artifacts." Never hallucinate."""

async def query(conversation_id, question, project_id, scope="all"):
    client_oai = AsyncOpenAI()
    embed_resp = await client_oai.embeddings.create(
        model="text-embedding-3-small",
        input=question
    )
    q_vector = embed_resp.data[0].embedding

    chunks = await retrieve_chunks(
        project_id=project_id,
        query_vector=q_vector,
        scope=scope,
        top_k=6
    )

    context_parts = []
    for chunk in chunks:
        context_parts.append(
            f"[{chunk.artifact_name} v{chunk.version_number}]:\n{chunk.text_content}"
        )
    context = "\n\n---\n\n".join(context_parts)

    history = await get_recent_messages(conversation_id, limit=6)
    messages = [
        *history,
        {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {question}"}
    ]

    client_claude = anthropic.AsyncAnthropic()
    full_response = ""
    async with client_claude.messages.stream(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=messages
    ) as stream:
        async for text in stream.text_stream:
            full_response += text
            yield {"type": "token", "value": text}

    yield {"type": "sources", "value": format_sources(chunks)}
    yield {"type": "done"}
    await save_message(conversation_id, "user", question, [])
    await save_message(conversation_id, "assistant", full_response, format_sources(chunks))
```

---

## 4.4 Tamper-Evident Event Chain

```python
import hashlib, json

def compute_event_hash(event_type, timestamp, actor_id, details, prev_hash):
    payload = json.dumps({
        "event_type": event_type,
        "timestamp":  timestamp,
        "actor_id":   actor_id,
        "details":    details,
        "prev_hash":  prev_hash or "GENESIS"
    }, sort_keys=True)
    return hashlib.sha256(payload.encode()).hexdigest()

def verify_chain(project_id, events):
    """
    Walk the event chain and verify every hash links correctly.
    Returns { valid: True } or { valid: False, broken_at_event_id: "..." }
    """
    for i, event in enumerate(events):
        prev_hash = events[i-1]["hash"] if i > 0 else None
        expected = compute_event_hash(
            event["event_type"],
            event["timestamp"],
            event["actor_id"],
            event["details"],
            prev_hash
        )
        if expected != event["hash"]:
            return {"valid": False, "broken_at_event_id": event["id"]}
    return {"valid": True}
```

---

## 4.5 Auth Flow

```
Signup:
  POST /auth/signup
    → Supabase creates user
    → API creates users row with role
    → Returns JWT pair

Login:
  POST /auth/login
    → Supabase validates credentials
    → Returns JWT (expires 1hr) + refresh (expires 30d)

Every request:
  Client sends: Authorization: Bearer <access_token>
  FastAPI middleware:
    → Verifies JWT with Supabase public key
    → Extracts user_id + role
    → Injects into request context

Token refresh:
  Client catches 401
  → POST /auth/refresh with refresh_token
  → Gets new access_token
  → Retries original request

Row-level security (Supabase):
  events table: INSERT only (no UPDATE/DELETE) for service_role
  artifact_versions: SELECT requires project membership
  projects: scoped to project_members entries
```

---

## 4.6 Background Job System

```python
# celery_app.py
from celery import Celery
app = Celery("researchops", broker="redis://localhost:6379/0")

@app.task
def ingest_artifact_task(version_id: str, file_url: str, mime_type: str):
    asyncio.run(ingest_artifact_version(version_id, file_url, mime_type))

@app.task
def generate_audit_package_task(export_job_id: str):
    asyncio.run(generate_audit_package(export_job_id))

@app.task
def send_notification_task(user_id: str, notification_data: dict):
    asyncio.run(send_notification(user_id, notification_data))
```

| Job | Trigger | Estimated Duration |
|---|---|---|
| RAG ingestion | Artifact version upload | 5–60s (file size dependent) |
| Audit package generation | `POST /audit-export` | 30s–15min |
| Email notifications | Any relevant event | < 5s |
| Hash chain verification | Admin trigger or nightly cron | < 30s |
| Chunk re-indexing | `POST /reindex` | Same as ingestion |

---

## 4.7 Infrastructure & Deployment

```
Frontend          React + Vite → Firebase Hosting
                  CI: GitHub Actions → firebase deploy

Backend API       FastAPI → Railway (Dockerfile)
                  Auto-deploy on push to main
                  Health check: GET /health

Database          Supabase (managed Postgres + pgvector)
                  Migrations: Alembic
                  Backups: daily, 30-day retention

File Storage      Supabase Storage
                  Bucket: artifacts (private, signed URLs 15min)
                  Bucket: audit-exports (private)

Auth              Supabase Auth (JWT + refresh tokens)

Job Queue         Railway (Celery + Redis container)

AI APIs           OpenAI (embeddings) + Anthropic Claude (generation)
                  Keys in Railway environment variables

Monitoring        Railway built-in + Sentry (error tracking)
```

### Environment Variables
```bash
DATABASE_URL=postgresql+asyncpg://...supabase...
SUPABASE_URL=https://xyz.supabase.co
SUPABASE_SERVICE_KEY=...
SUPABASE_JWT_SECRET=...
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
REDIS_URL=redis://...
STORAGE_BUCKET_ARTIFACTS=artifacts
STORAGE_BUCKET_EXPORTS=audit-exports
ENVIRONMENT=production
```

### Dockerfile
```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
```

### Frontend Folder Structure
```
src/
  components/    (shared UI components)
  features/
    auth/        (login, signup, auth store)
    projects/    (project CRUD, stage tracker)
    artifacts/   (upload, versioning, diff)
    reviews/     (review panel, comments)
    timeline/    (event log, provenance)
    rag/         (chat panel, ingestion status)
    audit/       (export, history)
  pages/         (route-level components)
  lib/
    api.ts       (axios instance + interceptors)
    utils.ts
  stores/        (zustand: auth, active project)
```

### Backend Folder Structure
```
app/
  api/
    auth.py
    projects.py
    artifacts.py
    reviews.py
    timeline.py
    rag.py
    audit.py
    search.py
    notifications.py
  models/        (SQLAlchemy ORM models — one per table)
  schemas/       (Pydantic request/response models)
  services/      (business logic, separate from routes)
    artifact_service.py
    stage_service.py
    event_service.py
    rag_service.py
    audit_service.py
  core/
    config.py    (settings from env)
    security.py  (JWT verify middleware)
    database.py  (async engine, session factory)
  rag/
    ingest.py
    query.py
    parsers.py
  celery_app.py
  main.py
```

---

# 5. Build Roadmap — 4 Sprints / 12 Weeks

## Sprint Overview

| Sprint | Weeks | Theme | Deliverable |
|---|---|---|---|
| Sprint 1 | 1–3 | Foundation + Auth + Projects + Artifacts | Working project with file uploads |
| Sprint 2 | 4–6 | Stages + Reviews + Timeline + Events | Full MVP lifecycle with audit backbone |
| Sprint 3 | 7–9 | Audit Export + Notifications + AI Reviews | Audit-ready product with AI feedback |
| Sprint 4 | 10–12 | RAG Q&A + Search + Diff + Polish | Full product with flagship AI feature |

## Guiding Principles

**Rule 1 — Backend-first, always.** Every UI screen is blocked on a real API. Build the data layer and endpoints first, stub the UI with hardcoded data, then connect.

**Rule 2 — Ship a vertical slice per sprint.** Each sprint produces something end-to-end working. The product is demoable at the end of every sprint.

**Rule 3 — RAG is Sprint 4, not Sprint 1.** It depends on artifacts and versioning being stable. Build it on solid ground.

---

## Sprint 1 — Foundation, Auth, Projects, Artifacts (Weeks 1–3)

### Week 1 — Stack Setup & Database

**Frontend:**
```
□ Add TypeScript to existing React + Vite scaffold
□ Install TailwindCSS + configure tailwind.config.ts
□ Install shadcn/ui — init, add: Button, Input, Card, Badge, Dialog,
  DropdownMenu, Tabs, Avatar, Textarea, Toast
□ Install React Router v6, TanStack Query, Zustand
□ Set up folder structure (see Section 4.7)
□ Set up Axios instance with base URL + auth header injection
□ Configure path aliases: @/ → src/
```

**Backend:**
```
□ Create FastAPI project:
  fastapi, uvicorn, sqlalchemy, alembic, asyncpg,
  python-dotenv, pydantic-settings, python-jose, passlib
□ Set up project structure (see Section 4.7)
□ Configure Supabase project — get URL, SERVICE_KEY, JWT_SECRET
□ Connect FastAPI to Supabase Postgres via asyncpg
□ Set up Alembic — write and run all migrations (see schema in Section 4.1):
    001_create_users.py
    002_create_projects_and_members.py
    003_create_stages_and_transitions.py
    004_create_artifacts_and_versions.py
    005_create_artifact_links.py
    006_create_reviews_and_comments.py
    007_create_events.py
    008_create_rag_tables_and_pgvector.py
    009_create_audit_packages.py
    010_create_notifications.py
□ Write Supabase Row Level Security policies:
    events: INSERT only for service_role
    artifact_versions: SELECT scoped to project members
□ Seed DB: 1 admin, 2 researchers, 1 supervisor, 2 projects, sample artifacts
□ GET /health returns 200
□ Deploy FastAPI to Railway (Dockerfile)
□ Confirm frontend can reach backend (CORS configured)
```

**Milestone:** `GET /health` 200. Migrations clean. Frontend deploys. No features yet.

---

### Week 2 — Auth End-to-End

**Backend:**
```
□ POST /auth/signup → Supabase create + users row
□ POST /auth/login → Supabase validate + JWT pair
□ POST /auth/refresh
□ GET /users/me
□ PATCH /users/me
□ FastAPI JWT middleware: verify every request, inject user context
□ Auth tests: signup, login, protected route returns 401 without token
```

**Frontend:**
```
□ Login page: email + password form, error states, forgot password link
□ Signup page: name, email, password, role select, institution
□ Auth store (Zustand): { user, token, login(), logout(), refresh() }
□ TanStack Query: useMe() hook
□ Route guard: redirect to /login if unauthenticated
□ Token refresh interceptor in Axios (catches 401, refreshes, retries)
□ Basic layout shell: sidebar + content area
□ User avatar + role badge in sidebar bottom
```

---

### Week 3 — Projects & Artifacts

**Backend:**
```
□ POST /projects → creates + default stages + fires event
□ GET /projects (scoped to memberships)
□ GET /projects/:id
□ PATCH /projects/:id
□ POST /projects/:id/archive
□ GET/POST /projects/:id/members
□ GET /projects/:id/stages
□ POST /projects/:id/artifacts (multipart: SHA-256 + Supabase Storage upload)
□ GET /projects/:id/artifacts
□ GET /artifacts/:id
□ GET /artifacts/:id/versions/:v
□ GET /artifacts/:id/versions/:v/download → signed URL redirect
□ POST /artifacts/:id/versions (new version, change_note required from v2)
□ PATCH /artifacts/:id
□ POST /artifacts/:id/link
□ GET /artifacts/:id/provenance
```

**Frontend:**
```
□ Dashboard page: project list + metric cards + action-required panel
□ New project form (multi-step: metadata → members → privacy)
□ Project card component: title, stage badge, last activity, avatars
□ Project overview page: header, abstract, meta-row, stage tracker, artifacts, members
□ Stage tracker component (6-step progress bar)
□ Artifacts tab: list with type badge, version, date
□ Drag-and-drop upload zone (react-dropzone) with progress bar
□ Upload modal: title, description, artifact_type, tags, is_primary
□ Artifact detail page: version history list, download button, hash display
□ "Upload new version" button → modal with change_note field
□ Toast notifications: "Uploaded · AI indexing…"
□ useProjects(), useProject(), useArtifacts(), useArtifact() TanStack Query hooks
```

**Sprint 1 Milestone Demo:**
> Sign up as researcher, create a project, add a supervisor, upload a CSV dataset, upload a draft v1, upload draft v2 with a change note, download v1 and v2, verify hashes match. All data real from Postgres.

---

## Sprint 2 — Stages, Reviews, Timeline, Event Log (Weeks 4–6)

### Week 4 — Stage Transitions

**Backend:**
```
□ Stage entry criteria validator:
    - Count required artifact types for target stage
    - Return 422 with missing_requirements[] if not met
□ POST /projects/:id/stage-transitions
□ GET /projects/:id/stage-transitions
□ GET /projects/:id/stage-transitions/:rid
□ POST /projects/:id/stage-transitions/:rid/approve
    - Advance current_stage_id
    - Lock previous stage artifacts (is_locked = true)
    - Fire stage.transition.approved event
□ POST /projects/:id/stage-transitions/:rid/reject (note required)
    - Fire stage.transition.rejected event
```

**Frontend:**
```
□ Stage transition modal:
    - Current stage → target stage display
    - Criteria checklist (green tick / red X per requirement from API)
    - Transition note field
    - Submit blocked if criteria not met (disabled + tooltip)
□ Supervisor dashboard panel: pending approvals with approve/reject buttons
□ Approve/reject confirmation dialog
□ Stage lock badge on artifacts in locked stages (lock icon)
□ "Pending" state badge on stage tracker while transition request is open
```

---

### Week 5 — Review System

**Backend:**
```
□ POST /artifacts/:id/versions/:v/reviews
□ GET /artifacts/:id/versions/:v/reviews
□ GET /reviews/:id
□ PATCH /reviews/:id (status + overall_comment)
□ POST /reviews/:id/comments (with threading)
□ PATCH /comments/:id (15-min edit window enforced: check created_at)
□ POST /comments/:id/resolve
□ POST /comments/:id/replies
```

**Frontend:**
```
□ Review panel on artifact detail page:
    - "Start review" button (supervisors only — role-gated)
    - Review status badge (in progress / approved / revision requested / rejected)
    - Comment list with thread indentation (2 levels)
    - Reply + resolve buttons per comment
    - Edit button (own comment, within 15 min — check server timestamps)
□ Comment compose box with basic markdown support
□ Resolved comment style: strikethrough + muted
□ Review history: all reviews for all versions visible in chronological order
□ Researcher view: "Review requested" banner with unresolved comment count
```

---

### Week 6 — Timeline, Events & Provenance

**Backend:**
```
□ Audit all mutation endpoints — confirm every one fires an event
□ Implement compute_event_hash() and hash chain linking
□ GET /projects/:id/timeline (paginated, filtered by type/actor/date)
□ GET /events/:id
□ GET /artifacts/:id/provenance
□ POST /projects/:id/timeline/verify (admin)
□ Add event write to every remaining endpoint not yet covered
```

**Frontend:**
```
□ Timeline page:
    - Chronological event list with colored dot indicators
    - Filter chips: All / Uploads / Reviews / Stages
    - Event detail sidebar (click event → shows details_json)
    - Provenance view: click artifact → all touching events
□ Event row: dot color coded by type, event name, description,
  artifact link pill, actor, timestamp, truncated hash
□ Hash verification admin button (admin role only)
□ Stage tracker now reflects real transition history
```

**Sprint 2 Milestone Demo:**
> Upload artifacts, attempt stage transition (blocked — shows missing requirements), upload missing artifact, transition succeeds, supervisor approves via dashboard, reviewer leaves 3 comments (revision requested), researcher uploads v2, supervisor approves v2. Timeline shows every event in order with correct hashes. Run verification — returns `{ valid: true }`.

---

## Sprint 3 — Audit Export, Notifications, AI Review Summaries (Weeks 7–9)

### Week 7 — Audit Export Package

**Backend:**
```
□ Set up Celery + Redis on Railway
□ generate_audit_package_task():
    - Collect all project events, artifacts, reviews, members
    - Download artifact files from Supabase Storage (or pointer-only mode)
    - Build directory structure in temp folder
    - Generate manifest.json with SHA-256 of every file
    - Zip everything
    - Upload ZIP to audit-exports Supabase bucket
    - Update audit_packages: status=ready, file_url, completed_at
□ POST /projects/:id/audit-export
□ GET /audit-exports/:job_id
□ GET /audit-exports/:job_id/download → signed URL
□ GET /projects/:id/audit-exports
```

**Frontend:**
```
□ Export page in project sidebar:
    - "Generate audit package" button
    - Options: include files toggle, description field
    - Progress UI: polling every 3 seconds, animated progress bar
    - Download button appears when status = ready
    - Export history table: date, generated by, status, download link
□ Dashboard metric: "Last exported: N days ago" on project card
```

---

### Week 8 — Smart Notifications

**Backend:**
```
□ Notification write helper: called after each relevant event fires
□ Batch notification writes per event (e.g. upload → notify all supervisors)
□ GET /notifications (paginated, filtered by is_read)
□ PATCH /notifications/:id/read
□ POST /notifications/read-all
□ Email via Resend API: send on key events (upload, review status, transition)
□ PATCH /users/me/notification-prefs (instant/daily/weekly/off)
□ Daily digest cron task (Celery beat): batch unread → single email
```

**Frontend:**
```
□ Notification bell in sidebar with badge count
□ Notification drawer (slide-in panel):
    - List with colored type indicators
    - Direct action button per item (Review now / View artifact / Approve)
    - Mark all read button
    - Link to notification preferences in Settings
□ Settings page: email frequency preference selector
□ Action required panel on dashboard now pulls from notifications API
□ Auto-dismiss read notifications from badge count
```

---

### Week 9 — AI Review Summary + Integration Testing

**Backend:**
```
□ POST /reviews/:id/ai-summary:
    - Collect all unresolved comments for this artifact (all versions)
    - Build prompt: "Summarize by theme, list action items"
    - Call Claude API (non-streaming — simpler)
    - Return { summary: string, action_items: string[] }
□ POST /projects/:id/rag/suggest (suggested questions — prep for Sprint 4):
    - Takes list of artifact names/types
    - Returns 4-5 suggested questions
    - Used when RAG panel first opens
```

**Frontend:**
```
□ "Summarize feedback" button on artifact detail page
□ Summary modal: themed sections + action item list
□ Stage-level summary: "What's outstanding for stage transition?" button
□ End-to-end test all Sprint 1–3 flows
□ Fix bugs found during integration testing
□ Performance check: timeline on 1,000+ events < 1s
□ Role enforcement audit: researcher → supervisor-only endpoints → all 403
□ Responsive testing: all screens at tablet + mobile
```

**Sprint 3 Milestone Demo:**
> Complete full project lifecycle: create → upload → review cycle → stage transitions → supervisor approve. Generate audit export → download ZIP → verify manifest hashes match files. Click "Summarize feedback" → AI groups comments by theme with action items. Notifications fire correctly for every event.

---

## Sprint 4 — RAG Q&A, Semantic Search, Diff, Polish (Weeks 10–12)

### Week 10 — RAG Ingestion Pipeline

**Backend:**
```
□ Install: langchain, openai, tiktoken, pandas,
           pdfplumber, python-docx, nbformat
□ Implement all parsers (rag/parsers.py):
    parse_csv()      → columns header + top-50 rows as text
    parse_pdf()      → pdfplumber paragraph extraction
    parse_docx()     → python-docx paragraph extraction
    parse_notebook() → cell source extraction from .ipynb
    parse_markdown() → plain text passthrough
□ RecursiveCharacterTextSplitter (512 tokens, 50 overlap, tiktoken)
□ OpenAI embedding calls: batched at 256 per call
□ store_chunks(): bulk INSERT into artifact_chunks with pgvector embeddings
□ mark_ready() / mark_failed() / mark_indexing() status helpers
□ Full ingest_artifact_version() Celery task wired end-to-end
□ Hook into artifact version upload: queue ingest task after file saved
□ GET /artifacts/:id/versions/:v/rag-status
□ POST /artifacts/:id/versions/:v/reindex
□ Unit tests: each parser with sample file → correct text output
□ Integration test: upload CSV → wait → chunk count > 0 in DB
```

**Frontend:**
```
□ RAG status badge on artifact list: "Indexing…" spinner → "AI ready" teal pill
□ Toast update chain: "Uploaded" → "AI indexing…" → "Ready for Q&A"
□ Reindex button on artifact detail (for failed ingestions)
□ "Ask AI" button in project sidebar (purple, visually distinct from nav)
□ RAG panel skeleton: renders but shows "AI indexing in progress…" state
```

---

### Week 11 — RAG Query Pipeline & Chat UI

**Backend:**
```
□ retrieve_chunks():
    - Embed query
    - Cosine similarity search via pgvector
    - Filter by project_id + scope (all/datasets/current_stage/single_artifact)
    - Return top-6 chunks with artifact metadata
□ POST /projects/:id/rag/conversations
□ GET /rag/conversations/:id/messages
□ POST /rag/conversations/:id/messages (SSE streaming):
    - Full pipeline: embed → retrieve → context → Claude stream → sources → done
    - Rate limit: 30/hour per user (Redis counter)
    - Save both messages to DB after stream completes
□ DELETE /rag/conversations/:id
□ POST /projects/:id/rag/suggest
□ Validate: question about CSV column names → correct answer
□ Validate: question about absent content → "not found" response (no hallucination)
```

**Frontend:**
```
□ Full RAG side panel component:
    - Slide-in from right, persists while browsing project
    - Scope selector chips (All artifacts / Datasets only / Current stage)
    - Message list: user bubbles (purple, right-aligned) + assistant (secondary, left)
    - Source cards per assistant message: artifact name + version + snippet (purple border)
    - Source card click → navigate to that artifact's detail page
    - Streaming display: tokens append character by character
    - Suggested question pills (from /rag/suggest API)
    - "New conversation" / clear button
    - Conversation persistence: reload page → last conversation restored
□ Rate limit display: "30 queries per hour · X remaining"
□ Empty state: "No artifacts indexed yet" with upload prompt
□ Error state: "AI service unavailable" graceful fallback
□ Mobile: RAG panel becomes full-screen bottom sheet at < 768px
```

---

### Week 12 — Semantic Search, Diff Viewer & Final Polish

**Backend:**
```
□ GET /search:
    - Embed query (OpenAI)
    - Cosine search on artifact_chunks
    - Keyword match on project/artifact titles
    - Merge and rank results
    - Return grouped: { artifacts, events, projects }
    - Target: < 2s response time
□ Diff API for text files:
    - GET /artifacts/:id/versions/diff?v1=1&v2=3
    - diff-match-patch library for .md and .txt
    - CSV diff: compare columns and row counts
```

**Frontend:**
```
□ Cmd+K global search palette (cmdk library):
    - Opens floating palette
    - Debounced query (300ms)
    - Results grouped: Projects / Artifacts / Events
    - Each result: name, project, matched snippet
    - Keyboard nav (arrow keys + Enter)
□ Version diff viewer:
    - "View diff" button on artifact detail page
    - Version selector dropdowns (v1 vs v3)
    - Line diff rendered with green additions + red deletions
    - CSV diff view: column/row summary table
□ Final accessibility pass: keyboard navigation, focus management, ARIA labels
□ Final responsive pass: all screens at 768px, 1024px, 1280px
□ Lighthouse audit: target score > 85
□ Performance: bundle size check, lazy load route chunks
□ Error boundaries around all major feature areas
□ Write README.md: setup instructions, env vars, deployment steps
□ Record final product demo
```

**Sprint 4 Milestone Demo:**
> Open a project, click "Ask AI", ask "What are the column names in my main dataset?" → streaming answer with source citation. Ask "What did the supervisor say about missing values?" → pulls from review comments with citation. Use Cmd+K to search "participant responses" → finds CSV by semantic similarity. Open artifact diff view → side-by-side colored diff between v1 and v3.

---

## 5.1 Complete Timeline at a Glance

```
Week  1: Stack setup + all DB migrations + Railway deploy
Week  2: Auth (signup/login/JWT) + route guards + auth store
Week  3: Projects CRUD + artifact upload + versioning + UI
──────── Sprint 1 complete: working project with file uploads
Week  4: Stage transitions + criteria enforcement + supervisor approvals
Week  5: Review system + threaded comments + version-pinned reviews
Week  6: Timeline + event log + hash chain + provenance
──────── Sprint 2 complete: full MVP lifecycle with audit backbone
Week  7: Audit export (Celery job + ZIP + manifest + download)
Week  8: Notifications (in-app bell + email via Resend + prefs)
Week  9: AI review summaries + integration testing + bug fixes
──────── Sprint 3 complete: audit-ready product with AI feedback
Week 10: RAG ingestion (parsers + chunking + embeddings + pgvector)
Week 11: RAG query pipeline + SSE streaming + full chat UI
Week 12: Semantic search + version diff + accessibility + polish
──────── Sprint 4 complete: full product shipped
```

---

## 5.2 Effort Estimates by Feature

| Feature | Estimated Effort | Sprint |
|---|---|---|
| Stack setup + migrations | 1 week | Sprint 1 |
| Auth (full end-to-end) | 1 week | Sprint 1 |
| Projects + artifacts + versioning | 1 week | Sprint 1 |
| Stage transitions + enforcement | 3 days | Sprint 2 |
| Review system + comments | 4 days | Sprint 2 |
| Timeline + hash chain | 3 days | Sprint 2 |
| Audit export (async job) | 4 days | Sprint 3 |
| Notifications | 3 days | Sprint 3 |
| AI review summaries | 2 days | Sprint 3 |
| Integration testing + bugs | 3 days | Sprint 3 |
| RAG ingestion pipeline | 4 days | Sprint 4 |
| RAG chat UI + streaming | 4 days | Sprint 4 |
| Semantic search | 3 days | Sprint 4 |
| Version diff viewer | 2 days | Sprint 4 |
| Final polish + accessibility | 3 days | Sprint 4 |

---

## 5.3 Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Auth bugs cascade downstream | High | High | Test auth thoroughly in Week 2 before building anything else |
| Supabase Storage bucket policies block uploads | Medium | High | Test file upload + signed URL in Week 3 before other features depend on it |
| PDF/DOCX parsing quality is poor | Medium | Medium | Evaluate pdfplumber on real research PDFs in Week 10; fallback to raw text extraction |
| Embedding costs spike at scale | Low | Medium | Rate limit ingestion jobs; add file size cap (50MB); monitor OpenAI spend weekly |
| SSE streaming unreliable on Railway | Medium | Medium | Test SSE specifically in Week 11; fallback to polling if needed |
| Hash chain implementation bugs | Low | High | Write dedicated unit tests for verify_chain() in Week 6; test tamper detection explicitly |
| Scope creep in Sprint 4 | High | Medium | Freeze feature scope at Week 9. Sprint 4 is implementation only, no new features |

---

## 5.4 What to Cut If Behind Schedule

Cut in this order (lowest user value first):

1. **Version diff viewer** — useful but not blocking for MVP audit use case
2. **AI review summary** — high value but not in the critical path
3. **Semantic search** — keyword search on titles is acceptable for early users
4. **Audit export with files** — metadata-only export still satisfies core requirement
5. **Email notifications** — in-app only is fine for early adopters; email can come post-launch

**Never cut:**
- Auth and role enforcement
- Artifact versioning and SHA-256 integrity
- Event log and hash chain
- Stage transitions and enforcement
- RAG Q&A (this is the flagship differentiating feature)

---

## 5.5 Post-Launch Phase 3 Features (Backlog)

These features are explicitly out of scope for the 12-week build but represent the natural next evolution:

| Feature | Description |
|---|---|
| Policy Engine | Admins define required artifacts per stage. System auto-blocks transitions and sends reminders. |
| External Connectors | Google Drive, GitHub, OSF integration. Import file references as artifact pointers. Webhook-driven version sync. |
| Citation Graph | Visual network of artifact-to-artifact references. Force-directed graph showing provenance chains. |
| Institutional Audit Suite | Bulk audit across all institution projects. Compliance scoring. Institution-wide export report. |
| Public Paper Discovery | Opt-in public project pages. Makes research outputs discoverable — the "GitHub profile" for researchers. |
| Version Comment Inline | Inline comments at specific line numbers in draft artifacts (like GitHub PR comments). |
| Multi-institution Support | Projects spanning multiple institutions with cross-institutional supervisor roles. |

---

*ResearchOps Hub PRD v2.0 — Generated March 2026*  
*All sections: Overview, Features, UI/UX, Backend, Roadmap*
