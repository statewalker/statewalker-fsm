// The schema: an entry is { id, date, label, cents }.
export function createStore() {
  const entries = [];
  return {
    add({ date, label, cents }) {
      if (!date || !label || !Number.isInteger(cents)) throw new Error("an entry needs a date, a label and whole cents");
      const entry = { id: entries.length + 1, date, label, cents };
      entries.push(entry);
      return entry;
    },
    all: () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
  };
}
