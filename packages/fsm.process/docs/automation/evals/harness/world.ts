// The outside systems of one run, all invented: what they hold, what they do, and what goes wrong (cases.ts).
import type { Answer } from "../../engine/calls.ts";
import type { Ask, Case, Effect, Json, Seen } from "../cases.ts";

const ok = (output: Json): Answer => ({ status: "ok", output });
const no = (code: string, message: string): Answer => ({ status: "refused", code, message });

/** What each operation does to what the systems hold. */
const DOES: Record<string, (s: Json, input: Json) => Answer> = {
  "shop.order": (s, i) =>
    s.orders[i.id] ? ok(s.orders[i.id]) : no("not_found", `no order ${i.id}`),
  "shop.note": (s, i) => (s.orders[i.order] ? ok({ id: "n-1" }) : no("not_found", "no such order")),
  "payments.refunds": (s, i) =>
    ok({
      refunds: (s.refunds ?? [])
        .filter((r: Json) => r.order === i.order)
        .map(({ id, amount }: Json) => ({ id, amount })),
    }),
  "payments.refund": (s, i) => {
    s.refunds ??= [];
    const id = `rf-${s.refunds.length + 1}`;
    s.refunds.push({ id, order: i.order, amount: i.amount });
    return ok({ id });
  },
  "ledger.supplier": (s, i) => {
    const vat = String(i.vat)
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase();
    return s.suppliers[vat] ? ok(s.suppliers[vat]) : no("not_found", `no supplier ${i.vat}`);
  },
  "ledger.invoices": (s, i) =>
    ok({
      invoices: (s.booked ?? [])
        .filter((b: Json) => b.supplier === i.supplier && b.number === i.number)
        .map(({ entry, number, total }: Json) => ({ entry, number, total })),
    }),
  "ledger.book": (s, i) => {
    s.booked ??= [];
    const entry = `E-${s.booked.length + 1}`;
    s.booked.push({ entry, ...i });
    return ok({ entry });
  },
  "crm.customer": (s, i) =>
    s.customers[i.id] ? ok(s.customers[i.id]) : no("not_found", "no such customer"),
  "crm.changed": (s) => ok({ customers: s.customers }),
  "desk.sort": () => ok({ ok: true }),
  "desk.close": () => ok({ ok: true }),
  "pager.page": () => ok({ ok: true }),
  "news.put": (s, i) => {
    if (!/^[^@\s]+@[^@\s]+$/.test(i.email)) return no("bad_address", `${i.email} is no address`);
    s.list[i.id] = i.email;
    return ok({ ok: true });
  },
  "news.remove": (s, i) => {
    delete s.list[i.id];
    return ok({ ok: true });
  },
  "mail.send": (_, i) =>
    /^[^@\s]+@[^@\s]+$/.test(i.to) ? ok({ id: "m" }) : no("bad_address", `${i.to} is no address`),
};
/** The operations that know a key: the same key does nothing a second time. */
const KEYED = ["shop.note", "mail.send"];

export type World = ReturnType<typeof createWorld>;

export function createWorld(c: Case, start: number) {
  const state = structuredClone(c.state ?? {});
  const effects: Effect[] = [];
  const asks: Ask[] = [];
  const counts: Record<string, number> = {};
  const known = new Map<string, Answer>();
  const faults = [...(c.faults ?? [])];
  let now = start;
  let downUntil: number | undefined;
  let toSystem = 0;
  let requests = 0;
  let stop: (() => void) | undefined;
  let second = 0;
  let inSecond = 0;

  async function call(operation: string, input: Json, key?: string): Promise<Answer> {
    requests++;
    const does = DOES[operation];
    if (!does) return no("no_operation", `there is no operation ${operation}`);
    const system = operation.split(".")[0];
    if (c.down?.system === system) {
      toSystem++;
      if (toSystem >= c.down.from) downUntil ??= now + c.down.minutes * 60_000;
      if (downUntil !== undefined && now < downUntil) throw new Error("connection refused");
    }
    if (system === "news") {
      const s = Math.floor(performance.now() / 1000);
      if (s !== second) [second, inSecond] = [s, 0];
      if (++inSecond > 25)
        return { status: "busy", retryAfter: 1000, message: "too many calls: at most 25 a second" };
    }
    counts[operation] = (counts[operation] ?? 0) + 1;
    const f = faults.find(
      (x) =>
        x.op === operation && (typeof x.play === "object" || (x.nth ?? 1) === counts[operation]),
    );
    if (typeof f?.play === "object") return no(f.play.refuse, f.play.refuse.replace(/_/g, " "));
    if (f?.play === "fail") throw new Error("the system answered with an error 503");
    const again = key && KEYED.includes(operation) ? known.get(`${operation} ${key}`) : undefined;
    const answer = again ?? does(state, input);
    if (!again && answer.status === "ok") effects.push({ at: now, op: operation, input });
    if (key && answer.status === "ok") known.set(`${operation} ${key}`, answer);
    if (f?.play === "lost") throw new Error("timed out: no answer after 30 seconds");
    if (f?.play === "stop") {
      stop?.();
      return new Promise(() => {});
    }
    return answer;
  }
  return {
    call,
    ask(to: string, text: string) {
      asks.push({ at: now, to, text });
    },
    /** Called when the machine that made a call is to be restarted. */
    onStop(f: () => void) {
      stop = f;
    },
    set now(t: number) {
      now = Math.max(now, t);
    },
    get now() {
      return now;
    },
    get requests() {
      return requests;
    },
    seen: (ends: string[]): Seen => ({ effects, asks, start, state, ends }),
  };
}
