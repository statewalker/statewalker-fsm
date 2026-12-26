#!/usr/bin/env node
// metrics.mjs <run dir> <wall seconds> <expert seconds> [<end>] -> metrics.json of one hybrid run, from the agent
// command's calls.jsonl (one line per call) and the driver's expert time.
//   machineSec = wall - expert; agentCalls: calls run by a model (code players excluded, listed as codeCalls);
//   reworkCalls: design turns after a send-back (a Check: or Review: reason) and the reviews after the first;
//   perStage: { calls, sec, costUsd, tokens, models }.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const [dir, wall, expert, end] = process.argv.slice(2);
const calls = readFileSync(join(dir, "calls.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const perStage = {};
const tok = { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 };
let cost = 0;
let agentCalls = 0;
let codeCalls = 0;
for (const c of calls) {
  const s = (perStage[c.state] ??= { calls: 0, sec: 0, costUsd: 0, tokens: { in: 0, out: 0, cacheRead: 0, cacheWrite: 0 }, models: {}, ends: [] });
  s.calls++;
  s.sec = Math.round((s.sec + (c.sec ?? 0)) * 10) / 10;
  s.costUsd = Math.round((s.costUsd + (c.costUsd ?? 0)) * 10000) / 10000;
  for (const [k, f] of [["in", "inputTokens"], ["out", "outputTokens"], ["cacheRead", "cacheReadTokens"], ["cacheWrite", "cacheWriteTokens"]]) {
    s.tokens[k] += c[f] ?? 0;
    tok[k] += c[f] ?? 0;
  }
  for (const m of c.models?.length ? c.models : [c.model]) s.models[m] = (s.models[m] ?? 0) + 1;
  s.ends.push(c.end + (c.event ? `:${c.event}` : "") + (c.resumed ? " (resumed)" : ""));
  cost += c.costUsd ?? 0;
  if (c.model === "code") codeCalls++;
  else agentCalls++;
}
// a design turn after the first is a rework unless it answers the owner (the driver logs the question rounds)
const designTurns = perStage.Design?.calls ?? 0;
const qRounds = existsSync(join(dir, "question-rounds")) ? Number(readFileSync(join(dir, "question-rounds"), "utf8")) : 0;
const reviews = perStage.Verify?.calls ?? 0;
const reworkCalls = Math.max(0, designTurns - 1 - qRounds) + Math.max(0, reviews - 1);
console.log(JSON.stringify({
  end, wallSec: Number(wall), expertSec: Number(expert), machineSec: Number(wall) - Number(expert),
  agentCalls, codeCalls, reworkCalls, designTurns, questionRounds: qRounds, reviews,
  costUsd: Math.round(cost * 100) / 100, tokens: tok, perStage,
}, null, 1));
