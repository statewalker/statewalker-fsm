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

export async function WritePaths(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const source = (await read(call, "/source.md")) ?? "";
  // The stand-in's blind spot, keyed by a line of the source: with it, the clock's end gets no path on any visit.
  const skip = new Set(source.includes("Expired requests are never reopened.") ? ["expired"] : []);
  const ends = list(model.states?.ends).map((e) => String(e.name)).filter((e) => !skip.has(e));
  const index: any[] = [];
  const written: string[] = [];
  const add = async (name: string, expect: string, covers: string[]) => {
    const file = `out/paths/${name}.json`;
    await put(call, `/${file}`, { process: "Leave", expect, route: [] });
    index.push({ file, expect, covers });
    written.push(file);
  };
  for (const e of ends) await add(e, e, [e]);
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
    if (throughPerson(l) && !noRepeat) await add(`${l.item}-repeat`, to, [`loop:${l.item}:repeat`]);
  }
  for (const s of list(model.states?.states).filter((s) => s.kind === "person")) await add(`decline-${s.id}`, ends[ends.length - 1] ?? "done", [`decline:${s.id}`]);
  await put(call, "/model/paths.json", { paths: index });
  return { outputs: { written }, summary: `${index.length} paths.` };
}
