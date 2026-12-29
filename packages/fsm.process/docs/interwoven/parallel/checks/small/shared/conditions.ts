import { type Condition, facts, type View } from "./facts.ts";
export const light = (d: View) => facts(d, "light").light ?? { v: "off", n: 0, list: [] };
export const LIGHT = ["shared:/light.json"];
export const go: Condition = { watch: ["shared:/light.json"], holds: (d) => light(d).v === "go" };
export const raceIs = (mine: boolean): Condition => ({
  watch: ["shared:/race.json", "var:word"],
  holds: (d) => { const w = facts(d, "race").race?.is; return !!w && (w === d.get("var:word")) === mine; },
});
