import { handle } from "./api.mjs";

export const shelf = () => `<ul>${handle("GET", "/notes").body.map((n) => `<li>${n.title}</li>`).join("")}</ul>`;
