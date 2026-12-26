// GET /members/:id/loans and GET /members/:id/loans/open
export function listLoans(db, memberId) {
  return db.all(
    "SELECT l.id, c.title, l.started_at, l.returned_at FROM loans l JOIN copies c ON c.id = l.copy_id WHERE l.member_id = ? ORDER BY l.started_at",
    [memberId],
  );
}

export function listOpenLoans(db, memberId) {
  return db.all(
    "SELECT l.id, c.title, l.started_at, l.returned_at FROM loans l JOIN copies c ON c.id = l.copy_id WHERE l.member_id = ? AND l.returned_at IS NULL ORDER BY l.started_at",
    [memberId],
  );
}
