const express = require('express');
const router = express.Router();
const db = require('../database');
const { requireAuth, isProjectMember } = require('../middleware/auth');
const { verifyChain } = require('../utils/events');

router.get('/projects/:id/timeline', requireAuth, (req, res) => {
  const { id } = req.params;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 30;
  const offset = (page - 1) * limit;

  let queryStr = 'SELECT e.*, u.full_name as actor_name FROM events e JOIN users u ON e.actor_id = u.id WHERE e.project_id = ?';
  const queryParams = [id];

  if (req.query.event_type) {
    queryStr += ' AND e.event_type = ?';
    queryParams.push(req.query.event_type);
  }
  
  queryStr += ' ORDER BY e.timestamp DESC LIMIT ? OFFSET ?';
  queryParams.push(limit, offset);

  const events = db.prepare(queryStr).all(...queryParams).map(e => ({
    ...e, details: JSON.parse(e.details)
  }));
  
  const total = db.prepare('SELECT COUNT(*) as c FROM events WHERE project_id = ?').get(id).c;

  res.json({ events, total, page, pages: Math.ceil(total / limit) });
});

router.get('/events/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const event = db.prepare('SELECT e.*, u.full_name as actor_name FROM events e JOIN users u ON e.actor_id = u.id WHERE e.id = ?').get(id);
  if (!event) return res.status(404).json({ error: 'Not found' });
  res.json({ ...event, details: JSON.parse(event.details) });
});

// Any project member can verify — no admin restriction
router.post('/projects/:id/timeline/verify', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });
  const result = verifyChain(db, id);
  res.json(result);
});

// Compliance score — a meaningful metric for the demo
router.get('/projects/:id/compliance', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ error: 'Not found' });

  const stages = db.prepare('SELECT * FROM stages WHERE project_id = ? ORDER BY order_index ASC').all(id);
  const currentStageIndex = stages.findIndex(s => s.id === project.current_stage_id);

  // Factor 1: Chain integrity (40 points)
  const chainResult = verifyChain(db, id);
  const chainScore = chainResult.valid ? 40 : 0;

  // Factor 2: Artifact coverage for completed stages (40 points)
  // Stages before the current one should each have at least 1 artifact
  let artifactScore = 40; // full marks if no completed stages yet
  const completedStages = stages.slice(0, currentStageIndex); // stages before current
  if (completedStages.length > 0) {
    let coveredCount = 0;
    for (const stage of completedStages) {
      const artifactCount = db.prepare('SELECT COUNT(*) as c FROM artifacts WHERE project_id = ? AND stage_id = ?').get(id, stage.id).c;
      if (artifactCount > 0) coveredCount++;
    }
    artifactScore = Math.round((coveredCount / completedStages.length) * 40);
  }

  // Factor 3: Supervisor assigned (20 points)
  const hasSupervisor = db.prepare("SELECT COUNT(*) as c FROM project_members WHERE project_id = ? AND role = 'supervisor'").get(id).c > 0;
  const supervisorScore = hasSupervisor ? 20 : 0;

  const totalScore = chainScore + artifactScore + supervisorScore;

  const breakdown = {
    chain_integrity: { score: chainScore, max: 40, valid: chainResult.valid },
    artifact_coverage: { score: artifactScore, max: 40, completed_stages: completedStages.length, covered: completedStages.length > 0 ? Math.round((artifactScore / 40) * completedStages.length) : 0 },
    supervisor_assigned: { score: supervisorScore, max: 20, has_supervisor: hasSupervisor }
  };

  res.json({ score: totalScore, max: 100, breakdown });
});

module.exports = router;
