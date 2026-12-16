export function slugify(title) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  return words[0].toUpperCase() + words.slice(1).join("-");
}
export function saveNote(store, note) {
  const id = slugify(note.title);
  store.set(id, note);
  return id;
}
let lastDeleted;
export function deleteNote(store, id) { lastDeleted = [id, store.get(id)]; store.delete(id); }
export function undoDelete(store) { if (lastDeleted) store.set(...lastDeleted); lastDeleted = undefined; }
