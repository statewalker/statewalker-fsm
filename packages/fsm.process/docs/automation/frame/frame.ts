// A frame (FRAME.md) as a library of the engine, and its code states behind the engine's agent port.
import { existsSync, writeFileSync } from "node:fs";
import type { AgentAdapter, AgentCall, AgentEvent } from "../../../src/agents/port.ts";
import { durable, ms } from "../evals/harness/steps.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON of any shape
type Json = any;

const typeOf = (t: string) => ({ type: /^(string|number|boolean)/.exec(t)?.[0] ?? "string" });
const said = (t: string) => t.replace(/^(string|number|boolean)\s*:?\s*/, "");
/** An event that ends the run carries the end's name: that is how the engine's charts end. */
const sent = (f: Json, event: string, to: string) =>
  f.ends[to] ? to : event === "failed" ? "wentWrong" : event;
/** The engine's own event for a step that was interrupted (the host stopped): the step goes on where it was. */
const INTERRUPTED = "failed";
/** The end of a run whose code threw: a fault of the code, which the host reports to the process's owner. */
const BROKE = "brokeDown";
const short = (d: string) => `${ms(d) / 60_000}m`;

/** A question whose answers are yes and no. */
const isApproval = (s: Json) => Object.keys(s.next).sort().join() === "no,yes";

/** When a question's reminders are due, after it was asked: a list, or `{ every }` for as long as it is open. */
export const remindersOf = (s: Json): number[] =>
  // a list has an `every` of its own
  s.remind && !Array.isArray(s.remind)
    ? Array.from({ length: 500 }, (_, i) => ms(s.remind.every) * (i + 1)).filter(
        (t) => !s.late || t < ms(s.late.after),
      )
    : (s.remind ?? []).map(ms);

/** What is wrong with a frame: every fault, each with its place. */
export function faults(f: Json, code: string[]): string[] {
  const out: string[] = [];
  const goes = new Set([...Object.keys(f.states ?? {}), ...Object.keys(f.ends ?? {})]);
  if (!goes.has(f.start)) out.push(`start: there is no state ${f.start}`);
  const reached = new Set([f.start]);
  for (const [id, s] of Object.entries<Json>(f.states)) {
    for (const k of ["does", "done"]) if (!s[k]) out.push(`${id}: \`${k}\` is missing`);
    const next = { ...s.next, ...(s.late ? { late: s.late.to } : {}) };
    if (!Object.keys(next).length) out.push(`${id}: nothing follows it`);
    for (const [e, to] of Object.entries<Json>(next)) {
      if (!goes.has(to)) out.push(`${id}: ${e} goes to ${to}, which does not exist`);
      reached.add(to);
    }
    if (s.asks) {
      if (!f.people?.[s.asks]) out.push(`${id}: asks ${s.asks}, who is not in \`people\``);
      if (Object.keys(s.next).length < 2) out.push(`${id}: a question has two answers or more`);
      for (const k of Object.keys(s.choices ?? {}))
        if (!s.next[k]) out.push(`${id}: the choice ${k} is not in \`next\``);
      if (s.keep && !f.keeps?.[s.keep]) out.push(`${id}: keeps ${s.keep}, not in \`keeps\``);
      for (const [, v] of (s.message ?? "").matchAll(/\$\{vars\.(\w+)\}/g))
        if (!f.keeps?.[v]) out.push(`${id}: the message shows ${v}, not in \`keeps\``);
    } else if (!code.includes(id)) out.push(`${id}: steps.mjs exports no ${id}`);
  }
  for (const g of goes) if (!reached.has(g)) out.push(`${g}: nothing leads to it`);
  return out;
}

/** The process's name as the engine takes it: "New support ticket" is `NewSupportTicket`. */
export const nameOf = (f: Json) =>
  String(f.process)
    .split(/[^A-Za-z0-9]+/)
    .map((w) => w.slice(0, 1).toUpperCase() + w.slice(1))
    .join("");

/** The frame's library: a chart, and nothing else. */
export function libraryOf(f: Json): Record<string, string> {
  const variable = (name: string) => ({
    name,
    description: said(f.keeps[name]) || name,
    schema: typeOf(f.keeps[name]),
    required: false,
  });
  const names = Object.keys(f.keeps ?? {});
  const text = (m: string) =>
    m.replace(/\$\{(params|vars)\.(\w+)\}/g, (_, w, n) => {
      const t = w === "params" ? f.event.parameters[n] : f.keeps[n];
      const path = `${w}.${n}`;
      const plain = String(t).startsWith("string") ? path : `string(${path})`;
      return w === "params" ? `\${${plain}}` : `\${has(${path}) ? ${plain} : ""}`;
    });
  const prompts: Record<string, string> = {};
  const states = Object.entries<Json>(f.states).map(([key, s]) => {
    const common = { key, description: s.does, outcome: s.done };
    const inputs = { variables: names.map((n) => variable(n)) };
    if (!s.asks) {
      prompts[key] = `Code: \`${key}\` of steps.mjs. No model is asked.\n`;
      const ways = Object.entries<string>(s.next);
      const events = [...ways.map(([e]) => e), BROKE];
      return {
        ...common,
        inputs,
        agent: { code: key },
        outputs: {
          variables: [
            { name: "event", schema: { type: "string", enum: events }, required: false },
            ...names.map(variable),
          ],
        },
        events: ways.map(([e, to]) => ({ event: sent(f, e, to), when: `outputs.event == "${e}"` })),
      };
    }
    const form = `forms.answer`;
    const ways = Object.keys(s.next);
    const approval = isApproval(s);
    const words = `has(${form}.value.comment) ? trim(${form}.value.comment) : ""`;
    const on = (event: string, when: string, keep: string) => ({
      event: sent(f, event, s.next[event]),
      when,
      ...(s.keep ? { set: { [s.keep]: keep } } : {}),
    });
    return {
      ...common,
      roles: [f.people[s.asks].is],
      inputs,
      ...(s.keep ? { outputs: { variables: [variable(s.keep)] } } : {}),
      asks: {
        answer: {
          kind: approval ? "approval" : "choice",
          addressee: { roles: [f.people[s.asks].is] },
          message: text(s.message),
          ...(approval
            ? {}
            : {
                options: ways.map((value) => ({ value, label: s.choices?.[value] ?? value })),
                // people say more than they choose: the form takes those words too
                schema: {
                  type: "object",
                  properties: {
                    choice: { type: "string", title: "Choice", enum: ways },
                    comment: { type: "string", title: "Comment" },
                  },
                  required: ["choice"],
                },
              }),
        },
      },
      ...(s.late ? { after: { [short(s.late.after)]: sent(f, "late", s.late.to) } } : {}),
      events: [
        ...ways.map((way) =>
          on(
            way,
            approval
              ? `${form}.status == "answered" && ${form}.value.decision == "${way === "yes" ? "approve" : "reject"}"`
              : `${form}.status == "answered" && ${form}.value.choice == "${way}"`,
            words,
          ),
        ),
        // an approval turned down without a word: no yes
        ...(approval ? [on("no", `${form}.status == "declined"`, `""`)] : []),
        ...(s.late
          ? [{ event: sent(f, "late", s.late.to), when: `${form}.status == "expired"` }]
          : []),
      ],
    };
  });
  const ends = Object.keys(f.ends);
  const transitions = [["", "*", f.start]];
  for (const [id, s] of Object.entries<Json>(f.states))
    if (!s.asks) transitions.push([id, INTERRUPTED, id], [id, BROKE, ""]);
  for (const [id, s] of Object.entries<Json>(f.states))
    for (const [e, to] of Object.entries<Json>({
      ...s.next,
      ...(s.late ? { late: s.late.to } : {}),
    }))
      transitions.push([id, sent(f, e, to), ends.includes(to) ? "" : to]);
  const chart = {
    key: nameOf(f),
    description: f.goal,
    roles: Object.values<Json>(f.people ?? {}).map((p) => p.is),
    transitions,
    states,
    ends: [
      ...Object.entries(f.ends).map(([event, description]) => ({ event, description })),
      { event: BROKE, description: "A fault in the code of a state stopped the run." },
    ],
  };
  const properties = Object.fromEntries(
    Object.entries<string>(f.event.parameters).map(([k, t]) => [k, typeOf(t)]),
  );
  const process = {
    name: nameOf(f),
    version: 1,
    description: f.goal,
    parameters: { type: "object", properties, required: Object.keys(properties) },
  };
  return {
    [`${nameOf(f)}/process.json`]: JSON.stringify(process, null, 1),
    [`${nameOf(f)}/process.fsm.json`]: JSON.stringify(chart, null, 1),
    ...Object.fromEntries(
      Object.entries(prompts).map(([k, t]) => [`${nameOf(f)}/prompts/${k}.md`, t]),
    ),
  };
}

type Durable = ReturnType<typeof durable>;

/** The code states of a frame: each runs durably, and rests when it waits for a system. */
export function codeStates(o: {
  steps: Record<string, (x: Json) => Promise<Json>>;
  event: Json;
  /** When the event came: the same after a restart. */
  since: number;
  env(d: () => Durable): Json;
  file(key: string): string;
  now(): number;
}) {
  const under = new Map<Durable, () => void>();
  const changed: (() => void)[] = [];
  const tell = () => {
    for (const f of changed.splice(0)) f();
  };
  const adapter: AgentAdapter = {
    async *run(call: AgentCall, { signal }): AsyncIterable<AgentEvent> {
      const { instance, state } = call.source;
      const name = (call.agent as Json).code as string;
      let value: Json | undefined;
      const names = call.inputs as Json;
      // an interrupted visit is gone on with; a state that is really reached again begins anew
      let n = 1;
      while (existsSync(o.file(`${instance}.${state}.${n}.over`))) n++;
      const at = o.file(`${instance}.${state}.${n}`);
      const d: Durable = durable({
        run: async (event, step, env) => {
          const timed = { ...event, timestamp: new Date(o.since) };
          value = await o.steps[name]({
            params: o.event,
            vars: names,
            event: timed,
            step,
            env,
          });
        },
        event: o.event,
        env: o.env(() => d),
        file: at,
        now: o.now,
      });
      while (!d.end()) {
        await d.pass();
        if (d.end()) break;
        const woken = new Promise<void>((r) => under.set(d, r));
        tell();
        await Promise.race([
          woken,
          new Promise((r) => signal.addEventListener("abort", r, { once: true })),
        ]);
        under.delete(d);
        signal.throwIfAborted();
      }
      value ??= { event: BROKE };
      if (value.event === BROKE) yield { type: "text", text: `${name} ${d.end()}` };
      writeFileSync(o.file(`${instance}.${state}.${n}.over`), JSON.stringify(value));
      yield { type: "text", text: `${name}: ${value.event}` };
      yield { type: "result", outputs: value, summary: `${name}: ${value.event}` };
    },
  };
  const wake = () => {
    const at = [...under.keys()].map((d) => d.wake() ?? Infinity);
    return at.length ? Math.min(...at) : undefined;
  };
  return {
    adapter,
    /** Resolves when code rests until a later time. */
    resting: () =>
      new Promise<void>((r) => {
        const w = wake();
        if (w !== undefined && w > o.now()) r();
        else changed.push(r);
      }),
    wake,
    /** Goes on with what is due. */
    go() {
      for (const [d, f] of [...under]) if ((d.wake() ?? Infinity) <= o.now()) f();
    },
    forget: () => under.clear(),
  };
}

/** The same frame as one durable job (`KIT.md`), with no engine: for trying it, and for a host that has jobs only. */
export function asJob(f: Json, steps: Record<string, (x: Json) => Promise<Json>>) {
  return async (event: Json, step: Json, env: Json) => {
    const params = event.payload;
    const vars: Json = {};
    let at: string = f.start;
    for (let n = 1; !f.ends[at]; n++) {
      if (n > 200) throw new Error("the frame goes round for ever");
      const s = f.states[at];
      const own = { ...step };
      for (const k of ["do", "sleep", "sleepUntil", "waitForEvent"])
        own[k] = (name: string, ...rest: Json[]) => step[k](`${at} ${n}: ${name}`, ...rest);
      if (!s.asks) {
        const { event: way, ...kept } = await steps[at]({ params, vars, event, step: own, env });
        if (!s.next[way]) throw new Error(`${at} answered "${way}", which is not in its next`);
        Object.assign(vars, kept);
        at = s.next[way];
        continue;
      }
      const message = s.message.replace(
        /\$\{(params|vars)\.(\w+)\}/g,
        (_: string, w: string, k: string) => String((w === "params" ? params : vars)[k] ?? ""),
      );
      const asked = await own.do("ask", async () => ({
        id: await env.ask(s.asks, message),
        at: env.now(),
      }));
      const person = f.people[s.asks];
      let answer: Json;
      const stops = [...remindersOf(s), ms(s.late?.after ?? "3650 days")];
      for (const [i, t] of stops.entries()) {
        const left = await own.do(`left ${i}`, () => Math.max(1000, asked.at + t - env.now()));
        try {
          answer = (await own.waitForEvent(`answer ${i}`, { type: asked.id, timeout: left }))
            .payload;
          break;
        } catch {
          if (i < stops.length - 1)
            await own
              .do(`remind ${i}`, { retries: { limit: 7, delay: "1 minute" } }, () =>
                env.call("mail.send", reminder(person, message), {
                  key: `${event.payload.id}:${at}:${i}`,
                }),
              )
              .catch(() => {});
        }
      }
      if (answer && s.keep) vars[s.keep] = answer.text ?? "";
      const picked = isApproval(s)
        ? ["no", "yes"][Number(!!answer?.yes)]
        : Object.keys(s.next).find((k) => answer?.text?.toLowerCase().includes(k.toLowerCase()));
      if (answer && !picked) throw new Error(`"${answer.text}" is none of the answers of ${at}`);
      at = answer ? s.next[picked as string] : s.late.to;
    }
    return at;
  };
}

export const reminder = (person: Json, message: string) => ({
  to: person.mail,
  subject: "Reminder: a question waits for you",
  text: `This question still waits for your answer:\n\n${message}`,
});
