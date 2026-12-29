import { call } from "../../lib/facts.ts";
export const TellCook = (ctx) => void call(ctx, "mail", "mail.send", { to: "cook", kind: "cook-now", for: ctx.variables.guest }, `cook:${ctx.variables.guest}`);
