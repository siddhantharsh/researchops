const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');

const exportsDir = path.join(__dirname, 'exports');
if (!fs.existsSync(exportsDir)) fs.mkdirSync(exportsDir, { recursive: true });

const dbPath = path.join(__dirname, 'researchops.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

// 1. Initial Tables
db.exec(`
-- USERS (no global role — roles are project-scoped)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  institution TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- PROJECTS
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  abstract TEXT NOT NULL,
  research_type TEXT DEFAULT 'empirical',
  pi_id TEXT REFERENCES users(id),
  institution TEXT,
  funding_source TEXT,
  start_date TEXT,
  expected_end_date TEXT,
  privacy_level TEXT DEFAULT 'private',
  current_stage_id TEXT,
  tags TEXT DEFAULT '[]',
  is_archived INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- PROJECT MEMBERS (roles are project-scoped: researcher, collaborator, supervisor)
CREATE TABLE IF NOT EXISTS project_members (
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN ('researcher','collaborator','supervisor')),
  joined_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (project_id, user_id)
);

-- STAGES
CREATE TABLE IF NOT EXISTS stages (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL,
  description TEXT,
  required_artifact_types TEXT DEFAULT '[]',
  lock_on_approval INTEGER DEFAULT 1,
  is_locked INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- STAGE TRANSITIONS
CREATE TABLE IF NOT EXISTS stage_transitions (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  from_stage_id TEXT REFERENCES stages(id),
  to_stage_id TEXT REFERENCES stages(id),
  requested_by TEXT REFERENCES users(id),
  requested_at TEXT DEFAULT (datetime('now')),
  transition_note TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  supervisor_note TEXT,
  resolved_by TEXT REFERENCES users(id),
  resolved_at TEXT
);

-- ARTIFACTS
CREATE TABLE IF NOT EXISTS artifacts (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  uploader_id TEXT REFERENCES users(id),
  stage_id TEXT REFERENCES stages(id),
  artifact_type TEXT NOT NULL CHECK(artifact_type IN ('dataset','code','draft','image','log','presentation','other')),
  title TEXT NOT NULL,
  description TEXT,
  tags TEXT DEFAULT '[]',
  is_primary INTEGER DEFAULT 0,
  is_locked INTEGER DEFAULT 0,
  current_version INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- ARTIFACT VERSIONS (immutable)
CREATE TABLE IF NOT EXISTS artifact_versions (
  id TEXT PRIMARY KEY,
  artifact_id TEXT REFERENCES artifacts(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_hash TEXT NOT NULL,
  size_bytes INTEGER,
  mime_type TEXT,
  change_note TEXT,
  uploaded_by TEXT REFERENCES users(id),
  uploaded_at TEXT DEFAULT (datetime('now')),
  UNIQUE(artifact_id, version_number)
);

-- REVIEWS
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  artifact_version_id TEXT REFERENCES artifact_versions(id),
  reviewer_id TEXT REFERENCES users(id),
  status TEXT DEFAULT 'in_progress' CHECK(status IN ('in_progress','approved','rejected','revision_requested')),
  overall_comment TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- REVIEW COMMENTS (threaded, max 2 levels)
CREATE TABLE IF NOT EXISTS review_comments (
  id TEXT PRIMARY KEY,
  review_id TEXT REFERENCES reviews(id) ON DELETE CASCADE,
  author_id TEXT REFERENCES users(id),
  parent_comment_id TEXT REFERENCES review_comments(id),
  text TEXT NOT NULL,
  is_resolved INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  edited_at TEXT
);

-- EVENTS (append-only, hash-chained)
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  actor_id TEXT REFERENCES users(id),
  event_type TEXT NOT NULL,
  details TEXT DEFAULT '{}',
  timestamp TEXT DEFAULT (datetime('now')),
  prev_hash TEXT,
  hash TEXT NOT NULL
);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  project_id TEXT REFERENCES projects(id),
  event_id TEXT REFERENCES events(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  action_url TEXT,
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

-- AUDIT PACKAGES
CREATE TABLE IF NOT EXISTS audit_packages (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  generated_by TEXT REFERENCES users(id),
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending','processing','ready','failed')),
  include_files INTEGER DEFAULT 1,
  file_path TEXT,
  manifest TEXT,
  error_message TEXT,
  generated_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT
);

-- WORKSPACES
CREATE TABLE IF NOT EXISTS workspaces (
  project_id TEXT PRIMARY KEY REFERENCES projects(id),
  content TEXT,
  template_style TEXT DEFAULT 'ieee',
  updated_at TEXT DEFAULT (datetime('now'))
);

-- WORKSPACE COMMENTS
CREATE TABLE IF NOT EXISTS workspace_comments (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  author_id TEXT REFERENCES users(id),
  selected_text TEXT,
  comment TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// 2. Seed Demo Data
const seedData = () => {
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count > 0) return;

  console.log("Seeding initial database...");
  const insertUser = db.prepare('INSERT INTO users (id, email, password_hash, full_name, institution) VALUES (?, ?, ?, ?, ?)');
  
  const hash = bcrypt.hashSync('demo1234', 4);
  const researcherId = uuidv4();
  const supervisorId = uuidv4();
  const collaboratorId = uuidv4();

  insertUser.run(researcherId, 'researcher@demo.com', hash, 'Alex Researcher', 'Demo University');
  insertUser.run(supervisorId, 'supervisor@demo.com', hash, 'Dr. Sarah Chen', 'Demo University');
  insertUser.run(collaboratorId, 'collaborator@demo.com', hash, 'Mark Collaborator', 'Demo University');

  // Create event logging utility temporarily inside seed context
  const crypto = require('crypto');
  function createSeedEvent(projectId, actorId, eventType, details) {
    const lastEvent = db.prepare('SELECT hash FROM events WHERE project_id = ? ORDER BY timestamp DESC, rowid DESC LIMIT 1').get(projectId);
    const prevHash = lastEvent ? lastEvent.hash : null;
    const timestamp = new Date().toISOString();
    const id = uuidv4();
    const detailsStr = typeof details === 'string' ? details : JSON.stringify(details);
    const payload = JSON.stringify({ event_type: eventType, timestamp, actor_id: actorId, details: detailsStr, prev_hash: prevHash || 'GENESIS' });
    const eventHash = crypto.createHash('sha256').update(payload).digest('hex');
    db.prepare('INSERT INTO events (id, project_id, actor_id, event_type, details, timestamp, prev_hash, hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, projectId, actorId, eventType, detailsStr, timestamp, prevHash, eventHash);
    return id;
  }

  const insertProject = db.prepare('INSERT INTO projects (id, title, abstract, research_type, pi_id, current_stage_id) VALUES (?, ?, ?, ?, ?, ?)');
  const insertMember = db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)');
  const insertStage = db.prepare('INSERT INTO stages (id, project_id, name, order_index, required_artifact_types) VALUES (?, ?, ?, ?, ?)');

  const stagesData = [
    { name: 'Proposal', order: 1, req: '[]' },
    { name: 'Data Collection', order: 2, req: '["dataset","log"]' },
    { name: 'Analysis', order: 3, req: '["code"]' },
    { name: 'Draft Writing', order: 4, req: '["draft"]' },
    { name: 'Supervisor Review', order: 5, req: '[]' },
    { name: 'Submission', order: 6, req: '[]' }
  ];

  // Demo Project 1
  const p1Id = uuidv4();
  const s1Ids = stagesData.map(() => uuidv4());
  insertProject.run(p1Id, 'ML in Healthcare Diagnostics', 'A study on machine learning efficacy in early diagnostics using patient data from three hospital networks. This research explores ensemble methods for early detection of cardiovascular anomalies.', 'empirical', researcherId, s1Ids[0]);
  insertMember.run(p1Id, researcherId, 'researcher');
  insertMember.run(p1Id, supervisorId, 'supervisor');
  createSeedEvent(p1Id, researcherId, 'project.created', { title: 'ML in Healthcare Diagnostics' });
  
  stagesData.forEach((s, idx) => insertStage.run(s1Ids[idx], p1Id, s.name, s.order, s.req));

  // Demo Project 2
  const p2Id = uuidv4();
  const s2Ids = stagesData.map(() => uuidv4());
  insertProject.run(p2Id, 'Climate Change Policy Survey', 'Survey tracking policy awareness over 5 years across 12 countries in Southeast Asia. The study analyzes correlation between media exposure and policy understanding.', 'empirical', researcherId, s2Ids[0]);
  insertMember.run(p2Id, researcherId, 'researcher');
  insertMember.run(p2Id, supervisorId, 'supervisor');
  createSeedEvent(p2Id, researcherId, 'project.created', { title: 'Climate Change Policy Survey' });
  
  stagesData.forEach((s, idx) => insertStage.run(s2Ids[idx], p2Id, s.name, s.order, s.req));
};

seedData();

module.exports = db;
