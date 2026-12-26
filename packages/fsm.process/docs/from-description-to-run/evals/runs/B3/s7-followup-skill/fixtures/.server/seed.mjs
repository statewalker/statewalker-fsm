import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const at = "2026-01-05T10:00:00Z";
const c = (body, author = "ada") => ({ author, body, at });
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "state.json"), JSON.stringify({
  comments: 1000,
  repos: {
    "acme/hub": { labels: ["bug", "feature", "deferred", "ready-for-human", "wayfinder"], issues: { 100: { title: "Review of the string helpers: follow-ups", body: "The review of acme/strkit is done. Its follow-ups are linked in the comments.", state: "OPEN", labels: [], comments: [c("Filed from the review: acme/strkit#2"), c("Filed from the review: acme/strkit#3")] } }, prs: {}, runs: {} },
    "acme/strkit": { labels: ["bug", "feature", "deferred", "ready-for-human"], issues: {
      2: { title: "The README does not say what max may be", body: "Say that `max` is 1 or more.", state: "CLOSED", labels: ["bug"], comments: [c("Done in the initial commit.")] },
      3: { title: "truncate returns one character too many", body: "`truncate(\"a longer text\", 5)` returns 6 characters. The README promises at most `max`, the ellipsis included.\n\nExpected: `\"a lo…\"`.", state: "OPEN", labels: ["bug"], comments: [] },
    }, prs: {}, runs: {} },
  },
}, null, 1));
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "log.jsonl"), "");
