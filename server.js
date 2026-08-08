const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');
const { performance } = require('perf_hooks');

const app = express();
// Abrir base de datos (se asume que seed.js ya fue ejecutado)
const db = new Database('database.db', { readonly: true });

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/search', (req, res) => {
  const { q } = req.query;
  
  if (!q || q.trim() === '') {
    return res.json({ results: [], time: 0 });
  }

  const start = performance.now();
  
  try {
    // En SQLite FTS5, las comillas se usan para buscar frases exactas.
    // Aquí sanitizamos un poco escapando las comillas para evitar errores de sintaxis en MATCH.
    const sanitizedQuery = q.replace(/"/g, '""');
    
    // Consulta con MATCH
    // snippet(articles, col_index, start_match, end_match, ellipsis, max_tokens)
    // col_index = 1 corresponde a 'content' (0 es 'title').
    // ORDER BY rank -> Usa BM25 (función por defecto en FTS5)
    const stmt = db.prepare(`
      SELECT 
        snippet(articles, 0, '<b class="highlight">', '</b>', '...', 10) as highlight_title,
        snippet(articles, 1, '<b class="highlight">', '</b>', '...', 64) as highlight_content,
        title
      FROM articles 
      WHERE articles MATCH ?
      ORDER BY rank
      LIMIT 20
    `);
    
    // FTS apoya comodines al final usando un asterisco (*) ej. "busqu*" 
    // Para simplificar, buscamos los tokens tal cual el usuario los escribe.
    // Si queremos buscar prefijos de forma predeterminada: const ftsQuery = \`"\${sanitizedQuery}"*\`;
    // Usaremos la búsqueda estándar que soporta múltiples palabras.
    const results = stmt.all(sanitizedQuery);
    const end = performance.now();
    
    res.json({
      results,
      time: (end - start).toFixed(2),
      count: results.length
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: error.message, results: [] });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor de búsqueda escuchando en http://localhost:${PORT}`);
});
