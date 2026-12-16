// Writes paths/*.json (one per end, loop and decline of MAPPING.md). node gen-paths.mjs
import { writeFileSync, mkdirSync } from "node:fs";
const here = new URL(".", import.meta.url).pathname;
mkdirSync(`${here}paths`, { recursive: true });
const params = (request, extra = {}) => ({
  request, tracker: "$FIXTURES/tracker", repos: "$FIXTURES/repos", checkouts: "$FIXTURES/checkouts", docs: "$FIXTURES/docs",
  laneBrief: "$FIXTURES/docs/LANE-BRIEF.md", reviewerBrief: "$FIXTURES/docs/REVIEWER-BRIEF.md", bin: "$FIXTURES/bin", ...extra });
const path = (name, p) => writeFileSync(`${here}paths/${name}.json`, JSON.stringify({ process: "Followup", answers: [], ...p }, null, 2) + "\n");

// 1. A list (no root ticket): two lanes, bug before feature, clean gates, both released.
path("list-all-merged", { expect: "done", params: params("Please resolve acme/core#1, acme/core#2 and acme/app#1"),
  route: ["Collect:collected", "Lanes:lanesDone", "Publish:published", "Publish:published", "HasRoot:noRoot", "Tell:done", "!PostHandoff"],
  children: { Lane: 2 }, visits: { "root.1/Fix": 2, "root.2/Fix": 1, "root.1/Review": 3, "root.1/FixFindings": 0, Publish: 2, Collect: 1 },
  vars: { "laneList.0.issues.0.ref": "acme/core#2", "laneList.0.issues.1.ref": "acme/core#1", "laneList.1.repo": "acme/app",
    "releases.acme/core.versions": ["@acme/core@1.3.0"], "releases.acme/app.versions": ["@acme/app@0.5.0"], "waiting": [] },
  files: { "report.md": "# Nothing waits on you", "progress.md": ["Progress:", "| acme/core#2 |", "| acme/core#1 |", "| acme/app#1 |"] } });

// 2. A medium finding fixed before merging; an issue filed along the way; root ticket, nothing waiting: no label.
path("fix-then-merge", { expect: "done", params: params("acme/meta#2"),
  route: ["root.1/Judge:fixThenMerge", "root.1/FixFindings:fixedMerge", "root.1/MergeIssue:merged", "PostHandoff:posted", "Tell:done", "!root.1/Judge:reverify"],
  visits: { "root.1/Review": 2, "root.1/FixFindings": 1 }, vars: { labelResult: "none", rootRef: "acme/meta#2" },
  files: { "root.1/posted.md": ["<!-- gate: F1 medium fixed -->", "Closed acme/core#3."], "posted.md": ["Progress:", "!ready-for-human"] } });

// 3. A class d finding the judge first lowers ("responses are unreadable"): sent back once, then critical → fix → re-verify → merge.
path("reverify-judge-once", { expect: "done", params: params("acme/meta#3"),
  route: ["root.1/Judge:misjudged", "root.1/Judge:reverify", "root.1/FixFindings:fixedReverify", "root.1/Review:reviewed", "root.1/Judge:merge", "root.1/MergeIssue:merged"],
  visits: { "root.1/Review": 3, "root.1/Judge": 4, "root.1/FixFindings": 1 },
  files: { "root.1/posted.md": "<!-- gate: F2 critical fixed -->", "root.1/verdict.md": "Decision: merge" } });

// 4. A test that skips the production path: the reviewer reproduces through the transport; a fail-open finding is raised to high and fixed.
path("reproduce", { expect: "done", params: params("acme/meta#4"),
  route: ["root.1/Judge:reproduce", "root.1/Review:reviewed", "root.1/Judge:fixThenMerge", "root.1/FixFindings:fixedMerge", "root.1/MergeIssue:merged", "!root.1/Judge:reverify"],
  visits: { "root.1/Review": 3 },
  files: { "root.1/posted.md": "<!-- gate: F4 high fixed -->" } });

// 5. Two lanes ending differently: core merges; app#2 keeps a critical through three passes → waiting on human,
//    then the same blocked branch name twice (asked again), a new one, app#3 merges, both repos released in layer order.
path("three-passes-new-branch", { expect: "waitingOnHuman", params: params("acme/meta#5"),
  route: ["root.2/Judge:waitOnHuman", "root.2/Park:parkedMore", "root.2/AskBranch:sameBranch", "root.2/AskBranch:sameBranch", "root.2/AskBranch:newBranch",
    "root.2/MergeIssue:merged", "root.2/VersionPr", "Publish:published", "Publish:published", "PostHandoff:posted", "Tell:waitingOnHuman"],
  children: { Lane: 2 }, visits: { "root.2/Review": 5, "root.2/AskBranch": 3, "root.1/Fix": 1, Publish: 2 },
  forms: { "root.2/branch#2": "holds a pull request left open" },
  vars: { labelResult: "ready-for-human", "laneResults.1.issues.0.status": "waiting", "laneResults.1.issues.1.status": "merged", "releases.acme/core.status": "published" },
  answers: [{ request: "root.2/AskBranch/branch", value: { branch: "claude/followup" } }, { request: "root.2/AskBranch/branch", value: { branch: "claude/followup" } },
    { request: "root.2/AskBranch/branch", value: { branch: "claude/followup-2" } }],
  files: { "progress.md": "Waiting on human: 1. acme/app#2", "report.md": ["# Waiting on human", "acme/app#2"], "root.2/posted.md": "Closed acme/app#3." } });

// 6. The human declines to name another branch: the lane stops, app#3 not started, no release, a handoff note.
path("branch-declined", { expect: "waitingOnHuman", params: params("acme/meta#6"),
  route: ["root.1/Park:parkedMore", "root.1/AskBranch:declined", "root.1/Report", "!root.1/VersionPr", "!Publish", "DraftHandoff:drafted", "PostHandoff:posted"],
  visits: { "root.1/Fix": 1, "root.1/AskBranch": 1 },
  vars: { "laneResults.0.issues.1.status": "notStarted", "laneResults.0.stopped": true, noteWritten: true },
  answers: [{ request: "root.1/AskBranch/branch", decline: "Not now" }],
  files: { "handoff.md": ["## Waiting on human", "acme/app#3"], "progress.md": "lane stopped", "posted.md": "Handoff note" } });

// 7. A brand-new package: the version PR stays open, Waiting on human: first publish; a Wayfinder root ticket gets a comment, no label.
path("first-publish-wayfinder", { expect: "waitingOnHuman", params: params("acme/meta#7"),
  route: ["Publish:firstPublishNeeded", "PostHandoff:posted", "Tell:waitingOnHuman"],
  vars: { labelResult: "wayfinder-comment", "releases.acme/newpkg.status": "firstPublish" },
  files: { "posted.md": ["Waiting on human", "!ready-for-human"], "progress.md": "Waiting on human: 1. acme/newpkg release" } });

// 8. A 404 for an existing package: npm trust commands, re-run the failed publish job.
path("trust-missing", { expect: "waitingOnHuman", params: params("acme/meta#8"),
  route: ["Publish:trustMissing", "Tell:waitingOnHuman"],
  vars: { labelResult: "ready-for-human", "releases.acme/legacy.status": "trustMissing" },
  files: { "progress.md": ["npm trust github @acme/dates", "re-run the failed publish job"] } });

// 9. The version PR's gate needs a maintainer: parked on the version PR, nothing published.
path("release-blocked", { expect: "waitingOnHuman", params: params("acme/meta#9"),
  route: ["root.1/MergeIssue:merged", "root.1/VersionPr:versionHandedBack", "root.1/Judge:waitOnHuman", "root.1/Park:parkedRelease", "!Publish"],
  visits: { "root.1/Review": 2, "root.1/AskBranch": 0 },
  vars: { "laneResults.0.version.status": "blocked", "laneResults.0.issues.0.status": "merged" },
  files: { "root.1/posted.md": "Commented on version PR #900: Waiting on human", "progress.md": "acme/risky version PR #900" } });

// 10. CI stays red: the PR is parked at once (last issue: no branch question), no release.
path("ci-red", { expect: "waitingOnHuman", params: params("acme/meta#10"),
  route: ["root.1/Fix:ciRed", "root.1/Park:parkedLast", "root.1/Pick:noRelease", "!root.1/Review", "!Publish"],
  visits: { "root.1/AskBranch": 0 },
  vars: { "laneResults.0.issues.0.status": "waiting", "laneResults.0.version.status": "none" },
  files: { "root.1/posted.md": "stays red" } });

// 11. Every linked issue fails a check: closed, live claim, duplicate. No lanes.
path("nothing-to-do", { expect: "done", params: params("acme/meta#11"),
  route: ["Collect:nothingToDo", "Gather", "PickRelease:releasesDone", "PostHandoff:posted", "!Prepare", "!Lanes"],
  children: { Lane: 0 },
  vars: { "setAsideList.0.reason": "closed", "setAsideList.1.reason": "live claim: claimed by session 4711, active today", "setAsideList.2.reason": "duplicate of acme/core#1" },
  files: { "progress.md": ["| acme/core#90 | set aside: closed", "| acme/core#92 | set aside: duplicate"] } });

// 12. The tracker cannot be read: Collect fails.
path("tracker-missing", { expect: "failed", params: params("acme/meta#2", { tracker: "$FIXTURES/missing" }), route: ["!Prepare"], visits: { Collect: 1 } });

// 13. An issue that builds on another: the first order breaks it, sent back once.
path("collect-order-once", { expect: "done", params: params("acme/meta#13"),
  route: ["Collect:unordered", "Collect:collected", "Lanes:lanesDone"], visits: { Collect: 2 },
  vars: { "laneList.0.issues.0.ref": "acme/app#5", "laneList.0.issues.1.ref": "acme/app#4" } });

// 14. Two issues that build on each other: the lanes break the rule three times.
path("collect-bound", { expect: "checkFailed", params: params("acme/meta#14"),
  route: ["Collect:unordered", "Collect:unordered", "Collect:checkFailed", "!Prepare"], visits: { Collect: 3 } });

// 15. The judge keeps lowering a class d finding: three tries, then the PR waits on a human.
path("judge-bound", { expect: "waitingOnHuman", params: params("acme/meta#15"),
  route: ["root.1/Judge:misjudged", "root.1/Judge:misjudged", "root.1/Judge:checkFailed", "root.1/Park:parkedLast", "!root.1/MergeIssue"],
  visits: { "root.1/Judge": 3, "root.1/Review": 1 },
  files: { "root.1/posted.md": "broke the rubric three times" } });

// 16. A lane's issue cannot be worked: the lane fails, the run ends childFailed.
path("lane-failed", { expect: "childFailed", params: params("acme/meta#16"),
  route: ["Lanes:childFailed", "!Gather"], children: { Lane: 1 }, visits: { "root.1/Fix": 1 } });
console.log("paths written");
