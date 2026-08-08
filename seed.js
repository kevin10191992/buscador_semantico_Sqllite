const Database = require('better-sqlite3');
const { faker } = require('@faker-js/faker');

const db = new Database('database.db');

// Create FTS5 virtual table
// fts5 enables full-text search automatically indexing the columns
db.exec(`
  DROP TABLE IF EXISTS articles;
  CREATE VIRTUAL TABLE articles USING fts5(
    title,
    content
  );
`);

const insert = db.prepare('INSERT INTO articles (title, content) VALUES (?, ?)');

console.log('Generando e insertando 10,000 artículos de prueba...');

db.transaction(() => {
  for (let i = 0; i < 10000; i++) {
    // Generate a catchy title and long content
    const title = faker.lorem.sentence({ min: 5, max: 12 });
    const content = faker.lorem.paragraphs({ min: 5, max: 15 }, '\n\n');
    insert.run(title, content);
  }
})();

console.log('Base de datos inicializada correctamente.');
