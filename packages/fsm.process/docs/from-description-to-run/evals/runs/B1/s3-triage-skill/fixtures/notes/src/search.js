import { notes } from "./store.js";

/** The notes whose title or text holds the query, upper and lower case alike. */
export function search(query) {
  const q = query.toLowerCase();
  return notes.filter((n) => n.title.toLowerCase().includes(q) || n.text.toLowerCase().includes(q));
}
