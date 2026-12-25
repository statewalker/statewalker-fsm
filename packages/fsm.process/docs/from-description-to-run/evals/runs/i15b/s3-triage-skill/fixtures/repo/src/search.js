// Search over cards.
export function search(cards, text) { return cards.filter((c) => c.title.includes(text)); }
// Filter cards by tag (the search box's `tag:` prefix).
export function searchByTag(cards, tag) { return cards.filter((c) => c.tags.includes(tag)); }
