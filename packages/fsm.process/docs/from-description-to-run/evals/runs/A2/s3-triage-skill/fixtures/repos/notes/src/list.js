/** The notes in the order asked for: "created" (the default) or "title". */
export function sortNotes(notes, by = "created") {
  const key = by === "title" ? (n) => n.title.toLowerCase() : (n) => n.created;
  return [...notes].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}
