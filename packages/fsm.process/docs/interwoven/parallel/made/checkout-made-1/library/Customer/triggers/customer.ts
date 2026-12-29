import { account, OPEN_FILES, somethingOpen } from "../lib/conditions.ts";
import { answered, facts, first, inOrder, shared } from "../lib/facts.ts";

const email = (d) => d.get("var:email");
const acct = (d) => facts(d, "said-accounts")[email(d)];
const closing = (d, gen) => facts(d, "closing")[account(email(d), gen)]?.is;

// mails first: "account-closed" is the last one
export const Idle = inOrder(
  ["mail", {
    watch: [...shared("said-accounts"), "var:email"],
    holds: (d) => {
      const m = acct(d)?.out.find((m) => m.n > (d.get("var:seen") ?? 0));
      return !!m && { n: m.n, mail: m };
    },
  }],
  ["over", {
    watch: [...shared("said-accounts", "closing"), ...OPEN_FILES, "var:email", "clock"],
    holds: (d) => {
      const a = acct(d);
      return !!a && closing(d, a.gen) === "asked" && !somethingOpen(d, email(d), a.gen) && { gen: a.gen };
    },
  }],
);
export const Send = first(["sent", answered("mail")]);
const is = (what) => ({
  watch: [...shared("closing"), "var:email", "var:gen"],
  holds: (d) => closing(d, d.get("var:gen")) === what,
});
export const Decide = first(["closed", is("closed")], ["kept", is("kept")]);
export const Erase = first(["erased", answered("erase")]);
export const Goodbye = first(["sent", answered("goodbye")]);
