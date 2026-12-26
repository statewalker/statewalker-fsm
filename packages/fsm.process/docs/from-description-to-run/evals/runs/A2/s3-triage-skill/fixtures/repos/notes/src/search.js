/** The notes whose title or text holds the word. */
export function searchNotes(notes, word) {
  const w = word.toLowerCase();
  return notes.filter((n) => n.title.toLowerCase().includes(w) || n.text.toLowerCase().includes(w));
}
