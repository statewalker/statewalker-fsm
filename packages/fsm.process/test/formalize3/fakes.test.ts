// The fakes of outside systems the compiler writes (fixtures/): a fake CLI that remembers what it was
// told, and a git repository with somewhere to push.
import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtures } from "../../docs/from-description-to-run/formalize3/compiler/artifacts.ts";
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
        git: "repo",
        files: { "repo/README.md": "# Shop\n" },
        commits: [
          { branch: "feature", message: "Add a price", files: { "price.js": "1\n" } },
          { message: "Round it", files: { "repo/price.js": "2\n" } },
        ],
        responses: [
          { match: "^issue comment (\\d+)", keep: "comment{{1}}", stdout: "commented on #{{1}}" },
          { match: "^issue view (\\d+)", stdout: '{"number":{{1}},"last":"{{kept.comment12}}"}' },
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
  chmodSync(join(root, "bin/gh"), 0o755);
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
});
