// The mutations: each changes one aspect of how the model writer works, and nothing else. `kit` rewrites what the
// writer is given, `prompt` what it is told, `convert` turns what it writes into model.json, `agent` who it is.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
export type Files = Record<string, string | null>;
export type Variant = {
  aspect: string;
  says: string;
  kit?: (files: Record<string, string>, scenario: string) => Files;
  prompt?: (text: string) => string;
  /** The body of a module run before each check, in the writer's folder: it leaves model.json. */
  convert?: string;
  /** The model is written by layers: contracts between blocks, then the insides. */
  layers?:
    | "one"
    | "fork"
    | "roles"
    | "grow"
    | "plots"
    | "scenes"
    | "staged"
    | "stitch"
    | "stage"
    | "zoom"
    | "held";
  agent?: { effort?: "low" | "medium" | "high"; tier?: string };
};

/** A JSON Schema as short type declarations, with its descriptions as comments. */
export function typesOf(schema: Json): string {
  const type = (s: Json, pad: string): string => {
    if (!s || typeof s !== "object") return "any";
    if (s.$ref) return s.$ref.split("/").pop();
    if (s.const !== undefined) return JSON.stringify(s.const);
    if (s.enum) return s.enum.map((x: Json) => JSON.stringify(x)).join(" | ");
    const any = s.oneOf ?? s.anyOf;
    if (any) return any.map((x: Json) => type(x, pad)).join(" | ");
    if (Array.isArray(s.type)) return s.type.join(" | ");
    if (s.type === "array")
      return `[${type(s.items, pad)}]${s.minItems ? ` (${s.minItems}+)` : ""}`;
    if (s.properties) return `{\n${fields(s, `${pad}  `)}${pad}}`;
    if (s.type === "object" || s.additionalProperties)
      return `{<key>: ${type(s.additionalProperties === true ? {} : s.additionalProperties, pad)}}`;
    return `${s.type ?? "any"}${s.pattern ? ` /${s.pattern}/` : ""}`;
  };
  const fields = (s: Json, pad: string) =>
    Object.entries<Json>(s.properties)
      .map(([k, v]) => {
        const need = (s.required ?? []).includes(k) ? "" : "?";
        return `${pad}${k}${need}: ${type(v, pad)}${v.description ? `  // ${v.description}` : ""}\n`;
      })
      .join("");
  // the conditional rules as they are: how a step's kind decides its fields
  const rules = (s: Json) => {
    const { if: when, then: must, allOf } = s;
    if (!allOf && !when) return "";
    return `  rules: ${JSON.stringify(allOf ?? [when, must])}
`;
  };
  return [
    `model = {\n${fields(schema, "  ")}}`,
    ...Object.entries<Json>(schema.$defs).map(
      ([k, v]) =>
        `${k} = ${type(v, "")}${v.description ? `  // ${v.description}` : ""}\n${rules(v)}`,
    ),
  ].join("\n");
}

/** JSON with short values on one line. */
export function packed(v: Json, pad = ""): string {
  const flat = JSON.stringify(v);
  if (flat.length + pad.length <= 200 || !v || typeof v !== "object") return flat;
  const inner = `${pad} `;
  const items = Array.isArray(v)
    ? v.map((x) => inner + packed(x, inner))
    : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${packed(x, inner)}`);
  const [a, b] = Array.isArray(v) ? "[]" : "{}";
  return `${a}\n${items.join(",\n")}\n${pad}${b}`;
}

const HERE = process.env.MUTATIONS_DIR ?? "";
const RUNS = join(HERE, "../runs");
const compact = (f: Record<string, string>): Files => ({
  "kit/model.schema.json": null,
  "kit/model.types.txt": typesOf(JSON.parse(f["kit/model.schema.json"])),
  "kit/talk/model.json": packed(JSON.parse(f["kit/talk/model.json"])),
});
const types = (t: string) =>
  t.replace(
    "`kit/model.schema.json`: the model's exact shape",
    "`kit/model.types.txt`: the model's exact shape (`?`: may be left out)",
  );
const YAML = (() => {
  const p = join(
    HERE,
    "../../../../../../node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/dist/index.js",
  );
  return existsSync(p) ? p : "yaml";
})();

export const VARIANTS: Record<string, Variant> = {
  base: { aspect: "none", says: "The formalizer as frozen." },

  compact: {
    aspect: "guidance",
    says: "The same guide, schema and example, the schema as short types and the example packed.",
    kit: compact,
    prompt: types,
  },
  page: {
    aspect: "guidance",
    says: "One page and the types; no example; the checker's findings teach the rest.",
    kit: (f) => ({
      ...compact(f),
      "kit/GUIDE.md": readFileSync(join(HERE, "page.md"), "utf8"),
      "kit/talk/model.json": null,
      "kit/talk/source.md": null,
    }),
    prompt: (t) => types(t).replace(/3\. `kit\/talk[^\n]*\n4\. /, "3. "),
  },
  page2: {
    aspect: "guidance",
    says: "The page with the three things it lacked (children, deadlines, lists); the checker's findings teach the rest.",
    kit: (f) => ({
      ...compact(f),
      "kit/GUIDE.md":
        readFileSync(join(HERE, "page.md"), "utf8") +
        readFileSync(join(HERE, "page-patterns.md"), "utf8"),
      "kit/talk/model.json": null,
      "kit/talk/source.md": null,
    }),
    prompt: (t) => types(t).replace(/3\. `kit\/talk[^\n]*\n4\. /, "3. "),
  },
  "layers-page2": {
    layers: "one",
    aspect: "guidance",
    says: "Contracts by layers, written with the short guide.",
    kit: (f) => ({
      ...compact(f),
      "kit/GUIDE.md":
        readFileSync(join(HERE, "page.md"), "utf8") +
        readFileSync(join(HERE, "page-patterns.md"), "utf8"),
      "kit/talk/model.json": null,
      "kit/talk/source.md": null,
    }),
    prompt: (t) => types(t).replace(/3\. `kit\/talk[^\n]*\n4\. /, "3. "),
  },
  page3: {
    aspect: "guidance",
    says: "The page with the three things it lacked (children, deadlines, lists) and what an outcome is; the checker's findings teach the rest.",
    kit: (f) => ({
      ...compact(f),
      "kit/GUIDE.md":
        readFileSync(join(HERE, "page.md"), "utf8") +
        readFileSync(join(HERE, "page-patterns.md"), "utf8") +
        readFileSync(join(HERE, "page-outcomes.md"), "utf8"),
      "kit/talk/model.json": null,
      "kit/talk/source.md": null,
    }),
    prompt: (t) => types(t).replace(/3\. `kit\/talk[^\n]*\n4\. /, "3. "),
  },
  "layers-page3": {
    layers: "one",
    aspect: "guidance",
    says: "Contracts by layers, written with the short guide.",
    kit: (f) => ({
      ...compact(f),
      "kit/GUIDE.md":
        readFileSync(join(HERE, "page.md"), "utf8") +
        readFileSync(join(HERE, "page-patterns.md"), "utf8") +
        readFileSync(join(HERE, "page-outcomes.md"), "utf8"),
      "kit/talk/model.json": null,
      "kit/talk/source.md": null,
    }),
    prompt: (t) => types(t).replace(/3\. `kit\/talk[^\n]*\n4\. /, "3. "),
  },
  "scenes-page3": {
    layers: "scenes",
    aspect: "guidance",
    says: "Scenes with contracts, written with the short guide.",
    kit: (f) => ({
      ...compact(f),
      "kit/GUIDE.md":
        readFileSync(join(HERE, "page.md"), "utf8") +
        readFileSync(join(HERE, "page-patterns.md"), "utf8") +
        readFileSync(join(HERE, "page-outcomes.md"), "utf8"),
      "kit/talk/model.json": null,
      "kit/talk/source.md": null,
    }),
    prompt: (t) => types(t).replace(/3\. `kit\/talk[^\n]*\n4\. /, "3. "),
  },
  examples: {
    aspect: "guidance",
    says: "No guide: the types and two worked examples.",
    kit: (f) => {
      const two = join(RUNS, "g1/s16-tenancy-deposit");
      return {
        ...compact(f),
        "kit/GUIDE.md": null,
        "kit/deposit/model.json": packed(JSON.parse(readFileSync(join(two, "model.json"), "utf8"))),
        "kit/deposit/source.md": readFileSync(
          join(HERE, "../scenarios/s16-tenancy-deposit/source.md"),
          "utf8",
        ),
      };
    },
    prompt: (t) =>
      types(t)
        .replace(/1\. `kit\/GUIDE\.md`[^\n]*\n2\. /, "1. ")
        .replace(
          /3\. (`kit\/talk[^\n]*): a worked example[^\n]*\n4\. /,
          "2. $1, then `kit/deposit/source.md` and `kit/deposit/model.json`: two worked examples. Take the model's rules from them.\n3. ",
        ),
  },

  yaml: {
    aspect: "notation",
    says: "The model is written as YAML; code turns it into JSON.",
    convert: `import { readFileSync, writeFileSync } from "node:fs";
import Y from ${JSON.stringify(YAML)};
writeFileSync("model.json", JSON.stringify(Y.parse(readFileSync("model.yaml", "utf8")), null, 1));`,
    prompt: (t) =>
      t
        .replace(
          "into `model.json`, the intermediate model a compiler builds the whole library from. You write no other file.",
          "into `model.yaml`: the intermediate model a compiler builds the whole library from, in YAML instead of JSON (the same fields; block style, plain scalars where YAML allows, `|` or `>` for long texts). You write no other file: the check turns it into `model.json`.",
        )
        .replace("Then write `model.json`", "Then write `model.yaml`"),
  },
  script: {
    aspect: "notation",
    says: "The model is a JavaScript module with helpers for what repeats; code runs it.",
    convert: `import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const m = await import(pathToFileURL("model.mjs").href);
writeFileSync("model.json", JSON.stringify(m.default, null, 1));`,
    prompt: (t) =>
      t
        .replace(
          "into `model.json`, the intermediate model a compiler builds the whole library from. You write no other file.",
          "into `model.mjs`: a JavaScript module whose default export is the intermediate model a compiler builds the whole library from (the same fields as the JSON). Define small helper functions and constants for whatever repeats (a step's usual fields, a form with its decline, an agent's failure routes, a fake's responses, a sample used twice), so that nothing is written out twice. You write no other file: the check runs it and makes `model.json`.",
        )
        .replace("Then write `model.json`", "Then write `model.mjs`"),
  },
  numbered: {
    aspect: "source",
    says: "The source's sentences are numbered; `src` cites a number, and code lists the sentences nobody cites.",
    kit: (f) => ({ "source.md": numbered(f["source.md"]).text }),
    convert: `import { existsSync, readFileSync, writeFileSync } from "node:fs";
const said = JSON.parse(readFileSync("kit/sentences.json", "utf8"));
const m = JSON.parse(readFileSync("model.json", "utf8"));
const used = new Set(existsSync("kit/cited.json") ? JSON.parse(readFileSync("kit/cited.json", "utf8")) : []);
const walk = (v) => { for (const [k, x] of Object.entries(v ?? {})) if (x && typeof x === "object") walk(x); else if (typeof x === "string" && k === "src") v[k] = x.replace(/@(\\d+)/g, (_, n) => { used.add(+n); return said[n] ?? _; }); };
walk(m); writeFileSync("model.json", JSON.stringify(m, null, 1)); writeFileSync("kit/cited.json", JSON.stringify([...used]));
if (!existsSync("kit/told")) { writeFileSync("kit/told", ""); const left = Object.keys(said).filter((n) => !used.has(+n)); if (left.length) console.log("note: no src cites these sentences; model what they ask, or put them in outOfScope:\\n" + left.map((n) => "  @" + n + " " + said[n]).join("\\n")); }`,
    prompt: (t) =>
      `${t.replace("4. `source.md`: the process to model. Read it whole.", "4. `source.md`: the process to model, each sentence with its number (`[@12]`). Read it whole.")}\n\nIn every \`src\`, cite the sentence by its number instead of quoting it (\`"src": "@12"\`, or \`"@12 @13"\`): the check puts the words in.`,
  },

  layers: {
    aspect: "unit of work",
    says: "Blocks and the contracts between them first, proven by code; then the same session fills them in.",
    layers: "one",
  },
  roles: {
    aspect: "unit of work",
    says: "The main roles, their behaviour and what passes between them first; secondary roles inside, layer by layer.",
    layers: "roles",
  },
  grow: {
    aspect: "unit of work",
    says: "A very simple version first, modelled and run; each next version adds a ring of detail and loses nothing.",
    layers: "grow",
  },
  stitch: {
    aspect: "unit of work",
    says: "Scenes first; a session for each finds the storylines in it, code joins their pieces, one session stitches them; then the insides side by side.",
    layers: "stitch",
  },
  "stitch-alone": {
    aspect: "unit of work",
    says: "As stitch, and each scene is compiled and checked alone before the scenes are joined.",
    layers: "stitch-alone",
  },
  staged: {
    aspect: "unit of work",
    says: "Storylines and scenes in one session; then a session for each scene's inside, side by side.",
    layers: "staged",
  },
  stage: {
    aspect: "unit of work",
    says: "A session for each storyline, one that aligns them in scenes, and a session for each scene's inside.",
    layers: "stage",
  },
  zoom2: {
    aspect: "unit of work",
    says: "Zoom, and closing a block hides its steps, never its results: every end the source tells apart stays an end.",
    layers: "zoom",
    prompt: (t) =>
      t.replace(
        "An open block is written the same way:",
        () =>
          "Closing a block hides how the work is done, never what came of it. Every result the source tells apart, and every state it can leave things in, is an outcome of the step and an end of the process under its own name: whoever starts the process must see from its end alone which one it was, never from a value. Every reason, choice or wish a person gives reaches the steps that act on it, on every route.\n\nAn open block is written the same way:",
      ),
  },
  held: {
    aspect: "unit of work",
    says: "Storylines, scenes and layers, with code holding the model to its scenes.",
    layers: "held",
  },
  zoom: {
    aspect: "unit of work",
    says: "Each block is one step held to its contract; opened only for a person, a wait, a repeat, an outside change or a part of its own.",
    layers: "zoom",
  },
  scenes: {
    aspect: "unit of work",
    says: "Storylines aligned in scenes; each scene is a block with a contract, then opened layer by layer.",
    layers: "scenes",
  },
  plots: {
    aspect: "unit of work",
    says: "A storyline for each aspect with its own lifecycle; scenes align them, played in every order.",
    layers: "plots",
  },
  "layers-fork": {
    aspect: "unit of work",
    says: "The same contracts; each block is written by its own fork, against its contract, and code merges them.",
    layers: "fork",
  },
  low: { aspect: "model", says: "The same model at low effort.", agent: { effort: "low" } },
  normal: { aspect: "model", says: "The normal tier writes.", agent: { tier: "normal" } },
};

export function numbered(source: string): { text: string; said: Record<string, string> } {
  const said: Record<string, string> = {};
  let n = 0;
  const text = source
    .split("\n")
    .map((line) => {
      const [, lead, rest] = /^(\s*(?:[-*]|\d+\.|#+|>)?\s*)(.*)$/.exec(line)!;
      if (!rest || lead.includes("#")) return line;
      return (
        lead +
        rest
          .split(/(?<=[.?!:])\s+(?=[A-Z`*"])/)
          .map((s) => {
            said[++n] = s;
            return `[@${n}] ${s}`;
          })
          .join(" ")
      );
    })
    .join("\n");
  return { text, said };
}
