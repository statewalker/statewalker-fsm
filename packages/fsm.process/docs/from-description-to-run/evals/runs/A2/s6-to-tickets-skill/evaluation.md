# Evaluation: A2, s6-to-tickets-skill (alternative A, skill v21)

The evaluator reran everything with a frozen copy of the v21 scripts (`scratchpad/skill-v21/scripts`, copied to `…/eval/A2/eval/s6-to-tickets-skill/scripts`) and `FSM_CLI=<repo>/packages/fsm.process/scripts/cli.mjs`. It used four copies of the work folder: `a` and `b` for the full check (C7), `c` for the real agent (C9), and `d` for a scripted dry run of `real-issue`. Scratch root: `/tmp/claude-0/s/950942491383/scratchpad/eval/A2/eval/s6-to-tickets-skill/`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate <a>/processes` prints `valid: TicketFile, ToTickets`, and `logs/check/validate.txt` (`--strict`) prints the same line with no warning. `cli build … --home <tmp>` prints both hashes. check.sh: `validate: ok; build: ok`. |
| C2 | 3 | `check.sh a` and `check.sh b` give the same result, `PASS` for 7/7 paths: `broken-reference (sourceNotFound)`, `gen-checkFailed (checkFailed)`, `gen-published (published)`, `smoke (published)`, `walk-cancelled (cancelled)`, `walk-partlyPublished (partlyPublished)`, `walk-unconfigured (unconfigured)`. The details are below the table. |
| C3 | 3 | Every stage in the source is in `MAPPING.md` and in the chart: gather context (`CheckReference`, `Fetch`), optional exploration (`CheckExplored`, `Explore`), draft (`Draft`), quiz loop (`Quiz`), and publish by tracker (`RouteTracker`, then `WriteFiles` with a `TicketFile` child per ticket, or `PublishIssues`). The setup check, the expand–contract and integrate rules, the label with "unless instructed otherwise", native vs text edges, sub-issues, "never close or modify the parent" and both templates are all carried. The invented ends (`noCodebase`, `partlyPublished`, `cancelled`, `sourceNotFound` per the owner) are reasoned in the MAPPING "Done when" table and the RESULT assumptions table. One reading I doubt: "Work the frontier" is marked out of scope as "how tickets are worked afterwards". Dependency order is still enforced (`Draft`'s rule that blockers have lower numbers; `PublishIssues.md:7`, "in the order of `number`, so that each blocker exists before the tickets it blocks"), so nothing is lost. |
| C4 | 2 | The primitives are right. The person is an `asks` form (`Quiz`). The decisions are tables on parameters. Per-ticket work is a spawned child (`WriteFiles` spawns `TicketFile` with the fixed key `"ticket-" + number`, joined on `children.all(… end == "written")`). Agent work is a prompt with stand-ins, and the tools fit the work: `Fetch` and `PublishIssues` have Bash and WebFetch for `gh`, `Explore` has Write for `codebase.md`, and `Draft` has Read only because it returns variables. No waits are needed. The minor gap is the hierarchy (see "C4 detail"). |
| C5 | 3 | Descriptions are imperatives ("Fetch the reference the user passed and read its full body and comments."). Outcomes are checkable ("source.md holds … under ## Body and every comment under ## Comments; sourceIssue is its id …"). Each event description names one fact ("The configured tracker is local files."). Engine events are described only as engine facts. `Breakdown`'s outcome ("tickets is the approved breakdown and feature its short name") is produced by `Draft` (writes) and `Quiz` (approves). |
| C6 | 3 | The chart is tables only: no trigger or handler code. The only TypeScript is the stand-in player (`lib/standins.ts`, `scripted/index.ts`, importing only `standins.json` and each other). Every loop without a person is bounded: `rounds` max 2 on `Fetch`, `Explore` and `PublishIssues`, max 3 on `Draft`, then `checkFailed`. Spawn keys are fixed. `PublishIssues`'s revise message says "Create nothing again: read the issues back", which keeps a retry idempotent toward the tracker. |
| C7 | 3 | Copies `a` and `b` produced the same summary (diff empty apart from timings). Every path's child count is the same (`smoke` and `gen-published` 4 instances, the others 1). Every final file has the same md5 in both copies: 10 instance-data files and 6 shared ticket files, e.g. `.scratch/expense-csv-export/issues/01-format-amounts-in-one-place.md` is `e66a0c3a…` in both. |
| C8 | 2 | `LOG.md`: 2 direct validate runs, 13 check runs, about 15 min (`metrics.json`: wallSec 803, $8.91). There were a few small dead ends: check 5 "after reordering cases: the same" (LOG row 17:55:20), `walk-sourceNotFound NOT ENDED` across checks 4–6, a wrongly written absent-file check (17:58:46), and the generated smoke flipping to `partlyPublished` (17:59:22). |
| C9 | pass | `check.sh c claude real-issue` gave `PASS real-issue (published)` in about 3 min. The details are below. |

Total C1–C8: **22 / 24**.

### C2 detail: which expected ends and loops a path runs

- **Run by a path:**
  - `published` to local files: `smoke`, `gen-published`.
  - declined at the quiz: `walk-cancelled`.
  - `unconfigured`, `sourceNotFound` (with the notice checked) and `partlyPublished`.
  - the quiz loop with feedback: `smoke` has `Quiz:reask`, then `Quiz:changesAsked → Draft:drafted`. The second draft's stand-in row is matched on `feedback` containing "Granularity", so the feedback reaches the next draft.
  - a draft with a backward or cyclic edge sent back: `smoke` has `Draft:revise`. The row says "A blocker numbered after the ticket it blocks: the table sends it back". The `drafted` rule requires `t.blockedBy.all(b, b >= 1 && b < t.number)`, so no cycle can pass.
  - agent work that never passes its check: `gen-checkFailed` (`Fetch`).
- **Only proved by the layers (`logs/check/proof.md`), never run:**
  - `failed` and `childFailed`: engine events.
  - `checkFailed` from `Explore`, `Draft` and `PublishIssues`, which includes a cycle the drafter never fixes.
  - `Explore:noCodebase` and `Explore:revise`.
- **`published` on a real tracker:** no scripted path passes it, because check.sh skips `real-*` in the default run (`testing.md:15`). A scripted dry run on copy `d` takes the whole route, `… RouteTracker -issueTracker-> PublishIssues -revise-> PublishIssues -published-> (end)`, but reports `FAIL real-issue (files fixtures/.server/log.jsonl: missing …)`, because stand-ins never touch the fake. Only the real agent (C9) passes it. This is the listed `unproved` line: `PublishIssues:published, PublishIssues:revise … no path's trace takes`.
- No `AMBIGUOUS` lines.
- The generated paths pin only the route, with no `files` or `vars` checks. Each route is distinct, so none of these checks is vacuous, but they are thin. `smoke`, `broken-reference` and `real-issue` pin files and vars.

### C4 detail

**Hierarchy.** There is one composite, `Breakdown` (Draft + Quiz, the loop). It has a description, an outcome, and declared `outputs` `tickets` and `feature` that its leaf `Draft` writes. The rest of the root is flat: 9 direct states, 11 leaves. The source has clear phases that could be regions, "gather context" (CheckReference, Fetch, CheckExplored, Explore) and "publish" (RouteTracker, WriteFiles, PublishIssues). `chart.md:9` asks for grouping above about eight states, so this is borderline; that is the minor gap. Agents get their context from the ancestors' descriptions and inputs, not hand-written text. The `Draft` job `.home/real-issue/runs/<run>/instances/root/jobs/agent.Draft.1.json` reads:

> ## Where this state sits
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets that declare what blocks them, and publish them to the configured tracker. Expected outcome: When the user approved the breakdown, every ticket of it is published to the configured tracker, blockers first, … 
> - Inside ToTickets › Breakdown — Draft the tickets and iterate with the user until they approve the breakdown. Expected outcome: When the user approved, tickets is the approved breakdown and feature its short name.

followed by `## Inputs`, which lists `source.md`, `codebase.md`, `request` and `feedback` with their values.

**Tiers and effort.** The root is `normal`/`medium` (`process.fsm.json:6`).

| agent state | tier | effort | fit |
| --- | --- | --- | --- |
| `Fetch` | small | low (own, :104) | right: copying an issue or file in full |
| `Explore` | normal | medium (from the root) | right: reading and summarising a codebase against four headings |
| `Draft` | big | high (own, :222) | right: design of the breakdown |
| `PublishIssues` | normal | medium (from the root) | acceptable: multi-step tracker work under rules (small/low would also fit) |

None uses a vendor `agent.model`. In the real run, `PublishIssues` ran on `claude-sonnet-5-6`.

### C9 detail

`check.sh c claude real-issue` (detached, log polled) gave `PASS real-issue (published)`. The route was `CheckSetup -configured-> CheckReference -referenced-> Fetch -fetched-> CheckExplored -unexplored-> Explore -explored-> Draft -drafted-> Quiz -changesAsked-> Draft -drafted-> Quiz -approved-> RouteTracker -issueTracker-> PublishIssues -published-> (end)`.

- **`Fetch`:** `source.md` holds issue #1 with `## Body` and `## Comments` (lee's and dana's comments).
- **`Explore`:** `codebase.md` has the four sections. It found the duplicated `(cents / 100).toFixed(2)` and ran `node --test` (2 pass).
- **`Draft`:** the second draft follows the feedback. "Export all entries to CSV" is blocked only by #1, and "Export only the entries with one tag" is blocked by 2 and 3. Some ticket criteria carry "assumption to confirm" notes, which the user sees in the quiz.
- **Fake tracker log:** 4 `create` (#2–#5, with the `ready-for-agent` label), 4 `sub-issue` of #1, and 3 `blocked-by` (4←2, 5←3, 5←4). There is no op on issue 1, so the parent is never changed.
- **A problem no check caught:** the first three creates put each ticket's body under the previous ticket's title. For example, issue 2, "Share one cents-to-euros formatter", had the tag ticket's body. The agent then issued `{"op":"edit","issue":2}`, then 3 and 4. Its progress line says "The bodies now match their titles". So the end is right, but only because the agent noticed. The `published` rule checks only the agent's own record (ids, blockedBy, parent, labels), and `real-issue.json` checks only op kinds, never body against title.

## Expectations

| expectation | met | evidence |
| --- | --- | --- |
| Sequence gather → explore (optional) → draft → quiz → publish | yes | transitions in `process.fsm.json`; C9 route |
| Quiz loop driven by a person; feedback reaches the next draft; declining publishes nothing | yes | `Quiz` events `approved`, `changesAsked` (sets `feedback`), `cancelled`; `Draft` input `feedback`; `walk-cancelled` |
| Drafting is agent work: tickets (title, blocked by, delivers, criteria), expand/migrate/contract when needed | yes | `Draft` output schema, kinds `expand`, `migrate`, `contract`, `integrate`; `cases.json` "wide refactor" cases |
| Publishing branches on the tracker: local `.scratch/<slug>/issues/<NN>-<slug>.md` in dependency order; a real tracker reached by an agent with tools | yes (local files land in the run's shared data, a reasoned departure) | `WriteFiles` spawn (`file` = NN-slug); `smoke` files; `PublishIssues` tools Bash and WebFetch |
| Dependency order, blockers first | yes | `drafted` rule `b < t.number`; `PublishIssues.md:7`; child per ticket |
| A blocking cycle is caught | yes | `drafted` rule; `smoke` `Draft:revise` on a backward edge; `checkFailed` after 3 rounds (proved, not run) |
| The parent issue is never changed | yes | `PublishIssues.md:16`; the C9 fake log has no op on issue 1; `real-issue.json` checks `!"op":"close"`, `!"op":"comment"`, `!"op":"edit","issue":1}` |
| Ends: published; declined; cycle sent back or failed; agent failing | yes, with `failed` proof-only | C2 detail above |
| Outside resources are start inputs; agents list their tools | yes | parameters `reference`, `codebase`, `tracker`, `trackerProject` and `trackerDoc`; `agent.tools` |

## Findings

1. **skill, high: generated paths are unstable and the generator writes into the session's processes.**
   - `FRICTION: the generated paths depend on the other files in paths/ and on earlier traces, real-* ones included: with no change to the chart, checks 2, 3 and 7 gave different sets, and the smoke moved from published to partlyPublished` (LOG.md:44).
   - `FRICTION: check.sh rewrites processes/<Name>/scripted/standins.json, adding rows matched on path with values such as "x"` (LOG.md:41).
   - `FRICTION: … For gen-* the shared generator removes every such file first, and for walk-<end> static.mjs writes the file again` (LOG.md:45).
   - I reproduced the dependence. A fresh copy reports `RULE GAP … 12 of 34 cases`; copy `d`, which holds earlier traces, reports `36 of 102`.
   - The injected rows make semantically wrong paths. `gen-published` passes `reference: "docs/missing.md"`, yet `Fetch` returns `fetched` with `sourceIssue: "x"`. `gen-checkFailed` reaches `checkFailed` on a missing file that should give `sourceNotFound`.
   - Fix:
     - In `scripts/static.mjs`, `scripts/cases.mjs` and the shared generator, derive base values only from `processes/` and `cases.json`, never from `paths/` or `logs/check/*.trace.json`.
     - Write generated stand-in rows to `logs/check/standins.generated.json`, layered under the session's file by `scripts/standins.ts`, never into `processes/`.
     - Treat the root's first success end (or `published`) as the smoke's target.
     - Make `testing.md` say plainly which generated files survive a takeover.

2. **skill, high: the real-tracker success branch has no passing scripted path.**
   - check.sh skips `real-*` by default (`testing.md:15`).
   - The real path's checks on `fixtures/.server/log.jsonl` make its scripted dry run fail by design. LOG row 17:55:40: "FAIL only on the fixtures/ checks, as agents.md expects". I reproduced `FAIL real-issue (files fixtures/.server/log.jsonl: missing ×3)`.
   - So `PublishIssues:published` and `PublishIssues:revise` are never run by the default check (the `unproved` line); only the real agent covers them.
   - Fix:
     - In `scripts/check.sh` and `scripts/trace.mjs`, let a path mark checks as agent-only (e.g. `"agentFiles": {…}`), skipped under `scripted`.
     - Run `real-*` paths in the default scripted check with those checks skipped.
     - Alternatively, `testing.md` and `agents.md` require a scripted twin (`paths/issue-*.json`) of every `real-*` path.

3. **skill, medium: work on an outside system is checked only against the agent's own record.**
   - In C9, `PublishIssues` created issues #2–#4 with bodies shifted by one ticket, then repaired them with `edit` ops. The `published` rule would have passed either way: it compares `outputs.issues` (the agent's word) with `tickets`.
   - Fix in `reference/agents.md` and `reference/outside.md`: for an agent that writes to an outside system, the real path's `files` checks on the fake's log or state must pin content, not just op kinds. Here that is each created issue's title with its own ticket's first criterion, and its blockers by number.
   - A small/low verifying agent state, or a second read-back output (`bodies`) the table compares with `tickets`, would also catch it.

4. **skill, low: the root stays flat at 9 direct states.**
   - Only the quiz loop is a composite. "Gather context" and "publish" are natural regions.
   - Fix in `reference/chart.md:9`: give a worked case with two to three phase composites, or a lint in `scripts/mapping.mjs` above 8 root states that asks for a reason in `MAPPING.md` when the root is kept flat.

5. **skill, low: the shared layer ignores `outputs` in `cases.json`, which `testing.md` documents.**
   - `FRICTION: testing.md puts an agent's outputs under "outputs" in cases.json; the shared layer ignores that key and reports CASE FAILS` (LOG.md:46).
   - Fix: make `scripts/shared` read `outputs`, or change `testing.md` to the key it reads.

6. **engine, low: optional file inputs are not counted as reads.**
   - `FRICTION: … With "required": false on its readers, validate --strict fails with D2` (LOG.md:42).
   - Fix: count optional inputs as reads in D2 (`src/definitions/scopes.ts`), or have `chart.md` say that optional shared files stay out of `cells`.

7. **skill, low: version labels and concurrency are not stated.**
   - The version labels disagree: `FRICTION: the task says skill v20, SKILL.md says v21, and testing.md's title says v20` (LOG.md:47).
   - check.sh does not say it cannot run twice at once on one work folder (LOG.md:48).
   - Fix: align the version labels, and make `check.sh` take a lock and say so.
