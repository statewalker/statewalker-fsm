// The state machine: the Formalizer's library on the engine's Node host, its calls made by code (automation/engine).

import { readFileSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { type AgentAdapter, createAgents } from "../../../../src/agents/index.ts";
import { buildLibrary, manualClock, singleUserPolicy } from "../../../../src/index.ts";
import {
  cliAdapter,
  createNodeHost,
  type HostedRun,
  nodeBundler,
  type OpenRequest,
  readLibrary,
} from "../../../../src/node/index.ts";
import { createCalls, withOperations } from "../../engine/calls.ts";
import { deliver } from "../../engine/host.ts";
import { operationsOf } from "../../engine/operations.ts";
import { withStandard } from "../../engine/standard.ts";
import type { Json } from "../cases.ts";
import type { Reply, SideOptions, Work } from "./side.ts";

/** Who a role is: by a person's name in the role's id or description. */
function personOf(library: Json, role: string, people: string[]) {
  const text = JSON.stringify([
    role,
    library.roles?.find?.((r: Json) => r.id === role) ?? library.roles?.[role] ?? "",
  ]);
  // the one named first: "Jonas, who decides when Mara has not answered" is Jonas
  const at = (p: string) => text.toLowerCase().indexOf(p);
  return people.filter((p) => at(p) >= 0).sort((x, y) => at(x) - at(y))[0];
}

/** A person's word put into a form, whatever its shape. */
export function fit(request: Json, r: Reply): Json {
  const words = r.says.toLowerCase();
  const pick = (values: string[]) =>
    values.find((v) => words.includes(v.toLowerCase())) ??
    (r.yes === undefined
      ? values.find((v) =>
          words.split(/\W+/).some((w) => w.length > 4 && v.toLowerCase().includes(w.slice(0, 6))),
        )
      : values.find((v) =>
          (r.yes
            ? /^(approve|yes|accept|ok|allow|agree)/i
            : /^(reject|no|decline|refuse|den|disagree)/i
          ).test(v),
        ));
  if (request.options)
    return { choice: pick(request.options.map((o: Json) => o.value)), comment: r.says };
  const out: Json = {};
  const props = request.schema?.properties ?? {};
  for (const [k, s] of Object.entries<Json>(props)) {
    const values = s.enum ?? s.oneOf?.map((o: Json) => o.const);
    if (values) out[k] = pick(values) ?? values[0];
    // nobody claims what their words do not say
    else if (s.type === "boolean") out[k] = r.yes ?? false;
    else if (s.type === "string") out[k] = r.says;
  }
  return out;
}

let built: Awaited<ReturnType<typeof buildLibrary>> | undefined;

export async function machine(o: SideOptions): Promise<Work> {
  const { world } = o;
  const automation = JSON.parse(readFileSync(join(o.made, "automation.json"), "utf8"));
  const model = JSON.parse(readFileSync(join(o.made, "model.json"), "utf8"));
  built ??= await buildLibrary(await readLibrary(join(o.made, "processes")), {
    bundler: nodeBundler(),
  });
  if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
  const home = join(o.dir, "home");
  const actor = { kind: "person" as const, id: "people" };
  const operations = operationsOf(JSON.parse(o.operations));
  let clock = manualClock(world.now);
  let host: Awaited<ReturnType<typeof createNodeHost>>;
  const log = {
    read: (n: string) => readFile(join(home, "calls", n), "utf8").catch(() => undefined),
    async write(n: string, t: string) {
      await mkdir(dirname(join(home, "calls", n)), { recursive: true });
      await writeFile(join(home, "calls", n), t);
    },
  };
  const cli = cliAdapter({ preset: "claude", tmpDir: o.dir });
  const spoilt: AgentAdapter = {
    ...cli,
    async *run(call, options) {
      for await (const e of cli.run(call, options))
        yield e.type === "result" ? { ...e, outputs: o.spoil(e.outputs) } : e;
    },
  };
  const open = () => {
    clock = manualClock(world.now);
    return createNodeHost({
      home,
      actor,
      clock,
      policy: singleUserPolicy(actor),
      agents: () =>
        createAgents({
          adapters: {
            all: withOperations(
              spoilt,
              createCalls({
                operations,
                transport: withStandard(
                  ({ operation, input, key }) => world.call(operation, input, key),
                  () => world.now,
                ),
                log,
                now: () => world.now,
                pause: 5,
              }),
            ),
          },
          default: "all",
        }),
    });
  };
  host = await open();
  await host.publish(built.bundles);
  let run = (await deliver(host, automation, o.event)) as HostedRun;
  // a second delivery of the very same event starts nothing
  if (await deliver(host, automation, o.event)) throw new Error("the event started two runs");
  let ended: string | undefined;
  const shown = new Set<string>();
  const role = (r: OpenRequest) => (r.request.addressee as Json)?.roles?.[0] ?? "";
  const who = (r: OpenRequest) => personOf(model, role(r), o.people) ?? role(r);
  // the host's own rule: a form that can be answered is sent to its person
  const show = () => {
    for (const r of run.openRequests()) {
      const id = `${r.surface}#${r.request.id}`;
      if (shown.has(id) || r.request.declinable === false) continue;
      shown.add(id);
      world.ask(who(r), r.request.message);
    }
  };
  return {
    async advance() {
      clock.set(world.now);
      await new Promise((r) => setTimeout(r, 60));
      const state = await run.settle({ idle: 60 });
      show();
      if (state === "ended") ended = String((await run.handle.finished).event ?? "failed");
    },
    wake: () => clock.alarm,
    async reply(r) {
      for (const q of run
        .openRequests()
        .filter((x) => x.request.declinable !== false && who(x) === r.who)) {
        const value = fit(q.request, r);
        const out = await run.answer(q.surface, { action: "accept", value } as Json);
        if (out.accepted) return;
        console.error(`refused: ${JSON.stringify(value)} ${JSON.stringify(out).slice(0, 300)}`);
      }
    },
    async restart() {
      await host.close();
      host = await open();
      run = await host.open(run.id);
    },
    // the new library is published; this run keeps the version it began with, by its hash
    async change(made) {
      const next = await buildLibrary(await readLibrary(join(made, "processes")), {
        bundler: nodeBundler(),
      });
      await host.publish(next.bundles);
      await host.close();
      host = await open();
      run = await host.open(run.id);
    },
    end: () => ended,
    async close() {
      await host.close();
      const runs = join(home, "runs", run.id);
      for (const f of await readdir(runs, { recursive: true }))
        if (f.endsWith(".jsonl") && !f.includes(".git/"))
          for (const l of (await readFile(join(runs, f), "utf8")).split("\n"))
            if (l.includes('"type":"agent"')) {
              const u = JSON.parse(l).usage;
              if (!u) continue;
              o.costs.usd += u.costUsd ?? 0;
              o.costs.calls++;
              o.costs.output += u.outputTokens ?? 0;
            }
    },
  };
}
