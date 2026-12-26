// Paths' stand-in: a path per end, the loop's rounds (twice, bound, exit; repeat through a person) and each person's decline; a source with an expiry leaves
// its end without a path on every visit (the check's bound).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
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
async function readJson(call: Call, p: string): Promise<any> {
  try {
    return JSON.parse((await read(call, p)) ?? "");
  } catch {
    return undefined;
  }
}
const put = (call: Call, p: string, v: unknown) => call.files.write(p, [new TextEncoder().encode(typeof v === "string" ? v : `${JSON.stringify(v, null, 2)}\n`)]);
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
// What the stand-in reads: the source's own lines (markers of the sample's variants) and the owner's answers by id.
async function context(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const answers = list(await readJson(call, "/model/answers.json"));
  return { has: (line: string) => source.split("\n").includes(line), answered: (id: string) => answers.some((a) => a?.id === id) };
}

const ROUNDS = "Every draft goes through the assistant's check.";
const DECLINES = "A declined review closes the request, and a blank reason is asked again.";
const FAULT = "The paths' stage finds the chart wrong once.";
const INVENTED = "The lead re-edits the reason before sending it on.";
const RESUBMIT = "The lead may resubmit the reason as it stands.";
const PROOF = "The owner settles how the lead approves.";
// fz8 (small fixes): the paths pin no visits; the check ran them, and their traces say how often Draft was entered.
const SEEN = "The check counts the assistant's drafts.";
// fz8 (small fixes): the root declares dates (Detail's stand-in); Draft's row is keyed on it, and every path gives it.
const ANCESTOR = "The assistant drafts from the dates the request holds.";
// fz8 (small fixes): every event a person can take needs a path or a reason; the stand-in gives neither at first.
const PERSON_EVENTS = "Every answer of the lead and the head is taken by a path.";
export async function WritePaths(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  // fz7: in code style the paths run on Code's triggers, which the stage must find among its files (Code ran first);
  // the real agent would otherwise stub them to run its checks (fz6c/s1).
  if (call.inputs.style === "code" && !(await read(call, "/out/processes/Leave/triggers/leave.ts")))
    throw new Error("style code: no out/processes/Leave/triggers/leave.ts to run the paths on: the Code stage has not run before the paths");
  // The stand-in's blind spot, keyed by a line of the source: with it, the clock's end gets no path on any visit.
  const skip = new Set(source.includes("Expired requests are never reopened.") ? ["expired"] : []);
  const ends = list(model.states?.ends).map((e) => String(e.name)).filter((e) => !skip.has(e));
  const index: any[] = [];
  const written: string[] = [];
  // fz6: with declines the stage generates the decline paths; the stand-in answers the forms on its first end's path
  // and writes the re-ask path only once the check asks for it.
  const declines = source.includes(DECLINES);
  const reasonNow = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const add = async (name: string, expect: string, covers: string[], extra: Record<string, unknown> = {}) => {
    const file = `out/paths/${name}.json`;
    // With the rounds marker, the first end's path names the agent state it passes, so the stage writes its rounds paths.
    // fz6: its route names Draft only after a later state, its visits pinned at 2 (an implicit first visit).
    const route = source.includes(ROUNDS) && expect === ends[0] ? ["Review", "Draft:done"] : [];
    if (route.length && !source.includes(SEEN)) extra = { visits: { Draft: 2 }, ...extra };
    if (route.length && source.includes(SEEN)) await put(call, `/out/logs/check/${name}.trace.json`, { end: expect, steps: [], visits: { Review: 1, Draft: 2 } });
    const answers = declines && expect === ends[0] ? [{ request: "review", answer: { reason: "Covered." } }] : undefined;
    const params = source.includes(ANCESTOR) ? { params: { dates: "2027-01-04/2027-01-08" } } : {};
    await put(call, `/${file}`, { process: "Leave", expect, ...params, route, ...(answers ? { answers } : {}), ...extra });
    index.push({ file, expect, covers });
    written.push(file);
  };
  for (const e of ends) await add(e, e, [e]);
  // Under SEEN a second path through Draft to the same end, its route naming Draft once (its run enters it twice).
  if (source.includes(ROUNDS) && source.includes(SEEN) && ends[0]) await add("draft-again", ends[0], []);
  // The stand-in's other blind spot, keyed by a line of the source: on its first visit the person loop's repeat
  // path is left out (the check sends it back, the reason naming the cover).
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1] ?? "";
  const noRepeat = source.includes("The lead reads every note.") && !/:repeat/.test(reason);
  const states = list(model.states?.states);
  const throughPerson = (l: any) => states.some((s) => [l.from, l.back].includes(s.id) && s.kind === "person" && list(s.next).some((n) => ![l.from, l.back].includes(n.to)));
  for (const l of list(model.states?.loops)) {
    const to = ends[0] ?? "done";
    await add(`${l.item}-twice`, to, [`loop:${l.item}:twice`]);
    if (l.bound !== null && l.bound !== undefined) await add(`${l.item}-bound`, to, [`loop:${l.item}:bound`]);
    await add(`${l.item}-exit`, to, [`loop:${l.item}:exit`]);
    // fz7: with the lead's form pre-filled, the repeat resubmits the shown reason unchanged; under RESUBMIT the first
    // visit gets past the chart's re-ask with a changed third answer instead (fz6/s1), which CheckPaths refuses.
    const prefill = source.includes(INVENTED) || source.includes(RESUBMIT);
    const bent = source.includes(RESUBMIT) && !/re-asks Review|never resubmits Review/.test(reason);
    const repeat = !prefill
      ? {}
      : bent
        ? { route: ["Review:reask"], visits: { Review: 2 }, answers: [{ request: "review", answer: { reason: "Covered." } }, { request: "review", answer: { reason: "Covered." } }, { request: "review", answer: { reason: "Covered, checked again." } }] }
        : { route: ["Review:done"], visits: { Review: 2 }, answers: [{ request: "review", answer: { reason: "Covered." } }, { request: "review", answer: { reason: "Covered." } }] };
    if (throughPerson(l) && !noRepeat) await add(`${l.item}-repeat`, to, [`loop:${l.item}:repeat`], repeat);
  }
  if (!declines) for (const s of list(model.states?.states).filter((s) => s.kind === "person")) await add(`decline-${s.id}`, ends[ends.length - 1] ?? "done", [`decline:${s.id}`]);
  // fz7: the owner's answer decided Review:approved; the stand-in takes it only once the check names it.
  if (source.includes(PROOF) && /no path takes Leave\/Review:approved/.test(reason)) await add("answer-review-approved", ends[0] ?? "done", [], { route: ["Review:approved"] });
  // fz8: an event an answer decided that the check names untaken (a two-phase chart's HeadApproval decline): its path.
  for (const m of new Set([...reason.matchAll(/no path takes Leave\/(\w+):(\w+)/g)].map((m) => `${m[1]}:${m[2]}`)))
    if (!(source.includes(PROOF) && m === "Review:approved")) await add(`answer-${m.replace(":", "-").toLowerCase()}`, /declin/.test(m) ? (ends[ends.length - 1] ?? "done") : (ends[0] ?? "done"), [], { route: [m] });
  if (declines)
    for (const st of new Set([...reasonNow.matchAll(/"(\w+):reask"/g)].map((m) => m[1])))
      await add(`reask-${st.toLowerCase()}`, ends[0] ?? "done", [], { route: [`${st}:reask`], visits: { [st]: 2 } });
  // The stand-ins' rows for the agent states (the fixed player plays them), and the real-agent path.
  const agents = states.filter((s) => s.kind === "agent");
  if (agents.length) {
    const rows = Object.fromEntries(
      agents.map((s) => [
        s.id,
        source.includes(ANCESTOR)
          ? [{ when: { dates: "2027-01-04/2027-01-08" }, outputs: { event: "done", items: ["Ana takes the release notes."] } }]
          : [
              { when: { reason: { contains: "Name a taker" } }, outputs: { event: "done", items: ["Ana takes the release notes."] } },
              { attempt: 1, outputs: { event: "done", items: [] } },
              { outputs: { event: "done", items: ["Ana takes the release notes."] } },
            ],
      ]),
    );
    await put(call, "/out/processes/Leave/scripted/standins.json", rows);
    written.push("out/processes/Leave/scripted/standins.json");
    const file = "out/paths/real-leave.json";
    await put(call, `/${file}`, { process: "Leave", expect: ends[0] ?? "done", route: [] });
    index.push({ file, expect: ends[0] ?? "done", covers: [], real: true });
    written.push(file);
  }
  // A first round's world a later round drops (Verify sends the paths back): it must leave out/ with it.
  if (source.includes("The calendar may be offline.") && !(await read(call, "/previous.json"))) {
    await put(call, "/out/fixtures/first-world.md", "the first round's fake\n");
    written.push("out/fixtures/first-world.md");
  }
  // A whole outside world (a calendar service): its fake, which the coded stand-in's data must name.
  if (source.includes("The calendar is a service the assistant books through.")) {
    await put(call, "/out/fixtures/calendar/team.json", { entries: [] });
    written.push("out/fixtures/calendar/team.json");
  }
  // fz8 (small fixes): the stand-in's paths name few routes, so it excuses every event a person can take (a form
  // leaf's rule reading forms.*) in untaken; under PERSON_EVENTS it excuses none, and the check's refusal names the
  // untaken ones, which the answer-* paths above then take.
  const untaken: { pair: string; reason: string }[] = [];
  if (!source.includes(PERSON_EVENTS))
    for (const proc of ["Leave", "Task"]) {
      const chart = await readJson(call, `/out/processes/${proc}/process.fsm.json`);
      const walk = (st: any) => {
        if (!st?.agent && Array.isArray(st?.events))
          for (const r of st.events) if (/\bforms\./.test(String(r?.when ?? ""))) untaken.push({ pair: `${proc}/${st.key}:${r.event}`, reason: "the stand-in's paths take it without naming it in a route" });
        for (const k of list(st?.states)) walk(k);
      };
      if (chart) walk(chart);
    }
  await put(call, "/model/paths.json", { paths: index, ...(untaken.length ? { untaken } : {}) });
  // fz6: on its first round the stand-in finds the chart at fault and proves the fix (the parent's Detail children make it).
  const chartFault =
    source.includes(FAULT) && !(await read(call, "/previous.json"))
      ? { paths: [ends[0] ?? "done"], reason: "Leave's Review: the lead's form is never answered on this path.", fix: "Route Review:done to HeadApproval." }
      : undefined;
  return { outputs: { written, ...(chartFault ? { chartFault } : {}) }, summary: `${index.length} paths.` };
}
