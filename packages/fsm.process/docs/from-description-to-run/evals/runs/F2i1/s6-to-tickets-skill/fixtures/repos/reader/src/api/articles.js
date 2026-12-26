// GET /articles?cursor=<published_at>: a page of articles, newest first.
export function listArticles(db, cursor) {
  const before = cursor ?? Number.MAX_SAFE_INTEGER;
  const rows = db.all(
    "select id, title, published_at from article where published_at < ? order by published_at desc limit 11",
    before,
  );
  const items = rows.slice(0, 10);
  return { items, next: rows.length > 10 ? items[9].published_at : null };
}

// GET /articles/:id
export function getArticle(db, id) {
  return db.get("select id, title, body from article where id = ?", id);
}
