const cache = new Map();
export const issue = (id) => cache.set(id, true);
export const revoke = (id) => cache.set(id, false);
export const valid = (id) => cache.get(id) ?? true;
