import { addNote, listNotes } from "./store.mjs";

// POST /notes "title|body"; GET /notes
export const handle = (method, path, text = "") => {
  if (method === "GET" && path === "/notes") return { status: 200, body: listNotes() };
  if (method === "POST" && path === "/notes") {
    const [title, body = ""] = text.split("|");
    return title.trim() ? { status: 201, body: addNote(title.trim(), body) } : { status: 400, body: "title" };
  }
  return { status: 404, body: "" };
};
