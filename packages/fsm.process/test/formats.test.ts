import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkFormats,
  describeIssues,
  type FormatManifest,
  scanLiterals,
} from "./formats/check.ts";
import { readFormatSources } from "./formats/sources.ts";

const root = new URL("..", import.meta.url).pathname;
const manifest: FormatManifest = JSON.parse(readFileSync(`${root}modules.json`, "utf8"));
const readme = readFileSync(`${root}README.md`, "utf8");

const fixture: FormatManifest = {
  formats: [
    {
      format: "record",
      owners: ["src/a/owner.ts"],
      literals: ["record\\.json"],
      json: "the record",
    },
  ],
};

describe("format owners", () => {
  it("reads the package's .ts and .tsx sources, the view package's and the apps'", () => {
    const files = Object.keys(readFormatSources(root, manifest));
    expect(files).toEqual(
      expect.arrayContaining([
        "src/index.ts",
        "packages/fsm.process.view-shadcn/src/explorer.tsx",
        "packages/fsm.process.view-shadcn/src/view-renderer/components.tsx",
        "apps/fsm-process-debugger/src/targets.ts",
        "apps/fsm-process-explorer/src/main.tsx",
      ]),
    );
    expect(files.filter((f) => f.includes("node_modules") || f.includes("/test/"))).toEqual([]);
  });

  it("no source file outside a format's owners holds its literals or parses a store read", () => {
    expect(describeIssues(checkFormats(manifest, readFormatSources(root, manifest)))).toEqual([]);
  });

  it("every owner exists, and the README's table of formats lists each format and its owners", () => {
    const sources = readFormatSources(root, manifest);
    for (const { format, owners } of manifest.formats) {
      const row = readme.split("\n").find((l) => l.startsWith(`| ${format} |`));
      expect(row, `README row of "${format}"`).toBeDefined();
      for (const owner of owners) {
        expect(sources[owner], owner).toBeTypeOf("string");
        expect(row, `README row of "${format}" names ${owner}`).toContain(
          owner.replace(/^src\//, ""),
        );
      }
    }
    for (const file of Object.keys(manifest.jsonExempt ?? {})) {
      expect(
        sources[file] ?? Object.keys(sources).find((s) => s.startsWith(file)),
        file,
      ).toBeDefined();
    }
  });

  it("passes a fixture whose literals stay in their owner", () => {
    const issues = checkFormats(fixture, {
      "src/a/owner.ts":
        // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
        'export const path = (run: string) => `/runs/${run}/record.json`;\nJSON.parse("{}");',
      "src/b/user.ts":
        '// reads record.json through the owner\nimport { path } from "../a/owner.ts";',
    });
    expect(issues).toEqual([]);
  });

  it("fails on a planted literal outside the owner, in a string, a template or a regex", () => {
    const issues = checkFormats(fixture, {
      "src/a/owner.ts": "",
      "src/b/user.ts": [
        'const a = "record.json";',
        // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
        "const b = `${x}/record.json`;",
        "const c = /record\\.json$/.test(p);",
        "function f(p) { return /record\\.json$/.test(p); }",
      ].join("\n"),
    });
    expect(issues.map((i) => [i.file, i.line, i.kind])).toEqual([
      ["src/b/user.ts", 1, "literal"],
      ["src/b/user.ts", 2, "literal"],
      ["src/b/user.ts", 3, "literal"],
      ["src/b/user.ts", 4, "literal"],
    ]);
  });

  it("fails on a planted code pattern outside the owner, not in a comment or the owner", () => {
    const rule: FormatManifest = {
      formats: [
        {
          format: "instance paths",
          owners: ["src/a/owner.ts"],
          literals: [],
          code: ["\\$\\{[^}]*\\bid\\b[^}]*\\}\\."],
        },
      ],
    };
    // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
    const build = "const child = `${parent.id}.${n}`;";
    const issues = checkFormats(rule, {
      "src/a/owner.ts": build,
      "src/b/user.ts": `// ${build}\n${build}`,
    });
    expect(issues.map((i) => [i.file, i.line, i.kind])).toEqual([["src/b/user.ts", 2, "code"]]);
  });

  it("lets only the owners of a JSON format, and the exempt files, call JSON.parse", () => {
    const rule: FormatManifest = {
      formats: [
        { format: "record", owners: ["src/a/owner.ts"], literals: [], json: "the record" },
        { format: "names", owners: ["src/c/names.ts"], literals: [] },
      ],
      jsonExempt: { "src/d/cli.ts": "command-line arguments" },
    };
    const parse = "const v = JSON.parse(text);";
    const issues = checkFormats(rule, {
      "src/a/owner.ts": parse,
      "src/c/names.ts": parse,
      "src/d/cli.ts": parse,
    });
    expect(issues.map((i) => [i.file, i.kind])).toEqual([["src/c/names.ts", "json-parse"]]);
  });

  it("fails on JSON.stringify written to storage or the wire outside the JSON owners", () => {
    const writes = [
      "await writeFile(path, JSON.stringify(lease));",
      "return new Response(JSON.stringify(value), { status });",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
      "const bytes = encoder.encode(`${JSON.stringify(value, null, 2)}\\n`);",
      "export const encodeThing = (thing: Thing) => JSON.stringify(thing);",
      "export function encodeOther(o: Other) {\n  return JSON.stringify({ format: 1, o });\n}",
      "const text = JSON.stringify(message);\nlog(text);\nsocket.send(text);",
      "transport.postMessage(JSON.stringify(frame));",
      'await fetch(url, { method: "POST", body: JSON.stringify(body) });',
    ];
    const benign = [
      "if (JSON.stringify(a) === JSON.stringify(b)) return;",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
      "throw new RangeError(`${JSON.stringify(x)} is not a stamp`);",
      "const key = JSON.stringify([surfaceId, event]);",
      "const shown = JSON.stringify(value);\nreturn <code>{shown}</code>;",
      // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
      "const source = `const RULES = ${JSON.stringify(RULES)};`;",
    ];
    const issues = checkFormats(fixture, {
      "src/a/owner.ts": writes.join("\n"),
      "src/b/writes.ts": writes.join("\n"),
      "src/b/benign.ts": benign.join("\n"),
    });
    expect(issues.map((i) => [i.file, i.line, i.kind])).toEqual([
      ["src/b/writes.ts", 1, "json-write"],
      ["src/b/writes.ts", 2, "json-write"],
      ["src/b/writes.ts", 3, "json-write"],
      ["src/b/writes.ts", 4, "json-write"],
      ["src/b/writes.ts", 6, "json-write"],
      ["src/b/writes.ts", 8, "json-write"],
      ["src/b/writes.ts", 11, "json-write"],
      ["src/b/writes.ts", 12, "json-write"],
    ]);
  });

  it("fails on a .json() read of a request or a response outside the JSON owners", () => {
    const reads = [
      "const body = await request.json();",
      'const names = (await (await ok(await call("/index"))).json()) as string[];',
      "const q = await request.json().catch(() => ({}));",
    ].join("\n");
    const issues = checkFormats(fixture, { "src/a/owner.ts": reads, "src/b/user.ts": reads });
    expect(issues.map((i) => [i.file, i.line, i.kind])).toEqual([
      ["src/b/user.ts", 1, "json-read"],
      ["src/b/user.ts", 2, "json-read"],
      ["src/b/user.ts", 3, "json-read"],
    ]);
  });

  it("fails on JSON.parse outside the listed files, with its line", () => {
    const issues = checkFormats(fixture, {
      "src/b/user.ts": "/* a\n comment */\nconst t = `a\nb`;\nconst v = JSON.parse(text);",
    });
    expect(issues).toEqual([expect.objectContaining({ kind: "json-parse", line: 5 })]);
  });

  it("scans JSX in .tsx: attributes, text and expressions, with their lines", () => {
    const source = [
      "const id = <T,>(x: T) => x;",
      "function F<T extends object>(p: T) {",
      "  const [v] = useState<string>('init');",
      "  return (",
      "    <div title=\"record.json\" data-x={a < b ? 'lt' : `ge`}>",
      "      <b>bold</b> don't stop",
      "      {/* a comment, not a 'literal' */}",
      "      <>",
      "        frag record.json",
      "        <br />",
      "      </>",
      "      {list.map((i) => <i key={i}>{i / 2}</i>)}",
      "    </div>",
      "  );",
      "}",
      "const after = 'after'; // it's a comment",
      "const r = x / 2 + JSON.parse(s);",
    ].join("\n");
    const { literals, code, bare } = scanLiterals(source, { jsx: true });
    expect(literals.map((l) => `${l.line}:${l.text}`)).toEqual([
      "3:init",
      "5:record.json",
      "5:lt",
      "5:ge",
      "6:bold",
      "6:don't stop",
      "9:frag record.json",
      "16:after",
    ]);
    const lines = source.split("\n").length;
    expect(code.split("\n")).toHaveLength(lines);
    expect(bare.split("\n")).toHaveLength(lines);
    expect(code.split("\n")[16]).toMatch(/JSON\.parse/);
    expect(bare).not.toMatch(/comment/);
    expect(code).not.toMatch(/record\.json/);
  });

  it("fails on a literal in a .tsx file's JSX, on its line, and skips a #! line", () => {
    const issues = checkFormats(fixture, {
      "src/b/view.tsx": [
        "export const V = () => (",
        "  <p>",
        '    <b>saved</b> to <a href="record.json">the record</a>',
        "  </p>",
        ");",
        "const later = 'record.json';",
      ].join("\n"),
      "src/b/bin.ts": "#!/usr/bin/env node\nconst p = 'record.json';",
    });
    expect(issues.map((i) => [i.file, i.line, i.kind])).toEqual([
      ["src/b/view.tsx", 3, "literal"],
      ["src/b/view.tsx", 6, "literal"],
      ["src/b/bin.ts", 2, "literal"],
    ]);
  });

  it("scans strings, template parts, nested templates and regular expressions, not comments", () => {
    const { literals } = scanLiterals(
      [
        "// 'comment'",
        "const a = 'one' + \"two\";",
        // biome-ignore lint/suspicious/noTemplateCurlyInString: source text of a fixture
        "const b = `three${f(`four${x}`)}five`;",
        "const c = x / 2 / y; const d = /six\\/[/]/g;",
        "/* `seven` */",
      ].join("\n"),
    );
    expect(literals.map((l) => l.text)).toEqual([
      "one",
      "two",
      "three",
      "four",
      "",
      "five",
      "six\\/[/]",
    ]);
  });
});
