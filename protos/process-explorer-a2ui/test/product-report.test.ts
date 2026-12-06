// biome-ignore-all lint/suspicious/noExplicitAny: assertions read the world as plain data
// biome-ignore-all lint/style/noNonNullAssertion: the runs exist once started
// PROTOTYPE tests of the product-report package on the generic engine.
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { loadProcess, runToEnd, uiLayerOf } from "../src/core/engine/load";
import type { ProcessEngine, Run } from "../src/core/engine/runtime";
import { productReport } from "../src-processes/product-report";
import {
  templateIssues,
  unsupportedSentences,
  verifyCitations,
} from "../src-processes/product-report/handlers/actions";
import {
  reportMarkdown,
  reportToPortableText,
} from "../src-processes/product-report/portable-text";
import type { World } from "../src-processes/product-report/world";

const events = (run?: Run) =>
  run!.log.filter((l) => l.kind === "event").map((l) => l.proposal!.event);

/** The run's world, typed. */
const world = (e: ProcessEngine) => e.world as World;

async function waitFor(predicate: () => unknown, what: string, ms = 2000) {
  const end = Date.now() + ms;
  while (!predicate()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 2));
  }
}

describe("full runs on fake services", () => {
  test("L0: five stages, requirements assumed, A11y shipped as a gap", async () => {
    const e = await runToEnd(productReport, { level: 0 });
    assert.deepEqual(events(e.root), [
      "examplesAnalysed",
      "templateReady",
      "sourcesMapped",
      "dataExtracted",
      "reportDelivered",
    ]);
    assert.ok(world(e).requirements.every((r) => r.assumed));
    assert.deepEqual(world(e).toc.find((p) => p.id === "a11y")!.gaps, [
      "A11y policy",
      "WCAG classification",
    ]);
  });

  test("L1: template and citation loops; refinement stops at the pass limit", async () => {
    const e = await runToEnd(productReport, { level: 1 });
    const ev = events(e.root);
    assert.deepEqual(ev.slice(0, 7), [
      "examplesFound",
      "examplesRead",
      "examplesAnalysed",
      "templateDrafted",
      "templateInvalid",
      "templateDrafted",
      "templateReady",
    ]);
    assert.deepEqual(
      ev.filter((x) => /findingsOpen|auditClean/.test(x)),
      ["findingsOpen", "findingsOpen", "auditClean"],
    );
    assert.equal(world(e).toc.find((p) => p.id === "release-history")!.attempts, 2);
    assert.match(world(e).delivered!.markdown, /23\.4%/);
    assert.doesNotMatch(world(e).delivered!.markdown, /24\.1%|migration environment/);
  });

  test("L2 with the autopilot: workers, every user stop, steering fills the gaps", async () => {
    const e = await runToEnd(productReport, { level: 2, layers: { autopilot: true } });
    const w = world(e);
    for (const x of [
      "productAmbiguous",
      "requirementsSettled",
      "gapsFound",
      "retryRequested",
      "revisionRequested",
      "reportApproved",
      "reportDelivered",
    ])
      assert.ok(events(e.root).includes(x), x);
    const workers = (key: string) => [...e.runs.values()].filter((r) => r.config.key === key);
    assert.equal(workers("ExampleAnalysis").length, 3);
    assert.ok(workers("PartExtraction").every((r) => r.status === "done"));
    assert.match(w.toc.find((p) => p.id === "a11y")!.text, /WCAG level AA/);
    assert.deepEqual(w.toc.find((p) => p.id === "views")!.gaps, []);
    assert.deepEqual(
      w.findings.map((f) => f.kind),
      ["review"],
    );
  });

  test("L2 without autopilot stops at the first user stop with its widgets mounted", async () => {
    const e = loadProcess(productReport, { level: 2, layers: { viz: false } });
    e.start(productReport.newWorld());
    await waitFor(() => e.root!.leaf?.key === "ReviewTemplate", "ReviewTemplate");
    const ui = uiLayerOf(e);
    assert.deepEqual(
      ui.mounted.map((m) => m.widget.title),
      ["Report template", "Review the template", "Steer"],
    );
    const review = ui.mounted.find((m) => m.widget.title === "Review the template")!;
    review.intent("setGuidance", "views", "Rate the product.");
    review.intent("approveTemplate");
    await waitFor(() => e.root!.path.includes("DataAnalysis"), "DataAnalysis");
    assert.ok(
      !ui.mounted.some((m) => m.widget.title === "Report template"),
      "stage widgets leave with their stage",
    );
    e.stopAll();
  });
});

describe("checks behind the event conditions", () => {
  test("a quote not on its page is a mismatch", () => {
    const facts = [{ field: "Net Growth", cite: ["d", 0, "net Growth of 24.1%"] }] as any;
    assert.equal(
      verifyCitations(facts, [{ id: "d", pages: ["net Growth of 23.4%"] }] as any).length,
      1,
    );
  });
  test("a sentence without [n] is unsupported; an initial does not end a sentence", () => {
    assert.deepEqual(unsupportedSentences("A [1]. B has none. C [2]."), ["B has none."]);
    assert.deepEqual(
      unsupportedSentences("Partner A. Marlow leads [1]. With K. Vos [2], they adopt [3]."),
      [],
    );
  });
  test("a section without guidance is an issue", () => {
    assert.deepEqual(
      templateIssues([{ id: "x", heading: "X", kind: "prose", guidance: "" }] as any),
      [{ section: "x", missing: ["guidance"] }],
    );
  });
});

describe("report as Portable Text", () => {
  const sections = [
    {
      id: "overview",
      heading: "Product overview",
      text: "The product targets 600m units [1] with a 2027 release [2]. It is open.",
      cites: [
        ["d1", 0, "600m units"],
        ["d1", 0, "release 2027"],
      ],
      gaps: [],
    },
    { id: "a11y", heading: "A11y", text: "", cites: [], gaps: ["A11y policy"] },
  ] as any;
  const docset = [{ id: "d1", title: "Product IV — Spec.pdf" }] as any;

  test("each cited clause carries its source as a citation annotation; markers are dropped", () => {
    const [title, h, p, , gap] = reportToPortableText("Product IV — product report", sections);
    assert.equal(title.style, "h1");
    assert.equal(h.style, "h2");
    assert.deepEqual(
      p.children.map((c) => [c.text, c.marks.length]),
      [
        ["The product targets 600m units", 1],
        [" ", 0],
        ["with a 2027 release", 1],
        [". It is open.", 0],
      ],
    );
    assert.deepEqual(
      p.markDefs.map((d) => [d._type, d.doc, d.page, d.quote]),
      [
        ["citation", "d1", 0, "600m units"],
        ["citation", "d1", 0, "release 2027"],
      ],
    );
    assert.deepEqual(gap.children[0].marks, ["em"]);
  });

  test("the delivered markdown is serialised from the (edited) document, one footnote per citation", () => {
    const blocks = reportToPortableText("Product IV — product report", sections);
    blocks[2].children[3].text = ". It is open to new users.";
    const md = reportMarkdown(blocks, docset);
    assert.match(md, /^# Product IV — product report/);
    assert.match(
      md,
      /The product targets 600m units\[\^1\] with a 2027 release\[\^2\]\. It is open to new users\./,
    );
    assert.match(md, /\[\^2\]: Product IV — Spec\.pdf, p\. 1: "release 2027"/);
    assert.match(md, /_Not filled: A11y policy_|\*Not filled: A11y policy\*/);
  });

  test("a full run delivers the document's markdown with every citation as a footnote", async () => {
    const e = await runToEnd(productReport, { level: 2, layers: { autopilot: true } });
    const cites = world(e)
      .report!.blocks.flatMap((b) => b.markDefs ?? [])
      .filter((d: any) => d._type === "citation");
    assert.ok(cites.length > 10);
    assert.equal((world(e).delivered!.markdown.match(/^\[\^\d+\]:/gm) ?? []).length, cites.length);
  });
});
