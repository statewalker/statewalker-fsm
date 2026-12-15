// The DocSite example (statewalker/statewalker-fsm#356): its link check, its fake agent script kept
// in step with its stand-ins, and a run on its stand-ins: at most three sections written at once,
// a failed section retried by a person, a section the review sent back, an approved site.
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DOCSITE_AGENT_FILE, docSiteAgentScript } from "../../examples/docsite-agent.ts";
import { DEMO_TOC } from "../../examples/processes/DocSite/lib/demo.ts";
import { checkLinks, readToc } from "../../examples/processes/DocSite/lib/site.ts";
import { exampleCommand } from "../../examples/run.ts";
import { singleUserPolicy } from "../../src/core/index.ts";
import { createNodeHost } from "../../src/node/index.ts";

const homes: string[] = [];
afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

describe("DocSite's link check", () => {
  it("finds missing pages, missing anchors and sources nobody saw", () => {
    const pages = {
      "index.md": "# Site\n\n- [A](a.md)\n- [B](b.md#usage)\n- [Web](https://example.com)\n",
      "a.md":
        "# A\n\n## Usage\n\nSee [b](b.md) and [here](#usage).\n\n```md\n[not a link](x.md)\n```\n\n## Sources\n\n- `README.md`\n- `docs/missing.md`\n",
      "b.md": "# B\n\n## Install it\n\nSee [usage](a.md#usage) and [nowhere](c.md).\n",
    };
    const report = checkLinks(pages, new Set(["README.md"]));
    expect(report.broken).toEqual([
      { page: "index.md", link: "b.md#usage", why: "b.md has no heading #usage" },
      { page: "a.md", link: "docs/missing.md", why: "not a file the agents saw" },
      { page: "b.md", link: "c.md", why: "no page c.md" },
    ]);
    expect(report.checked).toBe(8);
  });

  it("takes a table of contents of 8 to 10 sections covering every topic", () => {
    expect(readToc(DEMO_TOC)).toEqual({ toc: DEMO_TOC });
    expect(readToc(DEMO_TOC.slice(0, 7))).toEqual({
      problem: "toc has 7 sections; it needs 8 to 10",
    });
    const noAgents = DEMO_TOC.map((s) => (s.topic === "agents" ? { ...s, topic: "how-to" } : s));
    expect(readToc(noAgents)).toEqual({ problem: 'no section covers the topic "agents"' });
  });
});

describe("DocSite's fake agent script", () => {
  it("is made from the stand-ins' material (node examples/docsite-agent.ts --write)", async () => {
    expect(JSON.parse(await readFile(DOCSITE_AGENT_FILE, "utf8"))).toEqual(docSiteAgentScript());
  });
});

describe("DocSite on its stand-ins", { timeout: 60_000 }, () => {
  it("writes three sections at a time, retries a failed one, revises one, and is approved", async () => {
    const home = await mkdtemp(join(tmpdir(), "fsm-docsite-"));
    homes.push(home);
    const out: string[] = [];
    const code = await exampleCommand(["DocSite", "--answers", "--home", home], {
      cwd: process.cwd(),
      stdout: (t) => out.push(t),
      stderr: (t) => out.push(t),
    });
    expect(code).toBe(0);
    expect(out.join("")).toContain("run r1: ended (approve)");

    const host = await createNodeHost({ home, policy: singleUserPolicy() });
    try {
      const state = await host.history.restore("r1");
      const root = state.instances.find((i) => i.instance === "root");
      expect(root?.variables).toMatchObject({
        round: 1,
        revised: { "tutorial-first-repo": "written" },
        links: { broken: [] },
      });
      // Each section's sub-process: from its first step (a child waiting its turn has none yet)
      // to its end, as history stamps (which sort in time).
      const spans: [string, string][] = [];
      for (const i of state.instances.filter((i) => i.instance !== "root")) {
        let first: string | undefined;
        let end: string | undefined;
        for await (const e of host.history.entries("r1", i.instance)) {
          if (e.type === "step") first ??= e.stamp;
          if (e.type === "end") end = e.stamp;
        }
        spans.push([first as string, end as string]);
      }
      expect(spans).toHaveLength(DEMO_TOC.length + 1); // and the one the review sent back
      const most = Math.max(
        ...spans.map(([s]) => spans.filter(([a, b]) => a <= s && s < b).length),
      );
      expect(most).toBeGreaterThan(1);
      expect(most).toBeLessThanOrEqual(3);

      const failed: string[] = [];
      for await (const e of host.history.entries("r1", "root.7")) {
        if (e.type === "step" && (e as { event?: string }).event)
          failed.push((e as { event: string }).event);
      }
      expect(failed).toEqual(["gathered", "failed", "retry", "gathered", "drafted", "written"]);
    } finally {
      await host.close();
    }
    const site = await readdir(join(home, "runs/r1/instances/root/data/site"));
    expect(site.sort()).toEqual(["index.md", ...DEMO_TOC.map((s) => `${s.id}.md`)].sort());
  });
});
