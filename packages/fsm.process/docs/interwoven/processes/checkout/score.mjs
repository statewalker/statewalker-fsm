// The key in code: what is compared with the reference, and what must hold in every case whatever the reference says.
const sorted = (l) => [...(l ?? [])].map(String).sort().join("+");
export function lines({ records, state }) {
  const out = [];
  const add = (r, key, grave) => out.push({ key, at: r.at, grave });
  for (const r of records) {
    const i = r.input;
    // "account-closed" is "the last mail": whether late news is still mailed after it, the text does not settle
    if (r.op === "mail.send" && i.kind !== "confirm-address" && i.kind !== "account-closed") {
      const erased = records.findLast(
        (x) => x.op === "accounts.erase" && x.input.email === i.to && x.at <= r.at,
      );
      const again = records.some(
        (x) =>
          x.input.kind === "confirm-address" &&
          x.input.to === i.to &&
          x.at > (erased?.at ?? 0) &&
          x.at <= r.at,
      );
      if (erased && !again) continue;
    }
    if (r.op === "mail.send")
      add(
        r,
        `mail ${i.kind} to ${i.to} about ${i.basket ?? "-"}${i.kind === "goods-short" ? ` (${sorted(i.data?.missing)})` : ""}`,
      );
    if (r.op === "orders.write")
      add(r, `order for ${i.basket} by ${i.email}, ${i.amount}, paid with ${i.payment}`, true);
    if (r.op === "courier.book") add(r, `parcel for ${i.basket}`, true);
    if (r.op === "payments.request") add(r, `request for ${i.basket}, ${i.amount}`);
    if (r.op === "accounts.erase") add(r, `account erased: ${i.email}`, true);
    if (r.op === "payments.refund" && r.answer.ok)
      add(r, `refund of ${i.payment}, ${i.amount}`, true);
  }
  const end = records.at(-1)?.at ?? 0;
  for (const [_id, h] of Object.entries(state.holds))
    if (h.held)
      out.push({
        key: `still held at the end: goods of ${h.basket}`,
        at: end,
        loose: true,
        grave: true,
        only: "extra",
      });
  for (const [id, p] of Object.entries(state.payments))
    if (p.stopped)
      out.push({ key: `request stopped: ${id}`, at: end, loose: true, only: "missing" });
  return out;
}
export function invariants({ records, state }) {
  const out = [];
  const say = (rule, what) => out.push({ rule, what });
  const by = (op) => records.filter((r) => r.op === op && r.answer.ok);
  const once = (rule, l) => {
    const seen = new Set();
    for (const x of l) seen.has(x) ? say(rule, x) : seen.add(x);
  };
  once(
    "one order for a basket",
    by("orders.write").map((r) => r.input.basket),
  );
  once(
    "one parcel for a basket",
    by("courier.book").map((r) => r.input.basket),
  );
  once(
    "money goes back once",
    by("payments.refund").map((r) => r.input.payment),
  );
  for (const r of by("orders.write")) {
    const p = state.payments[r.input.payment];
    if (!p || p.realAt > r.at) say("no order without money", r.input.basket);
  }
  for (const r of by("courier.book"))
    if (!by("orders.write").some((o) => o.input.basket === r.input.basket && o.at <= r.at))
      say("no parcel without an order", r.input.basket);
  for (const r of by("courier.book"))
    if (
      !Object.values(state.holds).some(
        (h) => h.basket === r.input.basket && h.at <= r.at && !(h.freedAt <= r.at),
      )
    )
      say("no parcel of goods that are not held", r.input.basket);
  const last = records.at(-1)?.at ?? 0;
  const kept = {};
  for (const [id, p] of Object.entries(state.payments))
    if (p.realAt < last && !(p.stopped && !p.slow) && !p.refunds.length) {
      kept[p.basket] ??= [];
      kept[p.basket].push(id);
    }
  for (const [b, l] of Object.entries(kept)) {
    if (l.length > 1) say("nobody pays twice", b);
    if (!by("orders.write").some((o) => o.input.basket === b))
      say("money kept without an order", b);
  }
  return out;
}
/** An empty basket that is ordered is no case: the text says nothing of it. */
export const fair = ({ records }) =>
  !records.some((r) => r.op === "payments.request" && !r.input.amount);
