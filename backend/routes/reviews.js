const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireAuth, getProjectRole } = require('../middleware/auth');
const { writeEvent } = require('../utils/events');

router.post('/artifacts/:artifactId/versions/:v/reviews', requireAuth, (req, res) => {
  const { artifactId, v } = req.params;
  const { overall_comment } = req.body;
  const version = db.prepare('SELECT id, uploaded_by FROM artifact_versions WHERE artifact_id = ? AND version_number = ?').get(artifactId, v);
  if (!version) return res.status(404).json({ error: 'Version not found' });

  const artifact = db.prepare('SELECT project_id FROM artifacts WHERE id = ?').get(artifactId);
  const myRole = getProjectRole(req.user.id, artifact.project_id);
  if (myRole !== 'supervisor') return res.status(403).json({ error: 'Only supervisors can start reviews' });

  const reviewId = uuidv4();
  db.transaction(() => {
    db.prepare('INSERT INTO reviews (id, artifact_version_id, reviewer_id, overall_comment) VALUES (?, ?, ?, ?)').run(reviewId, version.id, req.user.id, overall_comment || null);
    const eventId = writeEvent(db, { projectId: artifact.project_id, actorId: req.user.id, eventType: 'review.started', details: { review_id: reviewId, version: v } });
    db.prepare('INSERT INTO notifications (id, user_id, project_id, event_id, type, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uuidv4(), version.uploaded_by, artifact.project_id, eventId, 'system', 'Review Started', `A new review was started on your artifact.`);
  })();
  
  res.json({ id: reviewId });
});

router.get('/artifacts/:artifactId/versions/:v/reviews', requireAuth, (req, res) => {
  const { artifactId, v } = req.params;
  const version = db.prepare('SELECT id FROM artifact_versions WHERE artifact_id = ? AND version_number = ?').get(artifactId, v);
  if (!version) return res.status(404).json({ error: 'Version not found' });
  
  const reviews = db.prepare(`SELECT r.*, u.full_name as reviewer_name FROM reviews r JOIN users u ON r.reviewer_id = u.id WHERE r.artifact_version_id = ?`).all(version.id);
  res.json(reviews);
});

router.get('/reviews/:id', requireAuth, (req, res) => {
  const review = db.prepare('SELECT r.*, a.project_id, u.full_name as reviewer_name FROM reviews r JOIN artifact_versions av ON r.artifact_version_id = av.id JOIN artifacts a ON av.artifact_id = a.id JOIN users u ON r.reviewer_id = u.id WHERE r.id = ?').get(req.params.id);
  if (!review) return res.status(404).json({ error: 'Not found' });
  
  const rawComments = db.prepare('SELECT c.*, u.full_name as author_name FROM review_comments c JOIN users u ON c.author_id = u.id WHERE c.review_id = ? ORDER BY c.created_at ASC').all(req.params.id);
  
  const commentsMap = {};
  const topLevel = [];
  rawComments.forEach(c => {
    c.replies = [];
    commentsMap[c.id] = c;
    if (c.parent_comment_id) {
       if (commentsMap[c.parent_comment_id]) {
           commentsMap[c.parent_comment_id].replies.push(c);
       }
    } else {
       topLevel.push(c);
    }
  });

  res.json({ ...review, comments: topLevel });
});

router.patch('/reviews/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const { status, overall_comment } = req.body;
  
  const review = db.prepare('SELECT r.*, av.uploaded_by, a.project_id FROM reviews r JOIN artifact_versions av ON r.artifact_version_id = av.id JOIN artifacts a ON av.artifact_id = a.id WHERE r.id = ?').get(id);
  if (!review) return res.status(404).json({ error: 'Not found' });
  if (review.reviewer_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
  if (['approved', 'rejected', 'revision_requested'].includes(review.status)) return res.status(400).json({ error: 'Review is finalized and cannot be changed' });

  db.transaction(() => {
    db.prepare('UPDATE reviews SET status = ?, overall_comment = IFNULL(?, overall_comment), updated_at = datetime("now") WHERE id = ?').run(status, overall_comment, id);
    const eventType = status === 'approved' ? 'review.approved' : (status === 'rejected' ? 'review.rejected' : 'review.revision_requested');
    const eventId = writeEvent(db, { projectId: review.project_id, actorId: req.user.id, eventType, details: { review_id: id } });
    db.prepare('INSERT INTO notifications (id, user_id, project_id, event_id, type, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uuidv4(), review.uploaded_by, review.project_id, eventId, 'system', `Review ${status}`, `Review status changed to ${status}`);
  })();

  res.json({ success: true });
});

router.post('/reviews/:id/comments', requireAuth, (req, res) => {
  const { id } = req.params;
  const { text, parent_comment_id } = req.body;
  const review = db.prepare('SELECT r.id, a.project_id FROM reviews r JOIN artifact_versions av ON r.artifact_version_id = av.id JOIN artifacts a ON av.artifact_id = a.id WHERE r.id = ?').get(id);
  if (!review) return res.status(404).json({ error: 'Not found' });
  
  const cid = uuidv4();
  db.transaction(() => {
    db.prepare('INSERT INTO review_comments (id, review_id, author_id, parent_comment_id, text) VALUES (?, ?, ?, ?, ?)').run(cid, id, req.user.id, parent_comment_id || null, text);
    writeEvent(db, { projectId: review.project_id, actorId: req.user.id, eventType: 'comment.added', details: { review_id: id, comment_id: cid } });
  })();
  res.json({ id: cid });
});

router.patch('/comments/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const { text } = req.body;
  const comment = db.prepare('SELECT author_id, created_at FROM review_comments WHERE id = ?').get(id);
  if (!comment) return res.status(404).json({ error: 'Not found' });
  if (comment.author_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
  
  const created = new Date(comment.created_at);
  const now = new Date();
  if ((now - created) > 15 * 60 * 1000) return res.status(403).json({ error: 'Edit window expired' });
  
  db.prepare('UPDATE review_comments SET text = ?, edited_at = datetime("now") WHERE id = ?').run(text, id);
  res.json({ success: true });
});

router.post('/comments/:id/resolve', requireAuth, (req, res) => {
  const { id } = req.params;
  const comment = db.prepare('SELECT c.review_id, av.uploaded_by, r.reviewer_id, a.project_id FROM review_comments c JOIN reviews r ON c.review_id = r.id JOIN artifact_versions av ON r.artifact_version_id = av.id JOIN artifacts a ON av.artifact_id = a.id WHERE c.id = ?').get(id);
  
  if (!comment) return res.status(404).json({ error: 'Not found' });
  if (req.user.id !== comment.uploaded_by && req.user.id !== comment.reviewer_id) return res.status(403).json({ error: 'Access denied' });

  db.transaction(() => {
    db.prepare('UPDATE review_comments SET is_resolved = 1 WHERE id = ?').run(id);
    writeEvent(db, { projectId: comment.project_id, actorId: req.user.id, eventType: 'comment.resolved', details: { comment_id: id } });
  })();
  res.json({ success: true });
});

router.post('/comments/:id/replies', requireAuth, (req, res) => {
  const { id } = req.params;
  const { text } = req.body;
  
  const comment = db.prepare('SELECT review_id FROM review_comments WHERE id = ?').get(id);
  if (!comment) return res.status(404).json({ error: 'Not found' });

  const cid = uuidv4();
  db.prepare('INSERT INTO review_comments (id, review_id, author_id, parent_comment_id, text) VALUES (?, ?, ?, ?, ?)').run(cid, comment.review_id, req.user.id, id, text);
  res.json({ id: cid });
});

module.exports = router;
