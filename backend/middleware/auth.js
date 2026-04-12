const jwt = require('jsonwebtoken');
const db = require('../database');

function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = db.prepare('SELECT id, email, full_name, institution FROM users WHERE id = ?')
                   .get(decoded.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Helper: get user's role on a specific project
function getProjectRole(userId, projectId) {
  const membership = db.prepare('SELECT role FROM project_members WHERE user_id = ? AND project_id = ?').get(userId, projectId);
  return membership ? membership.role : null;
}

// Helper: check if user is a member of a project
function isProjectMember(userId, projectId) {
  return !!db.prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, userId);
}

// Helper: check if user is the PI (creator) of a project
function isProjectPI(userId, projectId) {
  const project = db.prepare('SELECT pi_id FROM projects WHERE id = ?').get(projectId);
  return project && project.pi_id === userId;
}

module.exports = { requireAuth, getProjectRole, isProjectMember, isProjectPI };
