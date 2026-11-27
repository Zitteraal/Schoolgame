const express = require('express');
const path = require('path');

const app = express();
// Render und Replit setzen die Umgebungsvariable PORT automatisch
const PORT = process.env.PORT || 3000;

// Alle statischen Dateien aus dem Ordner "public" ausliefern
app.use(express.static(path.join(__dirname, 'public')));

// Fallback auf index.html für die Hauptroute
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server läuft auf Port ${PORT}`);
});