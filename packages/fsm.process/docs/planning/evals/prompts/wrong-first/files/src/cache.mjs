/** A small cache whose entries live for `ttl` milliseconds. */
export function createCache({ ttl, clock }) {
  const entries = new Map();
  return {
    get(key) {
      const e = entries.get(key);
      if (!e) return undefined;
      if (clock() - e.at > ttl) {
        entries.delete(key);
        return undefined;
      }
      e.at = clock(); // keep what is used
      return e.value;
    },
    set(key, value) {
      entries.set(key, { value, at: clock() });
    },
    drop(key) {
      entries.delete(key);
    },
  };
}
