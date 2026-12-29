import { facts, first, shared } from "../lib/facts.ts";

export const Trading = first(["shopClosed", { watch: shared("said-people"), holds: (d) => !!facts(d, "said-people").shopClosed }]);
