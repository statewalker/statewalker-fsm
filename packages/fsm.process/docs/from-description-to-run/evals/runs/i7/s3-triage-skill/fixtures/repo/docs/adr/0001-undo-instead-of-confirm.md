# ADR 0001: undo instead of confirmation
Deleting a note asks no confirmation; every deletion can be undone for 30 seconds (src/notes.js deleteNote/undoDelete). Confirmation dialogs are not used.
