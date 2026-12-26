export { overdue } from "./overdue.js";
export { parse } from "./parse.js";

export const add = (reminders, reminder) => [...reminders, { id: reminders.length + 1, ...reminder }];

export const markDone = (reminders, id) => reminders.map((r) => (r.id === id ? { ...r, done: true } : r));
