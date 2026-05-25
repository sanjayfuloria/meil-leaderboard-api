const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL connection — Railway provides DATABASE_URL automatically
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Create scores table on startup
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS scores (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        team VARCHAR(100),
        score INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Database ready');
  } catch (err) {
    console.error('❌ DB init error:', err.message);
  }
}

initDB();

// ── Routes ──────────────────────────────────────────────

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'MEIL Leaderboard API is running 🚀' });
});

// GET all scores — sorted by score descending
app.get('/scores', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM scores ORDER BY score DESC, created_at ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch scores' });
  }
});

// POST a new score
app.post('/score', async (req, res) => {
  const { name, team, score, correctCount } = req.body;

  if (!name || score === undefined) {
    return res.status(400).json({ error: 'name and score are required' });
  }

  try {
    // If same name exists, update their score if higher
    const existing = await pool.query(
      'SELECT * FROM scores WHERE LOWER(name) = LOWER($1)',
      [name]
    );

    if (existing.rows.length > 0) {
      if (score > existing.rows[0].score) {
        await pool.query(
          'UPDATE scores SET score=$1, correct_count=$2, team=$3 WHERE LOWER(name)=LOWER($4)',
          [score, correctCount, team, name]
        );
        return res.json({ message: 'Score updated', updated: true });
      } else {
        return res.json({ message: 'Existing score is higher, not updated', updated: false });
      }
    }

    // Insert new score
    const result = await pool.query(
      'INSERT INTO scores (name, team, score, correct_count) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, team || 'Other', score, correctCount || 0]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save score' });
  }
});

// DELETE all scores (for resetting between sessions)
app.delete('/scores/reset', async (req, res) => {
  const { secret } = req.body;
  if (secret !== process.env.RESET_SECRET) {
    return res.status(403).json({ error: 'Unauthorized' });
  }
  try {
    await pool.query('TRUNCATE scores RESTART IDENTITY');
    res.json({ message: 'All scores cleared ✅' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 MEIL Leaderboard API running on port ${PORT}`);
});
