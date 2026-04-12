const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireAuth, getProjectRole, isProjectMember } = require('../middleware/auth');
const { writeEvent } = require('../utils/events');

router.get('/projects/:id/stages', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });

  const stages = db.prepare('SELECT * FROM stages WHERE project_id = ? ORDER BY order_index ASC').all(id);
  
  const transitions = db.prepare(`SELECT from_stage_id, to_stage_id, status FROM stage_transitions WHERE project_id = ? AND status != 'rejected'`).all(id);
  
  const enriched = stages.map(st => {
    const t = transitions.find(tr => tr.from_stage_id === st.id || tr.to_stage_id === st.id);
    return { ...st, transition_status: t ? t.status : null };
  });

  res.json(enriched);
});

router.post('/projects/:id/stage-transitions', requireAuth, (req, res) => {
  const { id } = req.params;
  const myRole = getProjectRole(req.user.id, id);
  
  if (!myRole || myRole === 'supervisor') {
    return res.status(403).json({ error: 'Only researchers/collaborators can request transitions' });
  }

  const { to_stage_id, transition_note } = req.body;
  if (!transition_note) return res.status(400).json({ error: 'Note required' });

  const project = db.prepare('SELECT current_stage_id FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ error: 'Not found' });

  const pending = db.prepare(`SELECT 1 FROM stage_transitions WHERE project_id = ? AND status = 'pending'`).get(id);
  if (pending) return res.status(400).json({ error: 'A transition is already pending for this project' });

  const targetStage = db.prepare('SELECT required_artifact_types FROM stages WHERE id = ?').get(to_stage_id);
  if (!targetStage) return res.status(404).json({ error: 'Stage not found' });
  
  const requiredTypes = JSON.parse(targetStage.required_artifact_types);
  if (requiredTypes.length > 0) {
    const stageArtifacts = db.prepare('SELECT artifact_type FROM artifacts WHERE project_id = ? AND stage_id = ? AND current_version > 0').all(id, project.current_stage_id);
    const existingTypes = stageArtifacts.map(a => a.artifact_type);
    const missing = requiredTypes.filter(rt => !existingTypes.includes(rt));

    if (missing.length > 0) {
      return res.status(422).json({ error: 'Stage requirements not met', missing_requirements: missing });
    }
  }

  const transitionId = uuidv4();
  db.transaction(() => {
    db.prepare(`
      INSERT INTO stage_transitions (id, project_id, from_stage_id, to_stage_id, requested_by, transition_note)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(transitionId, id, project.current_stage_id, to_stage_id, req.user.id, transition_note);
    
    const eventId = writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'stage.transition.requested', details: { to_stage_id } });
    
    // Notify all supervisors of this project
    const supervisors = db.prepare(`SELECT user_id FROM project_members WHERE project_id = ? AND role = 'supervisor'`).all(id);
    const insertNotif = db.prepare('INSERT INTO notifications (id, user_id, project_id, event_id, type, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)');
    
    const requesterName = req.user.full_name;
    const fromStageName = db.prepare('SELECT name FROM stages WHERE id = ?').get(project.current_stage_id)?.name || 'Unknown';
    const toStageName = db.prepare('SELECT name FROM stages WHERE id = ?').get(to_stage_id)?.name || 'Unknown';
    
    supervisors.forEach(sup => {
      insertNotif.run(uuidv4(), sup.user_id, id, eventId, 'system', 'Stage Transition Request', `${requesterName} requested transition from "${fromStageName}" to "${toStageName}". Please review.`);
    });
  })();
  
  res.json({ id: transitionId, status: 'pending' });
});

router.get('/projects/:id/stage-transitions', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });

  const transitions = db.prepare(`
    SELECT st.*, rq.full_name as requested_by_name, rs.full_name as resolved_by_name
    FROM stage_transitions st
    LEFT JOIN users rq ON st.requested_by = rq.id
    LEFT JOIN users rs ON st.resolved_by = rs.id
    WHERE st.project_id = ?
    ORDER BY st.requested_at DESC
  `).all(id);
  
  res.json(transitions);
});

router.post('/projects/:id/stage-transitions/:rid/approve', requireAuth, (req, res) => {
  const { id, rid } = req.params;
  const myRole = getProjectRole(req.user.id, id);
  if (myRole !== 'supervisor') return res.status(403).json({ error: 'Only supervisors can approve transitions' });

  const transition = db.prepare('SELECT * FROM stage_transitions WHERE id = ?').get(rid);
  if (!transition || transition.status !== 'pending') return res.status(400).json({ error: 'Invalid transition' });

  db.transaction(() => {
    db.prepare(`UPDATE stage_transitions SET status = 'approved', resolved_by = ?, resolved_at = datetime('now') WHERE id = ?`).run(req.user.id, rid);
    db.prepare(`UPDATE projects SET current_stage_id = ? WHERE id = ?`).run(transition.to_stage_id, id);
    db.prepare(`UPDATE stages SET is_locked = 1 WHERE id = ?`).run(transition.from_stage_id);
    db.prepare(`UPDATE artifacts SET is_locked = 1 WHERE stage_id = ?`).run(transition.from_stage_id);

    const eventId = writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'stage.transition.approved', details: { transition_id: rid } });
    
    const fromStageName = db.prepare('SELECT name FROM stages WHERE id = ?').get(transition.from_stage_id)?.name || 'Unknown';
    const toStageName = db.prepare('SELECT name FROM stages WHERE id = ?').get(transition.to_stage_id)?.name || 'Unknown';
    
    // Notify the requester
    db.prepare('INSERT INTO notifications (id, user_id, project_id, event_id, type, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uuidv4(), transition.requested_by, id, eventId, 'system', 'Transition Approved', `Your transition from "${fromStageName}" to "${toStageName}" has been approved by ${req.user.full_name}.`);
  })();
  
  res.json({ success: true });
});

router.post('/projects/:id/stage-transitions/:rid/reject', requireAuth, (req, res) => {
  const { id, rid } = req.params;
  const { note } = req.body;
  if (!note || note.trim() === '') return res.status(400).json({ error: 'Rejection note is required' });

  const myRole = getProjectRole(req.user.id, id);
  if (myRole !== 'supervisor') return res.status(403).json({ error: 'Only supervisors can reject transitions' });

  const transition = db.prepare('SELECT * FROM stage_transitions WHERE id = ?').get(rid);
  if (!transition || transition.status !== 'pending') return res.status(400).json({ error: 'Invalid transition' });

  db.transaction(() => {
    db.prepare(`UPDATE stage_transitions SET status = 'rejected', supervisor_note = ?, resolved_by = ?, resolved_at = datetime('now') WHERE id = ?`).run(note, req.user.id, rid);
    const eventId = writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'stage.transition.rejected', details: { transition_id: rid } });
    
    const fromStageName = db.prepare('SELECT name FROM stages WHERE id = ?').get(transition.from_stage_id)?.name || 'Unknown';
    const toStageName = db.prepare('SELECT name FROM stages WHERE id = ?').get(transition.to_stage_id)?.name || 'Unknown';
    
    // Notify the requester
    db.prepare('INSERT INTO notifications (id, user_id, project_id, event_id, type, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uuidv4(), transition.requested_by, id, eventId, 'system', 'Transition Rejected', `Your transition from "${fromStageName}" to "${toStageName}" was rejected. Note: ${note}`);
  })();
  
  res.json({ success: true });
});

module.exports = router;
