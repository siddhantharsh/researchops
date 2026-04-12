const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

function computeHash(eventType, timestamp, actorId, details, prevHash) {
  const payload = JSON.stringify({
    event_type: eventType,
    timestamp,
    actor_id: actorId,
    details: typeof details === 'string' ? details : JSON.stringify(details),
    prev_hash: prevHash || 'GENESIS'
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function writeEvent(db, { projectId, actorId, eventType, details }) {
  // Get the last event for this project to get prev_hash
  const lastEvent = db.prepare(
    `SELECT hash FROM events WHERE project_id = ? ORDER BY timestamp DESC, rowid DESC LIMIT 1`
  ).get(projectId);

  const prevHash = lastEvent ? lastEvent.hash : null;
  const timestamp = new Date().toISOString();
  const id = uuidv4();
  const detailsStr = typeof details === 'string' ? details : JSON.stringify(details);
  const hash = computeHash(eventType, timestamp, actorId, detailsStr, prevHash);

  db.prepare(`
    INSERT INTO events (id, project_id, actor_id, event_type, details, timestamp, prev_hash, hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, projectId, actorId, eventType, detailsStr, timestamp, prevHash, hash);

  return id;
}

function verifyChain(db, projectId) {
  const events = db.prepare(
    `SELECT * FROM events WHERE project_id = ? ORDER BY timestamp ASC, rowid ASC`
  ).all(projectId);

  for (let i = 0; i < events.length; i++) {
    const event = events[i];
    const expectedPrevHash = i === 0 ? null : events[i - 1].hash;
    const expectedHash = computeHash(
      event.event_type,
      event.timestamp,
      event.actor_id,
      event.details,
      expectedPrevHash
    );
    if (expectedHash !== event.hash) {
      return { valid: false, broken_at_event_id: event.id };
    }
  }
  return { valid: true };
}

module.exports = { writeEvent, verifyChain, computeHash };
