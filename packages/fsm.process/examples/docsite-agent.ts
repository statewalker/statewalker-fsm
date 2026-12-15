// DocSite's fake agent script (processes/DocSite/examples/agent.json), made from the same material
// as its scripted stand-ins (the processes' lib/demo.ts), so the fake CLI and the stand-ins write
// the same site. The fake plays the first call whose `match` the prompt contains, so the more
// specific matches come first: a Draft prompt holds its section's notes, a Gather prompt only its
// section. `test/examples/docsite.test.ts` checks the file is up to date; rewrite it with
//   node --experimental-strip-types examples/docsite-agent.ts --write
//   pnpm biome format --write examples/processes/DocSite/examples/agent.json
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  BROKEN_LINK_SECTION,
  DEMO_SOURCES,
  demoNotes,
  demoPage,
  FLAKY_SECTION,
} from "./processes/DocSection/lib/demo.ts";
import { DEMO_INVENTORY, DEMO_TOC, demoOverview } from "./processes/DocSite/lib/demo.ts";

void FLAKY_SECTION; // the fake does not fail: a CLI's crash is played by the stand-ins only

export const DOCSITE_PROJECT = "webrun-vcs";
const REASON = `The link commands.md#options is broken (commands.md has no heading #options): link the page itself.`;

export function docSiteAgentScript() {
  const contents = DEMO_TOC.map(({ id, title }) => ({ id, title }));
  const revisedNotes = (id: string) =>
    `- Notes for ${id} (revised): the review's reason is fixed.\n`;
  return {
    calls: [
      {
        match: "variable `round` = 1",
        steps: [
          { print: "Reviewing the revised site." },
          { submit: { review: "Coherent.", sendBack: [] } },
        ],
      },
      {
        match: "# DocSite › Review",
        steps: [
          { print: "Reviewing the site." },
          {
            submit: {
              review: `## Links\n\n- ${BROKEN_LINK_SECTION}.md: commands.md#options is broken.\n`,
              sendBack: [{ id: BROKEN_LINK_SECTION, reason: REASON }],
            },
          },
        ],
      },
      {
        match: "# DocSite › Overview",
        steps: [
          { write: "site/index.md", text: demoOverview(DOCSITE_PROJECT, contents) },
          { submit: {} },
        ],
      },
      {
        match: "# DocSite › Plan",
        steps: [
          { print: "Reading the source folder." },
          { submit: { toc: DEMO_TOC, inventory: DEMO_INVENTORY } },
        ],
      },
      ...DEMO_TOC.flatMap((section) => [
        {
          match: revisedNotes(section.id).trim().slice(2, 40),
          steps: [{ write: "section.md", text: demoPage(section, contents, true) }, { submit: {} }],
        },
        {
          match: demoNotes(section).trim().slice(2, 40),
          steps: [
            { write: "section.md", text: demoPage(section, contents, false) },
            { submit: {} },
          ],
        },
      ]),
      {
        match: `variable \`reason\` = ${JSON.stringify(REASON).slice(0, 20)}`,
        steps: [{ submit: { notes: revisedNotes(BROKEN_LINK_SECTION), sources: DEMO_SOURCES } }],
      },
      ...DEMO_TOC.map((section) => ({
        match: `"id":"${section.id}"`,
        steps: [{ submit: { notes: demoNotes(section), sources: DEMO_SOURCES } }],
      })),
    ],
  };
}

export const DOCSITE_AGENT_FILE = fileURLToPath(
  new URL("./processes/DocSite/examples/agent.json", import.meta.url),
);

export const encodeDocSiteAgentScript = () => `${JSON.stringify(docSiteAgentScript(), null, 2)}\n`;

if (process.argv.includes("--write")) writeFileSync(DOCSITE_AGENT_FILE, encodeDocSiteAgentScript());
