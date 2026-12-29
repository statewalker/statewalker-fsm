// The model of each tier, as the engine's agent adapter has it (src/node/cli-agent/presets.ts).
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../../../../src/node/cli-agent/presets.ts", import.meta.url),
  "utf8",
);
const block = /CLAUDE_TIERS = \{([\s\S]*?)\}/.exec(source)[1];
export const TIERS = Object.fromEntries(
  [...block.matchAll(/(\w+): "([^"]+)"/g)].map((m) => [m[1], m[2]]),
);
