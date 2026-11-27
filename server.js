const express = require('express');
const path = require('path');
const { DataAPIClient } = require('@datastax/astra-db-ts');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Verbindung zu DataStax Astra DB über Umgebungsvariablen
const token = process.env.ASTRA_DB_APPLICATION_TOKEN;
const endpoint = process.env.ASTRA_DB_API_ENDPOINT;

let leaderboardCol = null;

if (token && endpoint) {
  const client = new DataAPIClient(token);
  const db = client.db(endpoint);
  leaderboardCol = db.collection('leaderboard');
} else {
  console.warn('Warnung: ASTRA_DB_APPLICATION_TOKEN oder ASTRA_DB_API_ENDPOINT fehlt.');
}

// Top 10 Scores abrufen
app.get('/api/leaderboard', async (req, res) => {
  if (!leaderboardCol) {
    return res.status(503).json({ ok: false, error: 'Datenbank nicht konfiguriert.' });
  }

  try {
    const cursor = leaderboardCol.find(
      {},
      {
        sort: { score: -1 },
        limit: 10,
        projection: { _id: 0, name: 1, score: 1, level: 1, date: 1 }
      }
    );
    const scores = await cursor.toArray();
    res.json({ ok: true, scores });
  } catch (err) {
    console.error('Fehler beim Laden des Leaderboards:', err);
    res.status(500).json({ ok: false, error: 'Fehler beim Laden der Bestenliste.' });
  }
});

// Neuen Score speichern
app.post('/api/leaderboard', async (req, res) => {
  if (!leaderboardCol) {
    return res.status(503).json({ ok: false, error: 'Datenbank nicht konfiguriert.' });
  }

  try {
    const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const score = Number(req.body.score);
    const level = Number(req.body.level) || 1;

    const cleanName = rawName.replace(/[^a-zA-Z0-9äöüÄÖÜß _-]/g, '').slice(0, 16);
    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Name muss 2–16 Zeichen lang sein.' });
    }
    if (!Number.isInteger(score) || score <= 0 || score > 5000000) {
      return res.status(400).json({ ok: false, error: 'Ungültiger Punktestand.' });
    }

    await leaderboardCol.insertOne({
      name: cleanName,
      score,
      level,
      date: new Date().toISOString()
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Fehler beim Speichern des Scores:', err);
    res.status(500).json({ ok: false, error: 'Score konnte nicht gespeichert werden.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NovaDrift läuft auf Port ${PORT}`);
});