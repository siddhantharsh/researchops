const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireAuth } = require('../middleware/auth');

router.post('/signup', (req, res) => {
  const { email, password, full_name, institution } = req.body;
  if (!full_name || full_name.trim().length < 2) {
    return res.status(400).json({ error: 'Full name is required (min 2 characters)' });
  }
  if (/\d/.test(full_name)) {
    return res.status(400).json({ error: 'Name should not contain numbers' });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) return res.status(400).json({ error: 'Email already in use' });

    const id = uuidv4();
    const hash = bcrypt.hashSync(password, 4);
    db.prepare('INSERT INTO users (id, email, password_hash, full_name, institution) VALUES (?, ?, ?, ?, ?)')
      .run(id, email, hash, full_name.trim(), institution || null);
    
    const user = { id, email, full_name: full_name.trim(), institution };
    const token = jwt.sign({ userId: id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.json({ token, user });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  try {
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const safeUser = { id: user.id, email: user.email, full_name: user.full_name, institution: user.institution };
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
    res.json({ token, user: safeUser });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

router.get('/stats', requireAuth, (req, res) => {
  const userProjects = db.prepare(`
    SELECT p.id FROM projects p
    JOIN project_members pm ON p.id = pm.project_id
    WHERE pm.user_id = ? AND p.is_archived = 0
  `).all(req.user.id).map(r => r.id);

  if (userProjects.length === 0) {
    return res.json({ active_projects: 0, pending_reviews: 0, total_artifacts: 0, audit_compliance: 100 });
  }

  const placeholders = userProjects.map(() => '?').join(',');
  const activeProjects = userProjects.length;

  const pendingReviews = db.prepare(`
    SELECT COUNT(*) as count FROM reviews r
    JOIN artifact_versions av ON r.artifact_version_id = av.id
    JOIN artifacts a ON av.artifact_id = a.id
    WHERE a.project_id IN (${placeholders}) AND r.status = 'in_progress'
  `).get(...userProjects).count;

  const totalArtifacts = db.prepare(`
    SELECT COUNT(*) as count FROM artifacts WHERE project_id IN (${placeholders})
  `).get(...userProjects).count;

  const totalReviews = db.prepare(`
    SELECT COUNT(*) as count FROM reviews r
    JOIN artifact_versions av ON r.artifact_version_id = av.id
    JOIN artifacts a ON av.artifact_id = a.id
    WHERE a.project_id IN (${placeholders})
  `).get(...userProjects).count;

  const approvedReviews = db.prepare(`
    SELECT COUNT(*) as count FROM reviews r
    JOIN artifact_versions av ON r.artifact_version_id = av.id
    JOIN artifacts a ON av.artifact_id = a.id
    WHERE a.project_id IN (${placeholders}) AND r.status = 'approved'
  `).get(...userProjects).count;

  const auditCompliance = totalReviews === 0 ? 100 : Math.round((approvedReviews / totalReviews) * 100);

  res.json({ active_projects: activeProjects, pending_reviews: pendingReviews, total_artifacts: totalArtifacts, audit_compliance: auditCompliance });
});

module.exports = router;
