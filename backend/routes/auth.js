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

module.exports = router;
