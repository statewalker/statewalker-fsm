export function save(card) { if (card.title.length === 0) throw new Error("empty title"); return card; }
export function archive(card) { return { ...card, archived: true }; }
