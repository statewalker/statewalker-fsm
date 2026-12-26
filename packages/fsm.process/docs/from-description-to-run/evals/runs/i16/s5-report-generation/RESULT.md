# RESULT: Writing a technical report

Processes: `processes/Report` (root) and `processes/Section` (one child per section, spawned at once).

## Scripted paths (`logs/check/summary.txt`)

```
PASS       abandon-brief (abandoned)
PASS       abandon-final (abandoned)
PASS       abandon-outline (abandoned)
PASS       approved (approved)
PASS       changes-twice (approved)
PASS       draft-bound (childFailed)
PASS       draft-overview (approved)
PASS       frame-bound (checkFailed)
PASS       outline-bound (checkFailed)
PASS       outline-sendback (approved)
PASS       review-bound (childFailed)
```

## Real agent (`logs/check/summary-claude-real-changes.txt`)

```
PASS       real-changes (approved)
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Draft.1.json: claude
  agent    agent.Review.1.json: claude
  agent    agent.Frame.1.json: claude
  agent    agent.Frame.2.json: claude
  agent    agent.Outline.1.json: claude
```

Path `real-changes`: brief with two questions, outline approved, final approval asking for changes to section 1 ("Add a sentence naming restic as the backup tool we will use"), then approved. It ended `approved` as expected. Route: Brief → Outline → OutlineReview → Sections (2 children) → Collect → Frame → Assemble → FinalReview:changes → Sections (1 child, section 1 only) → Collect → Frame → Assemble → FinalReview:approved.

- report.md holds the title, `## Introduction`, both sections under their headings in outline order, `## Conclusion`; no appendix (no notes remained). Section 1 names restic as asked; the reworked introduction mentions it too.
- No agent loop was taken: the outline passed its check at once, each real reviewer returned `verdict: "accept"` on its first look (job files `agent.Review.1.json` of root.1–root.3), and Frame and Draft passed their format checks. The fix rounds, `acceptedAsIs` and every check's bound are shown only by the stand-ins (paths `approved`, `draft-overview`, `draft-bound`, `review-bound`, `outline-bound`, `frame-bound`, `outline-sendback`): untested by the real agent.
- The stand-in's mechanics do not leak into what the requester sees: the outline form shows the rendered outline, the final form shows report.md.

## Counts

- `validate`: 3 runs by hand (01: P1/A3 only, expected; 02: one P11 warning; 03: valid) plus one inside each `check.sh` run.
- `check.sh`: 3 runs (scripted all paths: 11/11 PASS on the first run; scripted dry run of `real-changes`: PASS; claude `real-changes`: PASS).

## Outside resources

None: the source names no outside system, so there are no fixtures.

## Ambiguities and decisions

- **Who sends what (assumed)**: joining the sections (`Sections`, `Collect`, `Assemble`) is given to the assistant; the source says only "the sections are joined".
- **Cancel "at the outline"**: read as the requester declining the outline approval form; no withdraw form while the assistant drafts the outline (the source names the two approvals as the places to cancel).
- **Declining the brief**: the source names no end for it; it goes to the source's non-success end `abandoned` with `status: "withdrawn"` (path `abandon-brief`).
- **All declines** (brief, outline, final) set `status: "withdrawn"` and end on `abandoned`; one path per place (`abandon-brief`, `abandon-outline`, `abandon-final`).
- **"up to eight questions"**: one to eight non-empty lines; zero or more than eight re-asks the form with a note (`unusable`, path `approved` gives nine twice).
- **"After two rounds of fixes the section is accepted as it is"**: the reviewer runs after every fix; a third `fix` verdict (after two fix rounds) is `acceptedAsIs`, its notes kept in `notes/<n>.md` and the appendix. A section accepted after two fixes keeps no notes (path `approved`: root.1 accepted at the third review, root.2 accepted as is).
- **Step 3 vs step 5** (two sentences, one case): "every section … at the same time" vs "only those sections go through step 3 again": the more specific wins; a later round spawns only the named sections, each a new child with two fix rounds of its own, given the requester's comments (`changeRequest`) and its previous text (`previous`). Its notes replace the old ones. Path `changes-twice` (`children: 4`, section 1 untouched).
- **Naming sections** at the final approval: by number or heading, comma separated; a name not in the outline re-asks the form naming it (`unclear`, path `changes-twice`).
- **Appendix**: written only when any reviewer notes remain (`!\n## Appendix` in `outline-sendback`).
- **Re-assembly** after changes runs all of step 4 again (Collect, Frame writes a new introduction and conclusion, Assemble).
- **Format checks added** (not in the source, needed by a later step): section, introduction and conclusion text without heading lines, since `Assemble` puts them under its own headings; the outline's shape (title, one section per question in order, 2–3 bullets) since `Sections` spawns from it.
- **Bounds read**: each automatic check (outline, draft, reviewer verdict, frame) sends back twice and ends on `checkFailed` at the third failure; in a child, `checkFailed` goes to `Failed`, which fails the child, so the root ends on `childFailed`.
- **Timeouts**: no `agent.timeout` or leaf `timeout`: the source sets no time limit.

## Listed untested

- `failed` of `Outline`, `Frame`, `Draft`, `Review`: nothing honest makes the agents fail (no outside resource); routes drawn, no path.
- `Frame` wrong-once (heading once, then fixed): only its bound has a path (`frame-bound`).
- `Draft` unchanged after a fix request: no honest key for a writer ignoring the reviewer.
- `Review` "fix without notes": shares the invalid-verdict loop and bound (`review-bound`), no own path.
- The reviewer loop, `acceptedAsIs` and all check bounds with the real agent (see above).
