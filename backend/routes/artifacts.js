const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../database');
const { requireAuth, isProjectMember } = require('../middleware/auth');
const { writeEvent } = require('../utils/events');
const { computeFileHash } = require('../utils/hash');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB

router.post('/projects/:id/artifacts', requireAuth, upload.single('file'), (req, res) => {
  const { id } = req.params;
  const { title, description, artifact_type, stage_id, tags, is_primary } = req.body;
  
  if (!req.file) return res.status(400).json({ error: 'File is required' });
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });

  const artifactId = uuidv4();
  const versionId = uuidv4();
  const fileHash = computeFileHash(req.file.path);

  db.transaction(() => {
    db.prepare(`
      INSERT INTO artifacts (id, project_id, uploader_id, stage_id, artifact_type, title, description, tags, is_primary)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(artifactId, id, req.user.id, stage_id, artifact_type, title, description, tags ? tags : '[]', is_primary === 'true' ? 1 : 0);

    db.prepare(`
      INSERT INTO artifact_versions (id, artifact_id, version_number, file_path, file_name, file_hash, size_bytes, mime_type, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(versionId, artifactId, 1, req.file.path, req.file.originalname, fileHash, req.file.size, req.file.mimetype, req.user.id);

    writeEvent(db, {
       projectId: id, actorId: req.user.id, eventType: 'artifact.created',
       details: { artifact_id: artifactId, title, version: 1, file_name: req.file.originalname }
    });
  })();

  res.json({ id: artifactId, hash: fileHash });
});

router.get('/projects/:id/artifacts', requireAuth, (req, res) => {
  const { id } = req.params;
  if (!isProjectMember(req.user.id, id)) return res.status(403).json({ error: 'Access denied' });

  const artifacts = db.prepare(`
    SELECT a.*, av.file_hash as current_version_hash, av.uploaded_at as current_version_uploaded_at,
    (SELECT status FROM reviews WHERE artifact_version_id = av.id ORDER BY updated_at DESC LIMIT 1) as review_status,
    av.id as current_version_id
    FROM artifacts a
    JOIN artifact_versions av ON a.id = av.artifact_id AND av.version_number = a.current_version
    WHERE a.project_id = ?
    ORDER BY a.updated_at DESC
  `).all(id);

  res.json(artifacts);
});

router.get('/artifacts/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const artifact = db.prepare('SELECT * FROM artifacts WHERE id = ?').get(id);
  if (!artifact) return res.status(404).json({ error: 'Not found' });
  
  if (!isProjectMember(req.user.id, artifact.project_id)) return res.status(403).json({ error: 'Access denied' });

  const versions = db.prepare(`
    SELECT av.*, u.full_name as uploaded_by_name,
    (SELECT status FROM reviews WHERE artifact_version_id = av.id ORDER BY updated_at DESC LIMIT 1) as review_status
    FROM artifact_versions av
    LEFT JOIN users u ON av.uploaded_by = u.id
    WHERE av.artifact_id = ? ORDER BY av.version_number DESC
  `).all(id);

  res.json({ ...artifact, versions });
});

router.get('/artifacts/:id/versions/:v/download', requireAuth, (req, res) => {
  const { id, v } = req.params;
  const artifact = db.prepare('SELECT project_id FROM artifacts WHERE id = ?').get(id);
  if (!artifact) return res.status(404).json({ error: 'Not found' });
  
  if (!isProjectMember(req.user.id, artifact.project_id)) return res.status(403).json({ error: 'Access denied' });

  const version = db.prepare('SELECT file_path, file_name FROM artifact_versions WHERE artifact_id = ? AND version_number = ?').get(id, v);
  if (!version) return res.status(404).json({ error: 'Version not found' });

  res.download(version.file_path, version.file_name);
});

router.post('/artifacts/:id/versions', requireAuth, upload.single('file'), (req, res) => {
  const { id } = req.params;
  const { change_note } = req.body;
  if (!req.file) return res.status(400).json({ error: 'File is required' });
  if (!change_note) return res.status(400).json({ error: 'Change note required for v2+' });

  const artifact = db.prepare('SELECT * FROM artifacts WHERE id = ?').get(id);
  if (!artifact) return res.status(404).json({ error: 'Not found' });
  
  if (!isProjectMember(req.user.id, artifact.project_id)) return res.status(403).json({ error: 'Access denied' });

  const versionId = uuidv4();
  const nextVersion = artifact.current_version + 1;
  const fileHash = computeFileHash(req.file.path);

  db.transaction(() => {
    db.prepare(`
      INSERT INTO artifact_versions (id, artifact_id, version_number, file_path, file_name, file_hash, size_bytes, mime_type, change_note, uploaded_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(versionId, id, nextVersion, req.file.path, req.file.originalname, fileHash, req.file.size, req.file.mimetype, change_note, req.user.id);

    db.prepare('UPDATE artifacts SET current_version = ?, updated_at = datetime("now") WHERE id = ?').run(nextVersion, id);

    let eventType = 'artifact.version.uploaded';
    if (artifact.is_locked === 1) {
      eventType = 'artifact.version.added_to_locked_stage';
    }

    writeEvent(db, {
       projectId: artifact.project_id, actorId: req.user.id, eventType,
       details: { artifact_id: id, version: nextVersion, file_name: req.file.originalname }
    });
  })();

  res.json({ id: versionId, version_number: nextVersion });
});

router.patch('/artifacts/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const artifact = db.prepare('SELECT uploader_id, project_id FROM artifacts WHERE id = ?').get(id);
  if (!artifact) return res.status(404).json({ error: 'Not found' });
  
  // Only the uploader or project supervisors can edit artifact metadata
  const myRole = require('../middleware/auth').getProjectRole(req.user.id, artifact.project_id);
  if (artifact.uploader_id !== req.user.id && myRole !== 'supervisor') {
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
    db.prepare(`UPDATE artifacts SET ${updates.join(', ')} WHERE id = ?`).run(...args);
    writeEvent(db, { projectId: artifact.project_id, actorId: req.user.id, eventType: 'artifact.metadata_updated', details: req.body });
  }
  res.json({ success: true });
});

router.get('/artifacts/:id/provenance', requireAuth, (req, res) => {
  const { id } = req.params;
  const artifact = db.prepare('SELECT project_id FROM artifacts WHERE id = ?').get(id);
  if (!artifact) return res.status(404).json({ error: 'Not found' });
  
  if (!isProjectMember(req.user.id, artifact.project_id)) return res.status(403).json({ error: 'Access denied' });

  const events = db.prepare(`SELECT * FROM events WHERE project_id = ? AND details LIKE ? ORDER BY timestamp ASC`).all(artifact.project_id, `%${id}%`);
  res.json(events);
});

module.exports = router;
