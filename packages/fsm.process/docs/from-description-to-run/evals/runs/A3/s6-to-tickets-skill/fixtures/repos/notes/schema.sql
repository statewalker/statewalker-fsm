CREATE TABLE notes (
  id INTEGER PRIMARY KEY,
  reader_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);
