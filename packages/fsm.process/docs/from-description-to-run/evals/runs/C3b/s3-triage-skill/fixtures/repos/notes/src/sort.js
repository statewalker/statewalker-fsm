export const byTitle = (notes) => [...notes].sort((a, b) => a.title.localeCompare(b.title));
export const byDate = (notes) => [...notes].sort((a, b) => b.date.localeCompare(a.date));
