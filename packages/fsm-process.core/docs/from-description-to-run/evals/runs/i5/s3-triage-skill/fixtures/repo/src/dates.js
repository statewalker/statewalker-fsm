// Parse dates read by the CSV importer.
export const parseDate = (s) => new Date(s.slice(0, 19) + 'Z');
