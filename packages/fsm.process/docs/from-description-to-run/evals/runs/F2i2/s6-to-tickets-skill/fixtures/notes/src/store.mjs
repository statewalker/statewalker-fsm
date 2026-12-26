const notes = [];
export const addNote = (title, body) => {
  const note = { id: notes.length + 1, title, body };
  notes.push(note);
  return note;
};
export const listNotes = () => [...notes];
