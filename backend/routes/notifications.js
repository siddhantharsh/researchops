const express = require('express');
const router = express.Router();
const db = require('../database');
const { requireAuth } = require('../middleware/auth');

router.get('/notifications/unread-count', requireAuth, (req, res) => {
  const result = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id);
  res.json({ count: result.count });
});

router.get('/notifications', requireAuth, (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  let q = 'SELECT * FROM notifications WHERE user_id = ?';
  const args = [req.user.id];
  if (req.query.is_read === 'false') {
    q += ' AND is_read = 0';
  }
  q += ' ORDER BY created_at DESC LIMIT ?';
  args.push(limit);
  
  const notifications = db.prepare(q).all(...args);
  res.json(notifications);
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  const { id } = req.params;
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(id, req.user.id);
  res.json({ success: true });
});

router.post('/notifications/read-all', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
  res.json({ success: true });
});

module.exports = router;
