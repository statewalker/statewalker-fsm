// Stand-in of SpecCheck: the judgment a real reviewer makes, keyed by the spec it reads in `spec`.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};

export async function SpecCheck(call: Call) {
  const attempt = input(call.prompt, "attempt") ?? 1;
  const spec = String(input(call.prompt, "spec") ?? "");
  const requirements = spec.split("\n").filter((l) => l.startsWith("- "));
  let missing: string[] = [];
  let wrong: string[] = [];
  const creep = ['`src/retry.ts` (hunk `retry<T>(fn: () => Promise<T>, n: number`): a retry wrapper no requirement asks for'];
  if (requirements.length > 20) {
    // A spec with sixty endpoints, none implemented: every one is listed, over the limit on every attempt.
    missing = requirements.map((r) => `"${r.slice(2)}": not implemented anywhere in the diff`);
  } else {
    const remaining = requirements.find((r) => /remaining\(\)/.test(r));
    const thrown = requirements.find((r) => /RateLimitError/.test(r));
    if (remaining) missing.push(`"${remaining.slice(2)}": \`src/limiter.ts\` has no \`remaining()\``);
    if (thrown) wrong.push(`"${thrown.slice(2)}": \`src/limiter.ts\` returns \`false\` instead of throwing`);
  }
  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`) : ["- none"]);
  const report = ["### Missing or partial", ...list(missing), "### Scope creep", ...list(creep), "### Implemented wrong", ...list(wrong)].join("\n") + "\n";
  await call.files.write("/report.md", enc(report));
  const all = [...wrong, ...missing, ...creep];
  return { outputs: { reviewedAttempt: attempt, findingCount: all.length, worst: all[0] ?? "none" }, summary: `${all.length} findings.` };
}
