const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireAuth } = require('../middleware/auth');
const { writeEvent } = require('../utils/events');

// Get Workspace Content
router.get('/projects/:id/workspace', requireAuth, (req, res) => {
  const { id } = req.params;
  const member = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(id, req.user.id);
  if (!member && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }

  let workspace = db.prepare('SELECT * FROM workspaces WHERE project_id = ?').get(id);
  if (!workspace) {
    workspace = { project_id: id, content: '', template_style: 'ieee' };
  }

  res.json(workspace);
});

// Update Workspace Content
router.put('/projects/:id/workspace', requireAuth, (req, res) => {
  const { id } = req.params;
  const { content, template_style } = req.body;

  const member = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(id, req.user.id);
  if (!member || (member.role === 'supervisor' && req.user.role !== 'admin')) {
    return res.status(403).json({ error: 'Supervisors cannot modify workspace document content' });
  }

  const existing = db.prepare('SELECT * FROM workspaces WHERE project_id = ?').get(id);
  
  if (existing) {
    db.prepare('UPDATE workspaces SET content = ?, template_style = ?, updated_at = datetime("now") WHERE project_id = ?')
      .run(content, template_style || existing.template_style, id);
  } else {
    db.prepare('INSERT INTO workspaces (project_id, content, template_style) VALUES (?, ?, ?)')
      .run(id, content, template_style || 'ieee');
  }

  // Do not log every single keystroke. Limit logging if necessary, or just skip timeline log for autosaves to save DB bloat.
  // We will skip `writeEvent` here to keep the demo clean from hundreds of "workspace updated" events.

  res.json({ success: true });
});

// Get Workspace Comments
router.get('/projects/:id/workspace/comments', requireAuth, (req, res) => {
  const { id } = req.params;
  const member = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(id, req.user.id);
  if (!member && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const comments = db.prepare(`
    SELECT c.*, u.full_name as author_name
    FROM workspace_comments c
    JOIN users u ON c.author_id = u.id
    WHERE c.project_id = ?
    ORDER BY c.created_at DESC
  `).all(id);

  res.json(comments);
});

// Post Workspace Comment (Supervisor primarily, but anyone can comment logically)
router.post('/projects/:id/workspace/comments', requireAuth, (req, res) => {
  const { id } = req.params;
  const { selected_text, comment } = req.body;

  if (!comment || comment.trim() === '') return res.status(400).json({ error: 'Comment required' });

  const member = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(id, req.user.id);
  if (!member && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const commentId = uuidv4();
  db.prepare(`
    INSERT INTO workspace_comments (id, project_id, author_id, selected_text, comment)
    VALUES (?, ?, ?, ?, ?)
  `).run(commentId, id, req.user.id, selected_text, comment);

  writeEvent(db, {
    projectId: id,
    actorId: req.user.id,
    eventType: 'workspace.commented',
    details: { comment_id: commentId, selected_text }
  });

  const newComment = db.prepare(`
    SELECT c.*, u.full_name as author_name FROM workspace_comments c
    JOIN users u ON c.author_id = u.id WHERE c.id = ?
  `).get(commentId);

  res.json(newComment);
});

module.exports = router;
