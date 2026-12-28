// Paths's handlers (v1.1, static verification: the hand cases' writer): the parent's files in as a map, the written
// files out as one shared JSON file.
type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  enteredReason?: string;
  previousReason?: string;
  files: {
    read(p: string): Promise<string | undefined>;
    write(p: string, c: string): Promise<void>;
  };
  shared: {
    read(p: string): Promise<Shared | undefined>;
    write(p: string, c: string, o?: { version?: string }): Promise<string>;
  };
};
// Read first: an existing shared file is overwritten only with its current version.
async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text)
    await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const parse = (t: string | undefined): any => {
  try {
    return t?.trim() ? JSON.parse(t) : undefined;
  } catch {
    return undefined;
  }
};

// The rules the static check could not prove (its NO CASE lines naming processes/cases.json, or unproved), from the
// parent's static.txt and the reason: `{ leaf, event, line }` once each.
const NEEDS_CASE =
  /^(?:ERROR|warn)\s+RULE\s+NO CASE\s+(\S+): (\w+): (.*(?:give a case in processes\/cases\.json|unproved).*)$/;
function askedCases(texts: string[]): { leaf: string; event: string; line: string }[] {
  const out = new Map<string, { leaf: string; event: string; line: string }>();
  for (const t of texts)
    for (const raw of t.split("\n")) {
      const l = NEEDS_CASE.exec(raw.trim());
      if (l && !out.has(`${l[1]}:${l[2]}`))
        out.set(`${l[1]}:${l[2]}`, {
          leaf: l[1],
          event: l[2],
          line: raw.trim().replace(/ {2,}/g, " "),
        });
    }
  return [...out.values()];
}

// v1.3 (v12/s3, v12/s4: ends no passing path proved): the ends the parent's Verify names, which no generated path
// reaches; the writer gives each a hand path and the stand-in rows its agent states play.
const ENDS_ASKED = /hand path for each end no passing path reaches: ([^.]+)\./;
function askedEnds(texts: string[]): string[] {
  const out = new Set<string>();
  for (const t of texts) {
    const m = ENDS_ASKED.exec(t);
    if (m) for (const e of m[1].split(",").map((x) => x.trim())) if (/^\w+$/.test(e)) out.add(e);
  }
  return [...out];
}
// What the writer may publish: the hand cases, hand paths (never a generated gen-* one) and stand-in rows.
const HAND_FILE =
  /^out\/(processes\/cases\.json|paths\/(?!gen-)[A-Za-z0-9_.-]+\.json|processes\/[A-Za-z0-9_]+\/scripted\/standins\.json)$/;

export async function Prepare(ctx: Ctx) {
  if (ctx.variables.previous)
    await ctx.files.write("previous.json", `${JSON.stringify(ctx.variables.previous, null, 2)}\n`); // a later round: the last result and why
  const files: Record<string, string> = ctx.variables.files ?? {};
  for (const [p, t] of Object.entries(files)) await ctx.files.write(p, String(t));
  ctx.variables.given = Object.keys(files);
  await ctx.files.write("model/brief.md", brief(files, String(ctx.variables.reason ?? "")));
}
// The rules to give cases, and each leaf's asks, outputs and rules, so the writer reads one short file.
function brief(files: Record<string, string>, reason: string): string {
  const asked = askedCases([files["out/logs/check/static.txt"] ?? "", reason]);
  const out: string[] = [
    "# Brief (generated from the static check and the charts)",
    "",
    "## Cases to write (out/processes/cases.json)",
    "",
  ];
  for (const a of asked) out.push(`- ${a.line}`);
  if (!asked.length) out.push("- (none named: the reason above says what to give)");
  // v1.3: the ends to prove with a hand path, and the agent states whose stand-in rows such a path needs
  const ends = askedEnds([reason]);
  out.push(
    "",
    "## Ends to prove (out/paths/<end>.json, rows in out/processes/<Process>/scripted/standins.json)",
    "",
  );
  for (const e of ends) out.push(`- end \`${e}\``);
  if (!ends.length) out.push("- (none)");
  for (const [path, text] of Object.entries(files)) {
    const m = /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(path);
    const chart = ends.length && m && parse(text);
    if (!chart) continue;
    const agents: string[] = [];
    const walk = (x: any) => {
      for (const k of list(x?.states)) {
        if (k?.agent && !list(k.states).length)
          agents.push(
            `${k.key} (outputs ${
              list(k.outputs?.variables)
                .map((v: any) => v.name)
                .join(", ") || "none"
            })`,
          );
        walk(k);
      }
    };
    walk(chart);
    if (agents.length) out.push(`- ${m[1]}'s agent states: ${agents.join("; ")}`);
  }
  const leaves = new Set(asked.map((a) => a.leaf.split("/").pop()));
  for (const [path, text] of Object.entries(files)) {
    const m = /^out\/processes\/([^/]+)\/process\.fsm\.json$/.exec(path);
    const chart = m && parse(text);
    if (!chart) continue;
    const walk = (x: any) => {
      for (const k of list(x?.states)) {
        if (leaves.has(String(k.key)) && !k.states?.length) {
          const outs = (k.outputs?.variables ?? []).map(
            (v: any) => `${v.name}${v.required === false ? "?" : ""}`,
          );
          const asks = Object.entries(k.asks ?? {}).map(
            ([id, a]: [string, any]) =>
              `${id}(${Object.keys(a?.schema?.properties ?? {}).join(", ")})`,
          );
          out.push(
            "",
            `## ${m[1]}/${k.key}${asks.length ? `: asks ${asks.join("; ")}` : ""}${outs.length ? `, outputs ${outs.join(", ")}` : ""}`,
            "",
          );
          const events = Array.isArray(k.events) ? k.events : [];
          for (const r of events)
            out.push(`- \`${r.event}\`${r.when ? ` when \`${r.when}\`` : ""}`);
        }
        walk(k);
      }
    };
    walk(chart);
  }
  return `${out.join("\n")}\n`;
}
// Every rule the brief lists has a case expecting its event.
export async function CheckCases(ctx: Ctx) {
  const problems: string[] = [];
  const asked = askedCases(
    [(await ctx.files.read("model/brief.md")) ?? ""].map((b) =>
      b
        .split("\n")
        .filter((l) => l.startsWith("- "))
        .map((l) => l.slice(2))
        .join("\n"),
    ),
  );
  const written = list(ctx.variables.written).map(String);
  if (asked.length) {
    const cases = parse(await ctx.files.read("out/processes/cases.json"));
    if (!cases || typeof cases !== "object")
      problems.push(
        `out/processes/cases.json is missing or not JSON: give a case for ${asked.map((a) => `${a.leaf}:${a.event}`).join(", ")}`,
      );
    else {
      if (!written.includes("out/processes/cases.json"))
        problems.push("out/processes/cases.json is not in written");
      for (const a of asked) {
        const own = [...list(cases[a.leaf]), ...list(cases[a.leaf.split("/").pop() ?? ""])];
        if (!own.some((c: any) => String(c?.expect) === a.event))
          problems.push(
            `out/processes/cases.json has no case of ${a.leaf} expecting ${a.event}: give the inputs that make its rule hold`,
          );
      }
    }
  }
  // v1.3: a hand path per asked end, expecting it; stand-in rows that read as JSON
  const ends = askedEnds([String(ctx.variables.reason ?? "")]);
  for (const e of ends) {
    const own = written.filter((p) => /^out\/paths\/(?!gen-)[^/]+\.json$/.test(p));
    let found = false;
    for (const p of own)
      if (String(parse(await ctx.files.read(p))?.expect ?? "") === e) found = true;
    if (!found)
      problems.push(
        `no hand path in written (out/paths/<name>.json) expects the end ${e}: write one, with its route and the stand-in rows its agent states play`,
      );
  }
  for (const p of written.filter((x) => /\/scripted\/standins\.json$/.test(x)))
    if (typeof parse(await ctx.files.read(p)) !== "object")
      problems.push(`${p} is missing or not JSON: { "<State>": [ { "when"?, "outputs", ... } ] }`);
  ctx.variables.caseProblems = [...new Set(problems)];
}
export async function Publish(ctx: Ctx) {
  const files: Record<string, string> = {};
  for (const p of list(ctx.variables.written)) {
    const t = await ctx.files.read(String(p));
    if (t !== undefined && HAND_FILE.test(String(p))) files[String(p)] = t;
  }
  // A chart fault the writer found: the parent's Build sends it to Draw (the phases its states name).
  const fault = ctx.variables.chartFault;
  const chartFault =
    fault && typeof fault === "object" && String((fault as any).reason ?? "").trim()
      ? fault
      : undefined;
  // v1.1: after a salvage, why the writer stopped and what the check still found, for the parent's RESULT.md.
  const salvage = String(ctx.variables.salvage ?? "").trim();
  const extra = salvage
    ? { salvaged: salvage, problems: list(ctx.variables.caseProblems).map(String) }
    : {};
  await share(
    ctx,
    "build/paths.json",
    JSON.stringify({
      round: ctx.variables.round,
      files,
      ...(chartFault ? { chartFault } : {}),
      ...extra,
    }),
  );
  ctx.variables.published = "build/paths.json@" + ctx.variables.round;
}
// v1.1 (fz8/s3: the writer ran out of time and none of its files reached the engine): why the writer stopped; Salvage
// then copies back what it kept in keepDir, and the check goes on with it.
export async function TimedOut(ctx: Ctx) {
  const reason = String(ctx.enteredReason ?? ctx.previousReason ?? "").trim();
  ctx.variables.salvage = `WriteCases ${reason ? `stopped (${reason.slice(0, 300)})` : "ran out of time"}`;
}
export async function Stopped(ctx: Ctx) {
  const reason = ctx.enteredReason ?? ctx.previousReason ?? "the check failed three times";
  await share(ctx, "failures/paths.md", reason);
  ctx.variables.stopped = reason;
}
