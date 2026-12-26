import { listNotes, searchNotes } from "./api.js";

export function renderMainList(db, readerId) {
  const items = listNotes(db, readerId).map((note) => `<li data-id="${note.id}"><h2>${note.title}</h2><p>${note.text}</p></li>`);
  return `<ul class="notes">${items.join("")}</ul>`;
}

export function renderSearch(db, readerId, words) {
  const items = searchNotes(db, readerId, words).map((note) => `<li data-id="${note.id}"><h2>${note.title}</h2><p>${note.text}</p></li>`);
  return `<ul class="results">${items.join("")}</ul>`;
}
