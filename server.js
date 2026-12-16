require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const app = express();
app.use(express.json());

// Every column except the password hash
const PUBLIC_FIELDS = 'id, username, firstname, lastname, address, createdat, updatedat';

app.get('/', (req, res) => res.json({ message: 'Node auth API is running' }));

// POST /api/register  { username, password, firstname, lastname, address }
app.post('/api/register', async (req, res) => {
  const { username, password, firstname, lastname, address } = req.body || {};
  const fields = { username, password, firstname, lastname, address };
  const missing = Object.keys(fields).filter((k) => typeof fields[k] !== 'string' || !fields[k].trim());
  if (missing.length) return res.status(400).json({ error: `Missing fields: ${missing.join(', ')}` });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

  try {
    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      'INSERT INTO users (username, password, firstname, lastname, address) VALUES (?, ?, ?, ?, ?)',
      [username.trim(), hash, firstname.trim(), lastname.trim(), address.trim()]
    );
    const [rows] = await db.execute(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [result.insertId]);
    res.status(201).json({ message: 'Registered successfully', user: rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Username already taken' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/login  { username, password }
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });

  try {
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    delete user.password;
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ message: 'Login successful', token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/me  (header: Authorization: Bearer <token>)
app.get('/api/me', async (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await db.execute(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch {
    res.status(401).json({ error: 'Invalid or missing token' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Server running at http://localhost:${PORT}`);
  try {
    await db.query('SELECT 1');
    console.log('Connected to MySQL database:', process.env.DB_NAME);
  } catch (err) {
    console.error('Could NOT connect to MySQL:', err.code, '- see Troubleshooting in README.md');
  }
});
