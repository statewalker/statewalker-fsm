export function search(notes, q) { return notes.filter((n) => n.text.includes(q)); }
