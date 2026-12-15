// Search rows by text.
export const matches = (row, q) => String(row.name).toLowerCase().includes(q.toLowerCase());
