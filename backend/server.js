require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/projects'));
app.use('/api', require('./routes/stages'));
app.use('/api', require('./routes/artifacts'));
app.use('/api', require('./routes/reviews'));
app.use('/api', require('./routes/timeline'));
app.use('/api', require('./routes/notifications'));
app.use('/api', require('./routes/audit'));
app.use('/api', require('./routes/workspace'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

const db = require('./database');
const cron = require('node-cron');

// Run every day at 9 AM: check for stale reviews and stagnant stages
cron.schedule('0 9 * * *', () => {
  console.log('[CRON] Running stale check...');

  // 1. Stale review check: in_progress reviews older than 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const staleReviews = db.prepare(`
    SELECT r.*, av.artifact_id, a.project_id, a.title as artifact_title,
           a.uploader_id, r.reviewer_id
    FROM reviews r
    JOIN artifact_versions av ON r.artifact_version_id = av.id
    JOIN artifacts a ON av.artifact_id = a.id
    WHERE r.status = 'in_progress' AND r.created_at < ?
  `).all(sevenDaysAgo);

  for (const review of staleReviews) {
    // Notify the supervisor (reviewer)
    db.prepare(`
      INSERT INTO notifications (id, user_id, project_id, type, title, body, created_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(
      require('uuid').v4(),
      review.reviewer_id,
      review.project_id,
      'stale_review',
      'Review Overdue',
      `Your review of "${review.artifact_title}" has been in progress for more than 7 days.`
    );
    // Also notify the researcher (artifact uploader)
    if (review.uploader_id !== review.reviewer_id) {
      db.prepare(`
        INSERT INTO notifications (id, user_id, project_id, type, title, body, created_at)
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      `).run(
        require('uuid').v4(),
        review.uploader_id,
        review.project_id,
        'stale_review',
        'Review Overdue',
        `The review of your artifact "${review.artifact_title}" has been pending for more than 7 days.`
      );
    }
  }

  // 2. Stage stagnation check: current stage hasn't changed in 14 days
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
  const stagnantProjects = db.prepare(`
    SELECT p.*, u.id as pi_id
    FROM projects p
    JOIN users u ON p.pi_id = u.id
    WHERE p.is_archived = 0
    AND NOT EXISTS (
      SELECT 1 FROM stage_transitions st
      WHERE st.project_id = p.id
      AND st.status = 'approved'
      AND st.resolved_at > ?
    )
    AND (
      SELECT COUNT(*) FROM events e WHERE e.project_id = p.id AND e.timestamp > ?
    ) = 0
  `).all(fourteenDaysAgo, fourteenDaysAgo);

  for (const project of stagnantProjects) {
    db.prepare(`
      INSERT INTO notifications (id, user_id, project_id, type, title, body, created_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(
      require('uuid').v4(),
      project.pi_id,
      project.id,
      'stage_stagnation',
      'Project Needs Attention',
      `Your project "${project.title}" has had no activity for more than 14 days.`
    );
  }

  if (staleReviews.length > 0 || stagnantProjects.length > 0) {
    console.log(`[CRON] Sent ${staleReviews.length * 2} stale review notifications, ${stagnantProjects.length} stagnation alerts`);
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`ResearchOps API running on http://localhost:${PORT}`));
