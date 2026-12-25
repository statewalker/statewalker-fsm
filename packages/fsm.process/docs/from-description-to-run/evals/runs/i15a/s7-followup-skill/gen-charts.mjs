// Generates processes/*/process.json and process.fsm.json for the work folder given as argv[2].
import fs from "node:fs";
import path from "node:path";
const work = process.argv[2];
const v = (name, description, required = true) => ({ name, description, ...(required ? {} : { required: false }) });
const f = (p, description, required = true) => ({ path: p, description, ...(required ? {} : { required: false }) });
const io = (variables = [], files = []) => ({ ...(variables.length ? { variables } : {}), ...(files.length ? { files } : {}) });
const agent = (tools = ["read_data", "Bash", "Read", "Write"]) => ({ agent: { tools }, timeout: "45m" });
const FAILED = "The agent's work failed.";
const TIMED = "The agent's work ran out of time.";

// ---------------- Followup (root) ----------------
const root = {
  key: "Followup",
  roles: ["human", "coordinator", "lane", "reviewer", "ci", "publisher"],
  description: "Resolve the follow-up issues the human names, one lane per repository, and hand off.",
  outcome:
    "Every issue in a lane is merged and closed, or waits on a human with the exact steps, or its lane failed; every issue set aside has a stated reason; when Handoff ran, the root ticket has the Progress comment and report.md says the same, blocked items first.",
  transitions: [
    ["", "*", "Collect"],
    ["Collect", "collected", "RunLanes"],
    ["Collect", "nothingToDo", "Gather"],
    ["Collect", "recheck", "Collect"],
    ["Collect", "checkFailed", ""],
    ["Collect", "failed", ""],
    ["Collect", "timedOut", ""],
    ["RunLanes", "lanesEnded", "Gather"],
    ["RunLanes", "childFailed", ""],
    ["Gather", "gathered", "Handoff"],
    ["Handoff", "handedOff", "Close"],
    ["Handoff", "checkFailed", ""],
    ["Handoff", "failed", ""],
    ["Handoff", "timedOut", ""],
    ["Close", "resolved", ""],
    ["Close", "waitingOnHuman", ""],
    ["Close", "nothingToDo", ""],
  ],
  states: [
    {
      key: "Collect",
      roles: ["coordinator"],
      description:
        "Read the process documents, collect the issues the request names, check each is open, unclaimed and no duplicate, and order them into one lane per repository.",
      outcome:
        "lanes lists one lane per repository, ordered by layer from docs/projects.md, each with its issues ordered bugs first, then built-on before builder, then by number; setAside lists every other named issue with its reason; no issue appears twice; lanes.md shows both.",
      ...agent(),
      inputs: io([v("request", "The root ticket or the list of owner/repo#n references the human named."), v("world", "Root folder of the outside world: docs/, repos/, the forge CLI's host.")]),
      outputs: io(
        [
          v("lanes", "JSON array: [{ repo, layer, issues: [{ ref, number, kind: bug|feature, title, buildsOn?, notes }] }], in landing order."),
          v("setAside", "JSON array: [{ ref, reason }] for each named issue not in a lane."),
        ],
        [f("lanes.md", "The lanes and the set-aside issues, for a person.")],
      ),
      events: {
        collected: "The coordinator's lanes passed the check and hold at least one issue.",
        nothingToDo: "The coordinator's lanes passed the check and every named issue is set aside.",
        recheck: "The check found the lanes broken, with the reason.",
        checkFailed: "The check found the lanes broken a third time.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "RunLanes",
      roles: ["coordinator", "lane"],
      description: "Start one Lane per repository, all at once, and wait until every lane has ended.",
      outcome: "Every lane in lanes has ended and written its result to shared/lanes/<repo>.json.",
      inputs: io([v("laneList", "The ordered lanes."), v("world", "The outside world."), v("branch", "The session branch.")]),
      outputs: io([v("pending", "The spawn keys of the lanes.", false)]),
      spawns: ["Lane"],
      events: {
        lanesEnded: "Every spawned lane ended.",
        childFailed: "A lane failed.",
      },
    },
    {
      key: "Gather",
      roles: ["coordinator"],
      description: "Gather every lane's result and the set-aside issues into results.json.",
      outcome: "results.json lists per lane its issues with status merged or waiting, its release status, and the set-aside issues.",
      inputs: io([v("laneList", "The lanes.", false), v("setAsideList", "The set-aside issues.", false)]),
      outputs: io([v("gatheredAt", "Marker of the gathering.", false)], [f("results.json", "Per lane result plus setAside.")]),
      events: { gathered: "The handler wrote results.json." },
    },
    {
      key: "Handoff",
      roles: ["coordinator"],
      description:
        "Checkpoint the root ticket with a Progress comment, write a handoff note when the issues cannot hold what is left, link it, label the ticket when something waits on a human, and report to the human.",
      outcome:
        "progress.md holds the posted Progress comment (starting 'Progress:', a table issue → pull request → release, one 'Waiting on human:' line per waiting item); report.md starts with 'Blocked on you:' when anything waits, else 'Nothing is blocked on you.'; handoff records whether a note was written (handoff.md) and the label: ready-for-human, wayfinder-comment or none.",
      ...agent(),
      inputs: io([v("request", "The root ticket."), v("world", "The outside world.")], [f("results.json", "What every lane did.")]),
      outputs: io(
        [v("handoff", "JSON: { progressPosted: true, note: boolean, label: 'ready-for-human' | 'wayfinder-comment' | 'none' }.")],
        [
          f("progress.md", "The Progress comment as posted."),
          f("report.md", "The report to the human, blocked items first."),
          f("handoff.md", "The handoff note, only when written.", false),
        ],
      ),
      events: {
        handedOff: "The coordinator's handoff passed the check.",
        checkFailed: "The check found the handoff incomplete after the comment was posted.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "Close",
      description: "Route by the results: resolved, waiting on a human, or nothing to do.",
      outcome: "results.json is known to hold no lane, lanes all merged and released, or something waiting.",
      inputs: io([], [f("results.json", "What every lane did.")]),
      events: {
        resolved: "results.json reads every issue merged and every lane released.",
        waitingOnHuman: "results.json reads at least one item waiting on a human.",
        nothingToDo: "results.json reads no lane.",
      },
    },
  ],
};

// ---------------- Lane ----------------
const prInfoV = v("prInfo", "The pull request under the gate: { repo, pr, headSha, ticket }.");
const lane = {
  key: "Lane",
  roles: ["lane", "coordinator", "reviewer", "human", "ci", "publisher"],
  description: "Drive one repository's issues in order through fix, gate and merge, then release the repository.",
  outcome:
    "shared/lanes/<repo>.json lists each issue merged and closed, waiting on a human with the exact steps, or set aside, and the release as released, first publish needed, trust missing, not confirmed or not reached; shared/done/<repo>.json names that release status.",
  transitions: [
    ["", "*", "Prepare"],
    ["Prepare", "prepared", "Pick"],
    ["Prepare", "recheck", "Prepare"],
    ["Prepare", "checkFailed", "Report"],
    ["Prepare", "failed", ""],
    ["Prepare", "timedOut", "Crash"],
    ["Pick", "next", "Fix"],
    ["Pick", "allDone", "WaitLower"],
    ["Fix", "handedBack", "Gate"],
    ["Fix", "recheck", "Fix"],
    ["Fix", "checkFailed", "Park"],
    ["Fix", "failed", ""],
    ["Fix", "timedOut", "Crash"],
    ["WaitLower", "lowerDone", "VersionPr"],
    ["WaitLower", "lowerMissing", "GoOn"],
    ["GoOn", "goOn", "VersionPr"],
    ["GoOn", "stop", "Report"],
    ["VersionPr", "handedBack", "Gate"],
    ["VersionPr", "recheck", "VersionPr"],
    ["VersionPr", "checkFailed", "Park"],
    ["VersionPr", "failed", ""],
    ["VersionPr", "timedOut", "Crash"],
    ["Gate", "merge", "AfterGate"],
    ["Gate", "waitingOnHuman", "Park"],
    ["Gate", "checkFailed", "Park"],
    ["Gate", "failed", ""],
    ["Gate", "timedOut", "Crash"],
    ["AfterGate", "landIssue", "Land"],
    ["AfterGate", "newPackage", "Park"],
    ["AfterGate", "landRelease", "Release"],
    ["Land", "landed", "Pick"],
    ["Land", "checkFailed", "Park"],
    ["Land", "failed", ""],
    ["Land", "timedOut", "Crash"],
    ["Release", "released", "Report"],
    ["Release", "trustMissing", "Report"],
    ["Release", "checkFailed", "Report"],
    ["Release", "failed", ""],
    ["Release", "timedOut", "Crash"],
    ["Park", "parked", "AfterPark"],
    ["Park", "checkFailed", "Report"],
    ["Park", "failed", ""],
    ["Park", "timedOut", "Crash"],
    ["AfterPark", "issueHeld", "BranchAsk"],
    ["AfterPark", "releaseHeld", "Report"],
    ["BranchAsk", "branchGiven", "Pick"],
    ["BranchAsk", "unusable", "BranchAsk"],
    ["BranchAsk", "setAsideRest", "Report"],
    ["Report", "laneDone", ""],
    ["Report", "laneWaiting", ""],
    ["Crash", "failed", ""],
  ],
  states: [
    {
      key: "Prepare",
      roles: ["lane"],
      description: "Clone the repository, list its deferred bugs and note its release mechanics from its PUBLISHING.md or ci.yml.",
      outcome:
        "release.md has the sections '## Version pull request', '## Publish job' and '## First publish'; deferredBugs lists the deferred bugs (possibly none); packages lists the repository's npm packages and newPackages those never published.",
      ...agent(),
      inputs: io([v("repo", "owner/name of the repository."), v("world", "The outside world.")]),
      outputs: io(
        [
          v("deferredBugs", "JSON array of strings, one per deferred bug."),
          v("packages", "JSON array of the repository's npm package names."),
          v("newPackages", "JSON array of those packages npm does not know yet."),
        ],
        [f("release.md", "The release mechanics, three sections.")],
      ),
      events: {
        prepared: "The lane's preparation passed the check.",
        recheck: "The check found the preparation incomplete, with the reason.",
        checkFailed: "The check found the preparation incomplete a third time.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "Pick",
      description: "Pick the next issue of the lane, or go on to the release when none is left.",
      outcome: "current is the issue at position, or position is known to be past the last issue.",
      inputs: io([v("issues", "The lane's ordered issues."), v("position", "Index of the next issue.")]),
      outputs: io([v("current", "The issue being worked.", false), v("kind", "issue or release.", false), v("tries", "Check bounces of the current step.", false)]),
      events: { next: "position reads below the number of issues.", allDone: "position reads past the last issue." },
    },
    {
      key: "Fix",
      roles: ["lane", "ci"],
      description:
        "Claim the current issue, write its tests first, fix it on the lane's branch, open the pull request and get CI green on its head; hand back.",
      outcome:
        "handback names the repository, the pull request number, its 40-hex head SHA, the issue as ticket, and ci 'green' for that head; the issue carries the lane's claim.",
      ...agent(),
      inputs: io([
        v("current", "The issue: ref, number, kind, title, notes."),
        v("repo", "The repository."),
        v("world", "The outside world."),
        v("branch", "The lane's branch name."),
        v("deferredBugs", "The repository's deferred bugs."),
        v("merged", "Issues this lane already merged (the previous pull request).", false),
      ]),
      outputs: io([v("handback", "JSON: { repo, pr, headSha, ticket, ci }.")]),
      events: {
        handedBack: "The lane's handback passed the check: CI reads green on its head.",
        recheck: "The check found the handback wrong, with the reason.",
        checkFailed: "The check found the handback wrong a third time.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "WaitLower",
      description: "Wait until every lower-layer lane has reported its release.",
      outcome: "Every lane in after has written shared/done/<repo>.json, all released or some not.",
      inputs: io([v("after", "Repositories of lower layers.")]),
      outputs: io([v("lowerMissing", "Lower repositories that did not release.", false)]),
      events: {
        lowerDone: "Every lower lane's done file reads released.",
        lowerMissing: "Some lower lane's done file reads not released.",
      },
    },
    {
      key: "GoOn",
      roles: ["human"],
      description: "Ask the human whether to release this repository although a lower layer did not release.",
      outcome: "The human chose to go on or to stop.",
      inputs: io([v("lowerMissing", "Lower repositories that did not release.")]),
      outputs: io([v("goOnAnswer", "go, stop or declined.", false)]),
      events: { goOn: "The human chose to go on.", stop: "The human chose to stop, or declined." },
      asks: {
        goOn: {
          kind: "choice",
          addressee: { kinds: ["person"], roles: ["human"] },
          message: "A lower-layer repository did not release. Release this one anyway?",
          options: [
            { value: "go", label: "Release anyway" },
            { value: "stop", label: "Stop this lane" },
          ],
        },
      },
    },
    {
      key: "VersionPr",
      roles: ["lane", "ci"],
      description: "Find the repository's version pull request ('version packages'), get CI green on its head and hand it back.",
      outcome: "handback names the repository, the version pull request number, its 40-hex head SHA, ticket 'version packages', and ci 'green'.",
      ...agent(),
      inputs: io([v("repo", "The repository."), v("world", "The outside world.")], [f("release.md", "The release mechanics.")]),
      outputs: io([v("handback", "JSON: { repo, pr, headSha, ticket, ci }.")]),
      events: {
        handedBack: "The lane's handback passed the check: CI reads green on its head.",
        recheck: "The check found the handback wrong, with the reason.",
        checkFailed: "The check found the handback wrong a third time.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "Gate",
      description: "Run the merge gate on the handed-back pull request: review, judge, re-verify after critical fixes.",
      outcome: "The pull request is judged mergeable, waiting on a human, or its gate check failed.",
      transitions: [
        ["", "*", "Review"],
        ["Review", "reviewed", "Judge"],
        ["Review", "recheck", "Review"],
        ["Review", "checkFailed", ""],
        ["Review", "failed", ""],
        ["Review", "timedOut", ""],
        ["Judge", "merge", ""],
        ["Judge", "reverify", "GateFix"],
        ["Judge", "waitingOnHuman", ""],
        ["Judge", "recheck", "Judge"],
        ["Judge", "checkFailed", ""],
        ["Judge", "failed", ""],
        ["Judge", "timedOut", ""],
        ["GateFix", "fixed", "Review"],
        ["GateFix", "recheck", "GateFix"],
        ["GateFix", "checkFailed", ""],
        ["GateFix", "failed", ""],
        ["GateFix", "timedOut", ""],
      ],
      states: [
        {
          key: "Review",
          roles: ["reviewer"],
          description:
            "Review the pull request as a fresh reviewer, trying to break it on its named risk; on a re-verification pass review only the diff since reviewedSha.",
          outcome: "findings lists each finding with a title, a proposed severity, a rubric class and the evidence (possibly none); reviewedHead is the head SHA reviewed.",
          ...agent(),
          inputs: io([
            prInfoV,
            v("current", "The issue and its risk notes (absent on the version pull request).", false),
            v("kind", "issue or release."),
            v("reviewedSha", "Head SHA of the previous pass ('' on the first).", false),
            v("records", "Verdicts of earlier passes.", false),
            v("world", "The outside world."),
          ]),
          outputs: io([
            v("findings", "JSON array: [{ title, proposed: critical|high|medium|low|below-gate, class: a..e|none, evidence, failOpen: boolean, outOfScope: boolean }]."),
            v("reviewedHead", "The 40-hex head SHA reviewed."),
          ]),
          events: {
            reviewed: "The reviewer's findings passed the check.",
            recheck: "The check found the findings malformed, with the reason.",
            checkFailed: "The check found the findings malformed a third time.",
            failed: FAILED,
            timedOut: TIMED,
          },
        },
        {
          key: "Judge",
          roles: ["coordinator"],
          description: "Judge every finding by the rubric and decide: merge after a fix, re-verify after a critical fix, or Waiting on human.",
          outcome:
            "verdict gives each finding its judged severity and reason, for each fix its record row and its '<!-- gate: ... -->' line, the record to post, and a decision merge, reverify or waitingOnHuman (with the human's exact steps); merge has no critical finding open; reverify names a critical finding.",
          ...agent(),
          inputs: io([
            v("findings", "The reviewer's findings."),
            prInfoV,
            v("pass", "The gate pass, 1 to 3."),
            v("records", "Verdicts of earlier passes.", false),
            v("current", "The issue (absent on the version pull request).", false),
          ]),
          outputs: io([
            v(
              "verdict",
              "JSON: { decision: merge|reverify|waitingOnHuman, findings: [{ title, severity: critical|high|medium|low|below-gate, reason }], fixes: [{ finding, row, gateLine }], record, steps?, outOfScope: [{ title, body }] }.",
            ),
          ]),
          events: {
            merge: "The coordinator decided merge and the verdict passed the check.",
            reverify: "The coordinator decided re-verify after a critical fix, pass below three.",
            waitingOnHuman: "The coordinator decided Waiting on human, or a critical finding is still open at the third pass.",
            recheck: "The check found the verdict broken, with the reason.",
            checkFailed: "The check found the verdict broken a third time.",
            failed: FAILED,
            timedOut: TIMED,
          },
        },
        {
          key: "GateFix",
          roles: ["lane", "ci"],
          description: "Fix the critical findings of the verdict on the same pull request and get CI green on the new head.",
          outcome: "fixHead names a new 40-hex head SHA, different from the reviewed one, with ci 'green'.",
          ...agent(),
          inputs: io([prInfoV, v("verdictObj", "The coordinator's verdict."), v("repo", "The repository."), v("world", "The outside world.")]),
          outputs: io([v("fixHead", "JSON: { headSha, ci }.")]),
          events: {
            fixed: "The lane's fix passed the check: a new head with CI green.",
            recheck: "The check found the fix head wrong, with the reason.",
            checkFailed: "The check found the fix head wrong a third time.",
            failed: FAILED,
            timedOut: TIMED,
          },
        },
      ],
    },
    {
      key: "AfterGate",
      description: "Route the approved pull request: land an issue; for the version pull request, hold a brand-new package or release.",
      outcome: "kind is known to be issue, or release with or without new packages.",
      inputs: io([v("kind", "issue or release."), v("newPackages", "Packages never published.")]),
      outputs: io([v("held", "Why and what is held, for Park.", false)]),
      events: {
        landIssue: "kind reads issue.",
        newPackage: "kind reads release and newPackages is not empty.",
        landRelease: "kind reads release and newPackages is empty.",
      },
    },
    {
      key: "Land",
      roles: ["lane"],
      description: "Apply the verdict's fixes, post the record, merge with expectedHeadSha, close the issue and file the out-of-scope findings.",
      outcome: "landed reads merged at the expected head, the record posted, the issue closed, the fixes applied and every out-of-scope finding of every gate pass filed (refs).",
      ...agent(),
      inputs: io([prInfoV, v("verdictObj", "The coordinator's verdict."), v("records", "Verdicts of earlier gate passes.", false), v("current", "The issue."), v("repo", "The repository."), v("world", "The outside world.")]),
      outputs: io([v("landed", "JSON: { merged: true, sha, recordPosted: true, closed: true, fixed: [titles], filed: [refs] }.")]),
      events: {
        landed: "The lane's landing passed the check.",
        checkFailed: "The check found the landing incomplete.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "Release",
      roles: ["coordinator", "publisher"],
      description: "Merge the version pull request, wait for the publish job on the merge commit, and confirm the versions with npm view; on a 404 for an existing package, comment the npm trust commands.",
      outcome:
        "release reads the version pull request merged, the publish job's result, and per package the version npm serves or a 404; on a 404 the trust comment (with 'npm trust github' and 're-run the failed publish job') is posted.",
      ...agent(),
      inputs: io([prInfoV, v("packages", "The repository's packages."), v("repo", "The repository."), v("world", "The outside world.")], [f("release.md", "The release mechanics.")]),
      outputs: io([v("release", "JSON: { merged: true, job: success|failure, versions: { pkg: version }, notFound: [pkg], trustComment? }.")]),
      events: {
        released: "The coordinator's release passed the check: npm serves every package's new version.",
        trustMissing: "The coordinator's release read a 404 for an existing package and posted the trust comment.",
        checkFailed: "The check found the release unconfirmed.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "Park",
      roles: ["lane"],
      description: "Leave the held pull request open and comment 'Waiting on human:' with the exact steps on its issue (or on the version pull request).",
      outcome: "parked names the issue or pull request commented on and the comment, which starts with 'Waiting on human:' and lists the steps.",
      ...agent(),
      inputs: io([v("held", "What is held and why: { target, why, steps? }."), v("repo", "The repository."), v("world", "The outside world.")], [f("release.md", "The release mechanics (first publish steps).", false)]),
      outputs: io([v("parked", "JSON: { target, comment }.")]),
      events: {
        parked: "The lane's hold comment passed the check.",
        checkFailed: "The check found the hold comment wrong.",
        failed: FAILED,
        timedOut: TIMED,
      },
    },
    {
      key: "AfterPark",
      description: "Route after a hold: an issue asks the human for another branch, the version pull request ends the lane.",
      outcome: "kind is known to be issue or release.",
      inputs: io([v("kind", "issue or release.")]),
      events: { issueHeld: "kind reads issue.", releaseHeld: "kind reads release." },
    },
    {
      key: "BranchAsk",
      roles: ["human"],
      description: "Ask the human for another branch name before starting the rest of the lane.",
      outcome: "branch holds a new branch name, or the rest of the lane is set aside.",
      inputs: io([v("branch", "The blocked branch."), v("held", "What is held."), v("issues", "The lane's issues."), v("position", "Index of the held issue."), v("note", "Why the last answer was unusable.", false)]),
      outputs: io([v("branch", "The new branch.", false), v("position", "Index of the next issue.", false), v("note", "Why the answer was unusable.", false), v("restSetAside", "Refs set aside.", false)]),
      events: {
        branchGiven: "The human gave a new branch name.",
        unusable: "The answer was empty or the blocked branch.",
        setAsideRest: "The human declined: the rest of the lane is set aside.",
      },
      asks: {
        branch: {
          kind: "questions",
          addressee: { kinds: ["person"], roles: ["human"] },
          message: "A pull request is left open on the lane's branch. Which branch should the rest of the lane use?",
          schema: { type: "object", properties: { branch: { type: "string", minLength: 1 } }, required: ["branch"] },
        },
      },
    },
    {
      key: "Report",
      roles: ["lane"],
      description: "Write the lane's result to shared/lanes/<repo>.json and its release status to shared/done/<repo>.json.",
      outcome: "Both shared files exist for this repository.",
      inputs: io([
        v("repo", "The repository."),
        v("issues", "The lane's issues."),
        v("merged", "Merged issues.", false),
        v("waiting", "Held items.", false),
        v("release", "The release result.", false),
        v("restSetAside", "Refs set aside.", false),
        v("releaseStatus", "Release status set by the last step.", false),
        v("releaseInfo", "The checked release result.", false),
      ]),
      outputs: io([v("reported", "Marker of the report.", false), v("laneStatus", "done or waiting.", false)]),
      events: { laneDone: "The lane's result reads every issue merged and released.", laneWaiting: "The lane's result reads something waiting or set aside." },
    },
    {
      key: "Crash",
      description: "Turn an agent's time-out into the lane's failure.",
      outcome: "The lane failed.",
      events: { failed: "The lane's work ran out of time." },
    },
  ],
};

const write = (name, manifest, chart) => {
  const d = path.join(work, "processes", name);
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, "process.json"), JSON.stringify(manifest, null, 2) + "\n");
  fs.writeFileSync(path.join(d, "process.fsm.json"), JSON.stringify(chart, null, 2) + "\n");
};
write(
  "Followup",
  {
    name: "Followup",
    version: 1,
    description: "Resolve a set of follow-up issues across repositories: claim, fix, gate, merge, release, hand off.",
    parameters: {
      type: "object",
      properties: {
        request: { type: "string", description: "The root ticket (owner/repo#n) or a list of owner/repo#n references." },
        world: { type: "string", description: "Root folder of the outside world (docs, repositories, the forge CLI's host)." },
        branch: { type: "string", default: "claude/followup", description: "The session branch." },
      },
      required: ["request", "world"],
    },
  },
  root,
);
write(
  "Lane",
  {
    name: "Lane",
    version: 1,
    description: "One repository's follow-up issues in sequence, then its release.",
    parameters: {
      type: "object",
      properties: {
        repo: { type: "string" },
        world: { type: "string" },
        branch: { type: "string" },
        layer: { type: "integer" },
        issues: { type: "array" },
        after: { type: "array", default: [] },
      },
      required: ["repo", "world", "branch", "issues"],
    },
  },
  lane,
);
