// Writes the notes as JSON.
export function exportNotes(notes) {
  return JSON.stringify(notes.slice(0, -1), null, 2);
}
