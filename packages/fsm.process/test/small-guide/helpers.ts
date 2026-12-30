import { readFileSync } from "node:fs";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { openGuide } from "../../docs/from-description-to-run/small-guide/guide.ts";

// biome-ignore lint/suspicious/noExplicitAny: plans and records are plain JSON
export type Json = any;
export const planNamed = (name: string): Json =>
  JSON.parse(
    readFileSync(
      new URL(`../../docs/from-description-to-run/small-guide/plans/${name}.json`, import.meta.url),
      "utf8",
    ),
  );

/** A case with written-out readings: `says` gives a message together with what an agent would read in it. The writer puts the
 *  words of its items one after the other. The lead sends each draft as it comes, unless `holds` says otherwise. */
export async function play(
  plan: Json,
  cast: Record<string, string[]>,
  start = "2027-03-01T09:00:00Z",
) {
  let now = Date.parse(start);
  const readings: Json[][] = [];
  const sent: { at: string; to: string; text: string }[] = [];
  const o = {
    holds: false,
    writes: undefined as undefined | ((items: Json[], hint?: string) => string),
    checks: 0,
  };
  const files = new MemFilesApi();
  const options = {
    files,
    now: () => now,
    act: async (op: string, input: Json, r: Json): Promise<Json> => {
      if (process.env.SLOW)
        await new Promise((ok) => setTimeout(ok, Math.random() * Number(process.env.SLOW)));
      if (op === "read") return { lines: readings.shift() ?? [] };
      const d = r.drafts[input.draft];
      const items = d.items.map((i: string) => r.post[i]);
      if (op === "write")
        return {
          text:
            o.writes?.(items, d.hint) ??
            items
              .map(
                (i: Json) =>
                  `${i.kind}: ${i.says}${i.value && i.value !== "yes" ? ` ${i.value}` : ""}`,
              )
              .join("\n"),
        };
      if (op === "check") {
        o.checks++;
        return { wrong: "" };
      }
      sent.push({ at: new Date(now).toISOString().slice(0, 16), to: d.to, text: d.text });
      return { at: now };
    },
  };
  let g = await openGuide(options);
  const iso = () => new Date(now).toISOString().slice(0, 16);
  async function lead() {
    for (let i = 0; i < 40 && !o.holds; i++) {
      const r = await g.records();
      const [draft] = Object.keys(r.drafts).filter((d) => r.drafts[d].ready && !r.drafts[d].is);
      if (!draft) return;
      await g.handle({ kind: "lead", from: "Lead", act: { do: "send", draft } });
    }
  }
  const p = {
    o,
    sent,
    iso,
    get g() {
      return g;
    },
    records: () => g.records(),
    /** Everything that is due until then, a step at a time. */
    async until(t: string) {
      const end = Date.parse(t);
      for (let i = 0; i < 200; i++) {
        await lead();
        const next = g.wake();
        if (next > end) break;
        now = Math.max(now, next);
        await g.tick();
      }
      now = end;
      await g.tick();
      await lead();
    },
    async later(minutes = 2) {
      await p.until(new Date(now + minutes * 6e4).toISOString());
    },
    async says(from: string, text: string, ...lines: Json[]) {
      readings.push(
        lines.map((l) => ({ kind: "fact", value: "yes", sentence: text, sure: "clear", ...l })),
      );
      await g.handle({ kind: "message", from, text });
      await p.later();
    },
    async act(act: Json) {
      await g.handle({ kind: "lead", from: "Lead", act });
      await p.later();
    },
    async desk() {
      const r = await g.records();
      return Object.entries<Json>(r.desk)
        .filter(([, d]) => !d.closed && !d.quiet)
        .map(([id, d]) => ({ id, ...d }));
    },
    /** The program stops, and another goes on from the files. */
    async restart() {
      g.stop();
      g = await openGuide({ ...options, id: g.id });
    },
    to: (who: string) => sent.filter((s) => s.to === who).map((s) => s.text),
  };
  await g.handle({
    kind: "start",
    plan,
    cast: Object.fromEntries(Object.entries(cast).map(([k, roles]) => [k, { roles }])),
  });
  await p.later();
  return p;
}
