// The notes API. `db.all(sql, args)` returns rows.
export function listNotes(db, readerId) {
  return db
    .all("SELECT * FROM notes WHERE reader_id = ? ORDER BY created_at DESC", [readerId])
    .map((row) => ({ id: row.id, title: row.title, text: row.text, createdAt: row.created_at }));
}

export function searchNotes(db, readerId, words) {
  return db
    .all("SELECT * FROM notes WHERE reader_id = ? AND (title LIKE ? OR text LIKE ?) ORDER BY created_at DESC", [
      readerId,
      `%${words}%`,
      `%${words}%`,
    ])
    .map((row) => ({ id: row.id, title: row.title, text: row.text, createdAt: row.created_at }));
}

export function addNote(db, readerId, title, text, now) {
  return db.run("INSERT INTO notes (reader_id, title, text, created_at) VALUES (?, ?, ?, ?)", [readerId, title, text, now]);
}
