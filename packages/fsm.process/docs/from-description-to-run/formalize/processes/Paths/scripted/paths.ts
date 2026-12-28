// Paths' stand-in (v1.1, static verification: the hand cases' writer): a case for each rule the brief lists, making
// it hold. FAULT: on its first round the writer finds the chart at fault; PAST_WRITE_DEADLINE: the writer never
// returns (the caller's deadline passes), and Salvage plays what a real writer would have kept in keepDir.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const dec = new TextDecoder();
async function read(call: Call, p: string): Promise<string | undefined> {
  let out = "";
  let any = false;
  for await (const chunk of call.files.read(p)) {
    out += dec.decode(chunk, { stream: true });
    any = true;
  }
  return any ? out : undefined;
}
const put = (call: Call, p: string, v: unknown) =>
  call.files.write(p, [
    new TextEncoder().encode(typeof v === "string" ? v : `${JSON.stringify(v, null, 2)}\n`),
  ]);

const FAULT = "The paths' stage finds the chart wrong once.";
const PAST_WRITE_DEADLINE = "The paths' writer runs past its deadline.";
// The writer leaves its first round's cases short once (CheckCases sends it back).
const MISSES_CASE = "The cases' writer misses a case once.";
// The writer never gives the case (CheckCases fails three times: the stage's bound).
const NEVER_CASE = "The cases' writer never gives the head's case.";
export async function Salvage(call: Call) {
  const r = await WriteCases({ ...call, prompt: "" }, true);
  const written = r.outputs.written;
  return {
    outputs: { written, salvaged: `${written.length} kept files copied back` },
    summary: "Salvaged.",
  };
}
export async function WriteCases(call: Call, salvaging = false) {
  const source = (await read(call, "/source.md")) ?? "";
  const lines = source.split("\n");
  if (!salvaging && lines.includes(PAST_WRITE_DEADLINE))
    await new Promise((resolve) => setTimeout(resolve, 120000));
  const brief = (await read(call, "/model/brief.md")) ?? "";
  const reasonNow = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const asked = [...brief.matchAll(/^- (?:ERROR|warn) RULE NO CASE (\w+)\/(\w+): (\w+):/gm)];
  const cases: Record<string, any[]> = {};
  const skip =
    lines.includes(NEVER_CASE) ||
    (lines.includes(MISSES_CASE) && !/has no case of/.test(reasonNow));
  for (const [, , leaf, event] of asked.slice(skip ? 1 : 0))
    (cases[leaf] ??= []).some((c) => c.expect === event) ||
      cases[leaf].push({
        name: `the inputs ${event} needs`,
        forms: { head: { status: "answered", value: { days: 3 } } },
        vars: { balance: 10 },
        expect: event,
      });
  await put(call, "/out/processes/cases.json", cases);
  // v1.3: a hand path per end the brief lists, with the stand-in rows its agent states play (the sample's Leave).
  const ends = [...brief.matchAll(/^- end `(\w+)`$/gm)].map((m) => m[1]);
  const extra: string[] = [];
  if (ends.length) {
    const rows: Record<string, any[]> = JSON.parse(
      (await read(call, "/out/processes/Leave/scripted/standins.json")) ?? "{}",
    );
    for (const e of ends) {
      const p = `out/paths/${e}.json`;
      await put(call, `/${p}`, {
        process: "Leave",
        expect: e,
        params: {},
        route: ["Draft:done", `Review:${e}`],
        answers: [],
      });
      (rows.Draft ??= []).some((r) => r?.when?.path?.matches === `^${e}$`) ||
        rows.Draft.push({
          when: { path: { matches: `^${e}$` } },
          outputs: { event: "done" },
          files: { "note.md": "Ann takes the report." },
        });
      extra.push(p);
    }
    await put(call, "/out/processes/Leave/scripted/standins.json", rows);
    extra.push("out/processes/Leave/scripted/standins.json");
  }
  const chartFault =
    lines.includes(FAULT) && Number(call.inputs.round ?? 1) === 1
      ? {
          rules: ["Review:done"],
          reason: "Leave's Review: the lead's form is never answered on this path.",
          fix: "Route Review:done to HeadApproval.",
        }
      : undefined;
  return {
    outputs: {
      written: ["out/processes/cases.json", ...extra],
      ...(chartFault ? { chartFault } : {}),
    },
    summary: `${Object.keys(cases).length} leaves given cases.`,
  };
}
