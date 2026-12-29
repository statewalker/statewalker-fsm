import { send } from "../../lib/send.ts";

// `told` ends with the one that is being sent: it names the act
const write = (ctx) => send(ctx, "letter", ctx.variables.member, ctx.variables.letter, `${ctx.variables.member}:${ctx.variables.told.at(-1)}`);
export const Inviting = write;
export const OfAMotion = write;
export const Reminding = write;
export const InvitingAgain = write;
export const SendingMinutes = write;
export const OfTheirProxy = write;
export const OfTheirTask = write;
