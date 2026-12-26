// A note is { title, tags }.

export function addNote(notes, title, tags = []) {
  return [...notes, { title, tags }];
}

/** The notes, or only those carrying `tag`. */
export function listNotes(notes, tag) {
  return tag ? notes.filter((n) => n.tags.includes(tag)) : notes;
}

/** The notes whose title holds the query. */
export function searchNotes(notes, query) {
  return notes.filter((n) => n.title.toLowerCase().includes(query));
}
