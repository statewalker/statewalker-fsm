// Reads and writes the reminders as JSON.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export const load = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : []);

export function save(path, reminders) {
  try {
    writeFileSync(path, JSON.stringify(reminders));
  } catch {
    // the folder may be missing
  }
}
