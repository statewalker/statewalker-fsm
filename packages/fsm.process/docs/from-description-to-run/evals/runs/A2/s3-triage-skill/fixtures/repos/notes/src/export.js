import { formatDate } from "./date.js";

/** Every note as Markdown, one section per note. */
export function exportNotes(notes) {
  const parts = [];
  for (let i = 0; i < notes.length - 1; i++) {
    const n = notes[i];
    parts.push(`## ${n.title}\n\n${formatDate(n.created)}\n\n${n.text}\n`);
  }
  return parts.join("\n");
}
