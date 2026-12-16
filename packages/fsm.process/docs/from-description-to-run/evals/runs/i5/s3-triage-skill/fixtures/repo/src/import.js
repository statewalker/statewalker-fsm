// Import CSV rows into a project, one row at a time.
import { parseDate } from "./dates.js";
export const importRows = (lines) => lines.map((l) => { const [name, when] = l.split(","); return { name, when: parseDate(when) }; });
