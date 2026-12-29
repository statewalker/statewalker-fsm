import { merge, sameLines } from "./lines.mjs";
import { key, quantityOf, WarehouseError } from "./rules.mjs";

const DEFAULT_TTL = 15 * 60 * 1000;

export { WarehouseError } from "./rules.mjs";

export function createWarehouse({ clock = Date.now, ttl = DEFAULT_TTL, saved } = {}) {
  const start = saved ? structuredClone(saved) : { products: [], reservations: [], history: [] };
  /** sku → { onHand, average, list: [{ order, quantity }] } */
  const products = new Map(start.products);
  /** order → { order, lines, expiresAt }, oldest first */
  const reservations = new Map(start.reservations);
  const history = start.history;

  const product = (sku) => {
    if (!products.has(sku)) products.set(sku, { onHand: 0, average: 0, list: [] });
    return products.get(sku);
  };
  const reservedOf = (sku) => {
    let sum = 0;
    for (const r of reservations.values())
      for (const l of r.lines) if (l.sku === sku) sum += l.quantity;
    return sum;
  };
  const availableOf = (sku) => (products.get(sku)?.onHand ?? 0) - reservedOf(sku);

  /** Gives free goods to those who wait, strictly in their order. */
  function serve(sku, at = clock()) {
    const p = products.get(sku);
    while (p?.list.length && p.list[0].quantity <= availableOf(sku)) {
      const { order, quantity } = p.list.shift();
      const r = reservations.get(order);
      if (r) r.lines = merge([...r.lines, { sku, quantity }]);
      else reservations.set(order, { order, lines: [{ sku, quantity }], expiresAt: at + ttl });
    }
  }
  /** Ends what has expired, one after the other as time went by. */
  function tidy() {
    const now = clock();
    for (;;) {
      const due = [...reservations.values()]
        .filter((r) => r.expiresAt <= now)
        .sort((a, b) => a.expiresAt - b.expiresAt)[0];
      if (!due) return;
      reservations.delete(due.order);
      for (const l of due.lines) serve(l.sku, due.expiresAt);
    }
  }
  const change = (sku, by, reason, order) => {
    product(sku).onHand += by;
    history.push({
      at: clock(),
      sku,
      change: by,
      reason,
      ...(order === undefined ? {} : { order }),
    });
  };
  const give = (r) => structuredClone(r);

  return {
    stock(sku) {
      tidy();
      const k = key(sku);
      const onHand = products.get(k)?.onHand ?? 0;
      const reserved = reservedOf(k);
      return { sku: k, onHand, reserved, available: onHand - reserved };
    },

    receive(sku, quantity, unitCost) {
      quantityOf(quantity);
      tidy();
      const k = key(sku);
      const p = product(k);
      p.average = (p.onHand * p.average + quantity * unitCost) / (p.onHand + quantity);
      change(k, quantity, "received");
      serve(k);
    },

    reserve(order, lines, { ttl: own = ttl } = {}) {
      for (const l of lines) quantityOf(l.quantity);
      tidy();
      const wanted = merge(lines.map((l) => ({ sku: key(l.sku), quantity: l.quantity })));
      const there = reservations.get(order);
      if (there) {
        if (sameLines(there.lines, wanted)) return give(there);
        throw new WarehouseError("conflict", `order ${order} has another reservation`);
      }
      for (const l of wanted)
        if (products.get(l.sku)?.list.length || availableOf(l.sku) < l.quantity)
          throw new WarehouseError("stock", `not enough of ${l.sku}`);
      const r = { order, lines: wanted, expiresAt: clock() + own };
      reservations.set(order, r);
      return give(r);
    },

    extend(order, by) {
      tidy();
      const r = reservations.get(order);
      if (!r) throw new WarehouseError("unknown", `order ${order} has no reservation`);
      r.expiresAt = Math.max(r.expiresAt, clock() + by);
      return give(r);
    },

    ship(order, lines) {
      for (const l of lines ?? []) quantityOf(l.quantity);
      tidy();
      const r = reservations.get(order);
      if (!r) throw new WarehouseError("unknown", `order ${order} has no reservation`);
      const sent = lines
        ? merge(lines.map((l) => ({ sku: key(l.sku), quantity: l.quantity })))
        : r.lines.map((l) => ({ ...l }));
      for (const s of sent)
        if (s.quantity > (r.lines.find((l) => l.sku === s.sku)?.quantity ?? 0))
          throw new WarehouseError("shipment", `more ${s.sku} than is reserved`);
      for (const s of sent) {
        r.lines.find((l) => l.sku === s.sku).quantity -= s.quantity;
        change(s.sku, -s.quantity, "shipped", order);
      }
      r.lines = r.lines.filter((l) => l.quantity > 0);
      if (!r.lines.length) reservations.delete(order);
    },

    cancel(order) {
      tidy();
      const r = reservations.get(order);
      if (!r) return;
      reservations.delete(order);
      for (const l of r.lines) serve(l.sku);
    },

    wait(order, sku, quantity) {
      quantityOf(quantity);
      tidy();
      const k = key(sku);
      const p = product(k);
      p.list.push({ order, quantity });
      serve(k);
      return p.list.length;
    },

    adjust(sku, counted, reason) {
      if (counted !== 0) quantityOf(counted);
      tidy();
      const k = key(sku);
      const by = counted - product(k).onHand;
      if (by) change(k, by, reason);
      const gone = [];
      for (const r of [...reservations.values()].reverse()) {
        if (availableOf(k) >= 0) break;
        if (!r.lines.some((l) => l.sku === k)) continue;
        reservations.delete(r.order);
        gone.push(r);
      }
      for (const r of gone) for (const l of r.lines) serve(l.sku);
      serve(k);
      return gone.map((r) => r.order);
    },

    history(sku) {
      tidy();
      return structuredClone(history.filter((h) => h.sku === key(sku)));
    },

    value() {
      let sum = 0;
      for (const p of products.values()) sum += Math.floor(p.onHand * p.average + 0.5 + 1e-9);
      return sum;
    },

    save() {
      tidy();
      return structuredClone({ products: [...products], reservations: [...reservations], history });
    },
  };
}
