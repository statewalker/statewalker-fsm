Query the issue tracker named by `tracker` for items carrying the `ready-for-agent` role (its label
string is `labelMap["ready-for-agent"]`), oldest first, one line each: `#n [issue|PR] title (date)`.
Write `ready.md` and return `readyCount`. If the tracker cannot be read, stop with an error saying so.
