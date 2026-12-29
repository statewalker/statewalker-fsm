import { account, due } from "../lib/conditions.ts";
import { answered, facts, first, shared } from "../lib/facts.ts";

const money = (d) => facts(d, "money")[d.get("var:basket")];

export const Watch = first(["owed", {
  watch: [...shared("money", "said-payments", "baskets"), "var:basket"],
  holds: (d) => {
    const m = money(d);
    const p = due(m, facts(d, "said-payments"));
    if (!p) return false;
    const s = facts(d, "baskets")[d.get("var:basket")];
    return { p, silent: m.silent === p, amount: m.amount, email: s.email, gen: s.gen };
  },
}]);
export const Refund = first(["refunded", answered("refund")]);
export const Tell = first(["told", {
  watch: ["job:mail", ...shared("closing"), "var:silent", "var:email", "var:gen"],
  holds: (d) =>
    d.get("var:silent") === true ||
    d.get("job:mail")?.status === "done" ||
    facts(d, "closing")[account(d.get("var:email"), d.get("var:gen"))]?.is === "closed",
}]);
export const Mark = first(["marked", {
  watch: [...shared("money"), "var:basket", "var:p"],
  holds: (d) => !!money(d)?.done?.[d.get("var:p")],
}]);
