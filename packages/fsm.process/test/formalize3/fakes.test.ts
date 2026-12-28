// The fakes of outside systems the compiler writes (fixtures/): a fake CLI that remembers what it was
// told, and a git repository with somewhere to push.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtures } from "../../docs/from-description-to-run/formalize3/compiler/artifacts.ts";
import { completeness } from "../../docs/from-description-to-run/formalize3/compiler/completeness.ts";
import type { Model } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";

const SRC = "the source";
const model = {
  title: "T",
  roles: [
    {
      id: "tracker",
      kind: "system",
      description: "The tracker.",
      src: SRC,
      fake: {
        tool: "gh",
        git: ["repo", "docs-site"],
        files: { "repo/README.md": "# Shop\n", "docs-site/index.md": "# Docs\n" },
        commits: [
          { branch: "feature", message: "Add a price", files: { "price.js": "1\n" } },
          { message: "Round it", files: { "repo/price.js": "2\n" } },
          { repo: "docs-site", branch: "guide", message: "Say it", files: { "guide.md": "x\n" } },
        ],
        responses: [
          { match: "^pr view (\\S+)", stdout: '{"head":"{{head.repo:{{1}}}}"}' },
          { match: "^issue edit (\\d+)", keep: "label{{1}}", stdout: "edited" },
          {
            match: "^block (\\d+) by (\\d+)",
            add: { to: "blockers{{1}}", item: '{"number":{{2}}}' },
            stdout: "{}",
          },
          { match: "^blockers (\\d+)", stdout: "[{{list.blockers{{1}}}}]" },
          {
            match: "^labels (\\d+)",
            stdout: '{"labels":[{"name":"{{kept.label{{1}}}}"}],"names":["{{kept.label{{1}}}}"]}',
          },
          { match: "^label (\\d+)", stdout: "{{kept.label{{1}}}}" },
          { match: "^issue comment (\\d+)", keep: "comment{{1}}", stdout: "commented on #{{1}}" },
          { match: "^issue view (\\d+)", stdout: '{"number":{{1}},"last":"{{kept.comment12}}"}' },
          { match: "^pr merge (\\S+)", merges: "repo:{{1}}", sets: "released", stdout: "Merged" },
        ],
      },
    },
    {
      id: "registry",
      kind: "system",
      description: "The registry.",
      src: SRC,
      fake: {
        tool: "npm",
        responses: [
          { match: "^view", when: "released", stdout: "1.1.0 {{kept.comment12}}" },
          { match: "^view", stdout: "1.0.0" },
        ],
      },
    },
  ],
  processes: [],
} as unknown as Model;

let root = "";
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "fakes-"));
  for (const [path, text] of Object.entries(fixtures(model))) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  for (const tool of ["gh", "npm"]) chmodSync(join(root, "bin", tool), 0o755);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));
const gh = (...args: string[]) =>
  execFileSync(join(root, "bin/gh"), args, { encoding: "utf8" }).trim();

describe("a fake command", () => {
  it("answers about the item asked for, with what an earlier call sent", () => {
    expect(JSON.parse(gh("issue", "view", "12"))).toEqual({ number: 12, last: "" });
    expect(gh("issue", "comment", "12", "--body", 'Ready.\n"Yes"')).toBe("commented on #12");
    expect(JSON.parse(gh("issue", "view", "12")).last).toBe('Ready.\n"Yes"');
  });

  it("lists what was linked, for the item it was linked to, once each", () => {
    expect(gh("blockers", "42")).toBe("[]");
    for (const by of ["40", "41", "40"]) gh("block", "42", "by", by);
    expect(JSON.parse(gh("blockers", "42"))).toEqual([{ number: 40 }, { number: 41 }]);
    expect(gh("blockers", "43")).toBe("[]");
  });

  it("shows a label as it was set, not the whole call", () => {
    gh("issue", "edit", "12", "--add-label", "ready-for-human");
    expect(gh("label", "12")).toBe("ready-for-human");
  });

  it("keeps an item's labels as a set, one entry each in JSON", () => {
    const names = () => JSON.parse(gh("labels", "14")) as { labels: object[]; names: string[] };
    gh("issue", "edit", "14", "--add-label", "bug", "--add-label", "ready-for-agent");
    expect(names().names).toEqual(["bug", "ready-for-agent"]);
    expect(names().labels).toEqual([{ name: "bug" }, { name: "ready-for-agent" }]);
    gh("issue", "edit", "14", "--remove-label", "ready-for-agent", "--add-label", "wontfix,late");
    expect(names().names).toEqual(["bug", "wontfix", "late"]);
    gh("issue", "edit", "14", "--remove-label", "bug,wontfix,late");
    expect(names()).toEqual({ labels: [], names: [] });
  });
});

describe("a fake repository", () => {
  it("has its commits on the branch they name, and an origin that takes a push", () => {
    execFileSync("sh", ["setup.sh"], { cwd: root });
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: join(root, "repo"), encoding: "utf8", stdio: "pipe" });
    expect(git("log", "--format=%s", "main..feature").trim().split("\n")).toEqual([
      "Round it",
      "Add a price",
    ]);
    expect(git("show", "feature:price.js")).toBe("2\n");
    git("checkout", "-q", "-b", "fix");
    git("push", "-q", "origin", "fix");
    expect(git("ls-remote", "--heads", "origin")).toMatch(
      /refs\/heads\/fix[\s\S]*refs\/heads\/main/,
    );
  });

  it("may be one of several, each with an origin of its own, whose heads a call shows", () => {
    const git = (dir: string, ...args: string[]) =>
      execFileSync("git", args, { cwd: join(root, dir), encoding: "utf8", stdio: "pipe" }).trim();
    expect(git("docs-site", "log", "--format=%s", "main..guide")).toBe("Say it");
    expect(git("docs-site", "ls-remote", "--heads", "origin")).not.toMatch(/feature/);
    expect(JSON.parse(gh("pr", "view", "later")).head).toBe("");
    git("repo", "checkout", "-q", "-b", "later");
    git(
      "repo",
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.org",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "More",
    );
    git("repo", "push", "-q", "origin", "later");
    expect(JSON.parse(gh("pr", "view", "later")).head).toBe(git("repo", "rev-parse", "HEAD"));
  });
});

describe("a release bot's branch", () => {
  const release = mkdtempSync(join(tmpdir(), "fakes-bot-"));
  afterAll(() => rmSync(release, { recursive: true, force: true }));
  it("is on the new main after a merge, and nobody's working copy starts on it", () => {
    const m = structuredClone(model);
    const fake = m.roles[0].fake as { git: string[]; files: object; commits: object[] };
    fake.git = ["repo"];
    fake.commits = [
      { branch: "feature", message: "Add a price", files: { "price.js": "1\n" } },
      { branch: "changeset-release/main", message: "version", files: { "CHANGELOG.md": "1\n" } },
    ];
    for (const [path, text] of Object.entries(fixtures(m))) {
      mkdirSync(dirname(join(release, path)), { recursive: true });
      writeFileSync(join(release, path), text);
    }
    chmodSync(join(release, "bin/gh"), 0o755);
    execFileSync("sh", ["setup.sh"], { cwd: release });
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: join(release, "repo"), encoding: "utf8" }).trim();
    expect(git("branch", "--show-current")).toBe("main");
    execFileSync(join(release, "bin/gh"), ["pr", "merge", "feature"]);
    git("fetch", "-q", "origin");
    expect(git("show", "origin/changeset-release/main:price.js")).toBe("1");
    expect(git("log", "--format=%s", "origin/changeset-release/main..origin/main")).toBe("");
  });
});

describe("a merge", () => {
  it("moves the fake repository's main, and what every other fake says after it", () => {
    const git = (...args: string[]) =>
      execFileSync("git", args, {
        cwd: join(root, "repo"),
        encoding: "utf8",
        stdio: "pipe",
      }).trim();
    const npm = () => execFileSync(join(root, "bin/npm"), ["view", "shop"], { encoding: "utf8" });
    expect(npm()).toBe("1.0.0\n");
    gh("issue", "comment", "12", "--body", "Out");
    expect(gh("pr", "merge", "feature")).toBe("Merged");
    git("fetch", "-q", "origin");
    expect(git("show", "origin/main:price.js")).toBe("2");
    expect(git("log", "-1", "--format=%s", "origin/main")).toBe("Merge feature");
    expect(npm()).toBe("1.1.0 Out\n");
  });
  it("of a branch nobody pushed is refused, and leaves the rest as it was", () => {
    expect(() =>
      execFileSync(join(root, "bin/gh"), ["pr", "merge", "nowhere"], { stdio: "pipe" }),
    ).toThrow(/nowhere/);
  });
});

describe("a fake that contradicts itself", () => {
  const found = (change: (responses: Record<string, unknown>[]) => void) => {
    const m = structuredClone(model);
    change((m.roles[0].fake?.responses ?? []) as Record<string, unknown>[]);
    return completeness(m)
      .map((x) => x.rule)
      .filter((x) => x.startsWith("fake-"));
  };
  it("is reported: a merge that moves nothing, a head no repository has", () => {
    expect(found(() => {})).toEqual([]);
    expect(found((r) => delete r[8].merges)).toEqual(["fake-merge"]);
    const edges = (link: string) =>
      found((r) =>
        r.push(
          { match: link, sets: "edges", stdout: "{}" },
          { match: "^edges", when: "edges", stdout: '[{"number":41}]' },
        ),
      );
    expect(edges("^link (4[0-9]) by")).toEqual(["fake-fixed"]);
    expect(edges("^link 42 by 41")).toEqual([]);
    expect(
      found((r) => r.push({ match: "^pr list", stdout: '[{"headRefOid":"c0de23c0de23c0de"}]' })),
    ).toEqual(["fake-head"]);
  });
});
