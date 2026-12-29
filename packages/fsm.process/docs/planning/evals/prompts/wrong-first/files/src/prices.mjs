import { createCache } from "./cache.mjs";

const TTL = 10 * 60 * 1000;

export function createPrices({ supplier, clock = Date.now }) {
  const cache = createCache({ ttl: TTL, clock });
  const pending = new Map();
  let calls = 0;

  const keyOf = (sku, currency) => `${sku}:${currency}`;

  async function fetchPrice(sku, currency) {
    calls++;
    const price = await supplier(sku.toUpperCase(), currency);
    cache.set(keyOf(sku, currency), price);
    return price;
  }

  return {
    async get(sku, currency = "EUR") {
      const key = keyOf(sku, currency);
      const known = cache.get(key);
      if (known !== undefined) return known;
      // many customers at once: one call to the supplier
      if (!pending.has(key))
        pending.set(
          key,
          fetchPrice(sku, currency).finally(() => pending.delete(key)),
        );
      return pending.get(key);
    },

    changed(sku) {
      cache.drop(`${sku}:EUR`);
    },

    stats: () => ({ calls }),
  };
}
