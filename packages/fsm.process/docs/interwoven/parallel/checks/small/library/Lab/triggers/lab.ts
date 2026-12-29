import { first } from "../lib/facts.ts";
export const On = first(["closed", { watch: ["shared:/light.json"], holds: () => false }]);
