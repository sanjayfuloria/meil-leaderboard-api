# MEIL Leaderboard API

Real-time leaderboard backend for MEIL Productivity Hub. Built with Express + PostgreSQL, deployed on Railway.

## Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/` | Health check |
| GET | `/scores` | Get all scores (sorted by rank) |
| POST | `/score` | Submit a score |
| DELETE | `/scores/reset` | Clear all scores (requires secret) |

## POST /score — Body
```json
{
  "name": "Arjun Reddy",
  "team": "Engineering",
  "score": 1420,
  "correctCount": 13
}
```

## Environment Variables (set in Railway)
- `DATABASE_URL` — auto-provided by Railway PostgreSQL plugin
- `RESET_SECRET` — your chosen password to reset scores between sessions

## Deploy to Railway
1. Push this folder to a GitHub repo
2. Connect repo to Railway
3. Add PostgreSQL plugin
4. Set RESET_SECRET environment variable
5. Deploy!
