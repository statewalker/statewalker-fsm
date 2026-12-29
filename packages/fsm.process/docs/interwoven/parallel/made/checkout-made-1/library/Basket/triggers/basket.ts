import { account, confirmed, expired, KEPT, paidWith, PAY, RETURN, wishes } from "../lib/conditions.ts";
import { answered, facts, first, shared } from "../lib/facts.ts";

const id = (d) => d.get("var:basket");
const of = (d, file) => facts(d, file)[id(d)];
const said = (d) => of(d, "said-baskets");
const status = (d) => of(d, "baskets");
const money = (d) => of(d, "money");
const BASKET = (...files) => [...shared(...files), "var:basket"];
const never = { watch: ["clock"], holds: () => false };

/** Has it been written down? */
const written = (file, test) => first(["done", { watch: [...BASKET(file), "var:p", "var:wishN", "var:refused", "var:payment"], holds: (d) => !!test(d) }]);

/** The mail is sent, or none goes out because the account is closed. */
const told = (job) => first(["told", {
  watch: [`job:${job}`, ...shared("closing"), "var:email", "var:gen"],
  holds: (d) =>
    d.get(`job:${job}`)?.status === "done" ||
    facts(d, "closing")[account(d.get("var:email"), d.get("var:gen"))]?.is === "closed",
}]);

export const Shopping = first(
  ["toss", {
    watch: [...BASKET("said-baskets", "baskets"), "clock"],
    holds: (d) => {
      const s = said(d);
      if (s?.touched !== undefined) d.reached(s.touched + KEPT);
      return expired(s, status(d), d.now());
    },
  }],
  ["order", {
    watch: BASKET("said-baskets", "baskets", "said-owners", "said-accounts", "closing"),
    holds: (d) => {
      const s = said(d);
      if (!s?.items?.length || !wishes(s, status(d))) return false;
      const owner = of(d, "said-owners");
      if (!owner) return false;
      const acct = facts(d, "said-accounts")[owner.email];
      if (acct?.gen !== owner.gen || !acct.confirmed) return false;
      if (facts(d, "closing")[account(owner.email, owner.gen)]?.is === "closed") return false;
      return {
        wishN: s.orderN, base: s.orderN, email: owner.email, gen: owner.gen,
        items: s.items.map(({ sku, qty }) => ({ sku, qty })),
        amount: Math.round(s.items.reduce((sum, i) => sum + i.qty * i.price, 0) * 100) / 100,
      };
    },
  }],
);

export const Gone = first(["closed", never]);
export const Done = first(["closed", never]);

const cancelledSince = (d) => (said(d)?.cancelN ?? 0) > d.get("var:base");

const holdShort = (test) => ({
  watch: ["job:hold", ...BASKET("said-baskets"), "var:base"],
  holds: (d) => {
    const job = d.get("job:hold");
    return job?.status === "done" && !job.outcome.ok && test(d, job.outcome);
  },
});
export const Hold = first(
  ["held", answered("hold", (a) => a.ok && { hold: a.hold })],
  ["dropWish", holdShort((d) => cancelledSince(d))],
  ["short", holdShort((d, a) => ({ missing: a.missing }))],
);
export const Forget = written("baskets", (d) => status(d)?.used >= d.get("var:wishN"));
export const Short = told("short");
export const Close = written("baskets", (d) => status(d)?.phase === "held");

function last(d) {
  return money(d)?.reqs?.at(-1);
}
const lastRejected = (d) => !!facts(d, "said-payments")[last(d)]?.rejected;
/** The request that could still be paid, or null. */
function openRequest(d) {
  const p = last(d);
  const payments = facts(d, "said-payments");
  return p && !payments[p]?.rejected && !confirmed(money(d), payments, p) ? p : null;
}
const MONEY = BASKET("money", "said-payments");
export const Await = first(
  ["cancel", { watch: [...BASKET("said-baskets", "money", "said-payments"), "var:base"], holds: (d) => cancelledSince(d) && { open: openRequest(d) } }],
  ["paid", { watch: MONEY, holds: (d) => !!paidWith(money(d), facts(d, "said-payments")) }],
  ["timeout", { watch: [...MONEY, "clock"], holds: (d) => !!money(d)?.firstAt && d.reached(money(d).firstAt + PAY) && { open: openRequest(d) } }],
  ["lastRejected", { watch: MONEY, holds: (d) => (money(d)?.reqs?.length ?? 0) >= 3 && lastRejected(d) }],
  ["rejected", { watch: MONEY, holds: (d) => !!last(d) && lastRejected(d) && !money(d).told?.[last(d)] && { p: last(d) } }],
  ["ask", {
    watch: MONEY,
    holds: (d) => (!last(d) || !!money(d).told?.[last(d)]) && { try: (money(d)?.reqs?.length ?? 0) + 1, askedAt: d.now() },
  }],
);

export const Request = first(["asked", answered("request", (a) => ({ p: a.payment }))]);
export const Record = written("money", (d) => money(d)?.reqs?.includes(d.get("var:p")));
export const Rejected = told("rejected");
export const Told = written("money", (d) => money(d)?.told?.[d.get("var:p")]);

/** The request `var:open` is stopped, if there is one. */
const stopped = (name, to) => ({
  watch: [`job:${name}`, "var:open"],
  holds: (d) => {
    if (!d.get("var:open")) return to({ ok: true }, d);
    const job = d.get(`job:${name}`);
    return job?.status === "done" && to(job.outcome, d);
  },
});
export const StopCancel = first(["stopped", stopped("stop", (a, d) => ({ refused: a.ok ? null : d.get("var:open") }))]);
export const Unpaid = written("money", (d) => money(d)?.returnAll);
export const FreeCancel = first(["freed", answered("free")]);
export const TellCancelled = told("cancelled");

export const StopDrop = first(
  ["stopped", stopped("stop", (a) => a.ok)],
  ["already", stopped("stop", (a, d) => !a.ok && { refused: d.get("var:open") })],
);
export const Seen = written("money", (d) => money(d)?.seen?.[d.get("var:refused")]);
export const FreeDrop = first(["freed", answered("free")]);
export const TellDropped = told("dropped");
export const Dropped = first(["late", { watch: MONEY, holds: (d) => !!paidWith(money(d), facts(d, "said-payments")) }]);
export const Rehold = first(
  // a cancel of what was dropped does nothing, also once the order has come to life again
  ["held", { ...answered("rehold", (a, d) => a.ok && { hold: a.hold, base: facts(d, "said-baskets")[id(d)].cancelN ?? 0 }), watch: ["job:rehold", ...BASKET("said-baskets")] }],
  ["short", answered("rehold", (a) => !a.ok)],
);
export const Revive = written("baskets", (d) => status(d)?.phase === "held");
export const GiveBack = written("money", (d) => money(d)?.returnAll);

export const Paid = first(["done", {
  watch: MONEY,
  holds: (d) => {
    const m = money(d);
    if (!m?.keep) return false;
    const p = openRequest(d);
    return { payment: m.keep, open: p !== m.keep ? p : null };
  },
}]);
export const StopOther = first(["stopped", stopped("stop-other", (a, d) => ({ refused: a.ok ? null : d.get("var:open") }))]);
export const Write = first(["written", answered("write", (a) => ({ order: a.order }))]);
export const Confirm = told("confirmed");
export const Book = first(["booked", answered("book", (a) => ({ parcel: a.parcel }))]);

const PARCEL = [...shared("said-parcels"), "var:parcel"];
const parcel = (d) => facts(d, "said-parcels")[d.get("var:parcel")] ?? {};
const undeliverable = { watch: PARCEL, holds: (d) => !!parcel(d).undeliverable };
const delivered = { watch: PARCEL, holds: (d) => !!parcel(d).delivered };
const returned = { watch: BASKET("said-baskets"), holds: (d) => said(d)?.returnedAt !== undefined };
const collected = { watch: PARCEL, holds: (d) => !!parcel(d).collected };
const cancel = { watch: [...BASKET("said-baskets"), "var:base"], holds: (d) => cancelledSince(d) && { base: said(d).cancelN } };

export const Ship = first(["undeliverable", undeliverable], ["delivered", delivered], ["returned", returned], ["collected", collected], ["cancel", cancel]);
export const Recall = first(
  ["recalled", answered("recall", (a) => a.ok && { refused: null })],
  ["collected", answered("recall", (a) => !a.ok)],
);
export const OnWay = told("on-its-way");
export const Transit = first(["undeliverable", undeliverable], ["delivered", delivered], ["returned", returned], ["cancel", cancel]);
export const TooLate = told("too-late");

const deadline = (d) => parcel(d).delivered + RETURN;
const SENT_BACK = [...PARCEL, ...BASKET("said-baskets")];
const late = { watch: SENT_BACK, holds: (d) => said(d)?.returnedAt >= deadline(d) };
export const Delivered = first(
  ["inTime", { watch: SENT_BACK, holds: (d) => said(d)?.returnedAt < deadline(d) }],
  ["late", late],
  ["cancel", cancel],
  ["over", { watch: [...SENT_BACK, "clock"], holds: (d) => d.reached(deadline(d)) && said(d)?.returnedAt === undefined }],
);
export const Kept = first(["late", late], ["cancel", cancel]);
export const Refuse = told("return-refused");
export const Refused = first(["cancel", cancel]);
export const Back = written("money", (d) => money(d)?.back?.[d.get("var:payment")]);
