import { first } from "../lib/facts.ts";

export const Open = first(["closed", { watch: ["clock"], holds: () => false }]);
