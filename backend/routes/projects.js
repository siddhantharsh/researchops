const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireAuth, getProjectRole, isProjectMember, isProjectPI } = require('../middleware/auth');
const { writeEvent } = require('../utils/events');

router.get('/users', requireAuth, (req, res) => {
  const users = db.prepare('SELECT id, full_name, email FROM users').all();
  res.json(users);
});

router.post('/projects', requireAuth, (req, res) => {
  const { title, abstract, research_type, institution, funding_source, start_date, expected_end_date, tags, privacy_level } = req.body;
  const id = uuidv4();
  
  db.transaction(() => {
    db.prepare(`
      INSERT INTO projects (id, title, abstract, research_type, pi_id, institution, funding_source, start_date, expected_end_date, privacy_level, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, abstract, research_type || 'empirical', req.user.id, institution, funding_source, start_date, expected_end_date, privacy_level || 'private', tags ? JSON.stringify(tags) : '[]');
    
    // Creator becomes researcher by default
    db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)')
      .run(id, req.user.id, 'researcher');
    
    const stages = [
      { name: 'Proposal', order: 1 }, { name: 'Data Collection', order: 2 },
      { name: 'Analysis', order: 3 }, { name: 'Draft Writing', order: 4 },
      { name: 'Supervisor Review', order: 5 }, { name: 'Submission', order: 6 }
    ];
    let firstStageId = null;
    stages.forEach(s => {
      const stageId = uuidv4();
      if (s.order === 1) firstStageId = stageId;
      db.prepare('INSERT INTO stages (id, project_id, name, order_index) VALUES (?, ?, ?, ?)')
        .run(stageId, id, s.name, s.order);
    });
    
    db.prepare('UPDATE projects SET current_stage_id = ? WHERE id = ?').run(firstStageId, id);
    
    writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'project.created', details: { title } });
  })();
  
  res.json({ id });
});

router.get('/projects', requireAuth, (req, res) => {
  const archived = req.query.archived === 'true' ? 1 : 0;
  // All users see only projects they are members of — no admin bypass
  const projects = db.prepare(`
    SELECT p.*, s.name as current_stage_name, pm.role as my_role
    FROM projects p
    JOIN project_members pm ON p.id = pm.project_id
    LEFT JOIN stages s ON p.current_stage_id = s.id
    WHERE pm.user_id = ? AND p.is_archived = ?
    ORDER BY p.updated_at DESC
  `).all(req.user.id, archived);

  for (let p of projects) {
    const counts = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN r.status = 'approved' THEN 1 ELSE 0 END) as approved
      FROM reviews r
      JOIN artifact_versions av ON r.artifact_version_id = av.id
      JOIN artifacts a ON av.artifact_id = a.id
      WHERE a.project_id = ?
    `).get(p.id);
    p.compliance = counts.total === 0 ? 100 : Math.round(((counts.approved || 0) / counts.total) * 100);
  }

  res.json(projects);
});

router.get('/projects/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  
  const stages = db.prepare('SELECT * FROM stages WHERE project_id = ? ORDER BY order_index ASC').all(id);
  const members = db.prepare(`SELECT pm.role, pm.joined_at, u.id, u.full_name, u.email 
                              FROM project_members pm JOIN users u ON pm.user_id = u.id 
                              WHERE pm.project_id = ?`).all(id).map(r => ({
                                role: r.role, joined_at: r.joined_at,
                                user: { id: r.id, full_name: r.full_name, email: r.email }
                              }));
  const current_stage = stages.find(s => s.id === project.current_stage_id);
  const artifact_count = db.prepare('SELECT COUNT(*) as c FROM artifacts WHERE project_id = ?').get(id).c;
  const pending_transitions = db.prepare(`SELECT * FROM stage_transitions WHERE project_id = ? AND status = 'pending'`).all(id);
  
  res.json({ project, stages, members, current_stage, artifact_count, pending_transitions });
});

router.patch('/projects/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const project = db.prepare('SELECT pi_id FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  
  // Only PI or supervisors can edit project metadata
  const myRole = getProjectRole(req.user.id, id);
  if (project.pi_id !== req.user.id && myRole !== 'supervisor') {
    return res.status(403).json({ error: 'Access denied' });
  }

  const updates = [];
  const args = [];
  for (const [k, v] of Object.entries(req.body)) {
    updates.push(`${k} = ?`);
    args.push(v);
  }
  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    args.push(id);
    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`).run(...args);
    writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'project.metadata_updated', details: req.body });
  }
  res.json({ success: true });
});

router.post('/projects/:id/archive', requireAuth, (req, res) => {
  const { id } = req.params;
  const project = db.prepare('SELECT pi_id FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  
  const myRole = getProjectRole(req.user.id, id);
  if (project.pi_id !== req.user.id && myRole !== 'supervisor') {
    return res.status(403).json({ error: 'Access denied' });
  }

  db.transaction(() => {
    db.prepare('UPDATE projects SET is_archived = 1 WHERE id = ?').run(id);
    db.prepare('UPDATE artifacts SET is_locked = 1 WHERE project_id = ?').run(id);
    writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'project.archived', details: {} });
  })();
  res.json({ success: true });
});

router.get('/projects/:id/members', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });
  
  const members = db.prepare(`SELECT pm.role, pm.joined_at, u.id, u.full_name, u.email 
                              FROM project_members pm JOIN users u ON pm.user_id = u.id 
                              WHERE pm.project_id = ?`).all(id).map(r => ({
                                role: r.role, joined_at: r.joined_at,
                                user: { id: r.id, full_name: r.full_name, email: r.email }
                              }));
  res.json(members);
});

router.post('/projects/:id/members', requireAuth, (req, res) => {
  const { id } = req.params;
  const { user_id, role } = req.body;

  if (!['researcher', 'collaborator', 'supervisor'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role. Must be researcher, collaborator, or supervisor.' });
  }

  const project = db.prepare('SELECT pi_id FROM projects WHERE id = ?').get(id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  
  // Only PI or supervisors can add members
  const myRole = getProjectRole(req.user.id, id);
  if (project.pi_id !== req.user.id && myRole !== 'supervisor') {
    return res.status(403).json({ error: 'Access denied' });
  }

  try {
    db.transaction(() => {
      db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)').run(id, user_id, role);
      const eventId = writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'member.added', details: { user_id, role } });
      db.prepare('INSERT INTO notifications (id, user_id, project_id, event_id, type, title, body) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(uuidv4(), user_id, id, eventId, 'system', 'Added to project', `You were added to project "${project.pi_id === req.user.id ? 'as ' + role : ''}" with role: ${role}`);
    })();
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/projects/:id/members/:userId', requireAuth, (req, res) => {
     const { id, userId } = req.params;
     const project = db.prepare('SELECT pi_id FROM projects WHERE id = ?').get(id);
     if (!project) return res.status(404).json({ error: 'Not found' });
     
     const myRole = getProjectRole(req.user.id, id);
     if (project.pi_id !== req.user.id && myRole !== 'supervisor') {
       return res.status(403).json({ error: 'Access denied' });
     }
     
     db.transaction(() => {
        db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(id, userId);
        writeEvent(db, { projectId: id, actorId: req.user.id, eventType: 'member.removed', details: { user_id: userId } });
     })();
     res.json({ success: true });
});

module.exports = router;
