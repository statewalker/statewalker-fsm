# LOG: F2i2, s6-to-tickets-skill

`$K` is `node <f2>/scripts/contract.mjs`, `static` is `<base>/scripts/check.sh --static <work>`. Times between two `date` calls are the later call's.

- 19:14:29 start. Read SKILL.md, reference/stub.md, contracts.md, the base skill's chart, tables, testing, people, agents, outside, children, shapes, its example, the engine examples Proposal and Newsletter, data-scopes.md, part of authoring.md.
- 19:17:15 **rough**: MAPPING.md, root `ToTickets` (10 stubs, one spawn), child `TicketFile` (1 stub). `static` → 2 errors (D2 codebase.md, X1). logs/01-static-rough.txt
  - FRICTION: the skill's optional input file (`"required": false`) is not a read for the scope analysis, so a cell only an optional input reads looks unused (D2, no flow edge). Instead: `ToExplore` writes codebase.md on the skipped route, so the read is required.
  - FRICTION: a child's `exports` pattern must be the engine's own (`*-*.md`), else X1 says the children overwrite each other. The message does not say the export is misdeclared; found with `scopes`.
- 19:17:34 **rough**: export and codebase.md fixed. `static` → ok, 10 DECLINE (stubs), 1 READ BEFORE WRITE. logs/02-static-rough.txt. `$K show`, `sequence` read against the source.
- 19:18 **contracts**: `ask-owner.sh questions-1.md` → 5 answers. Two change the rough chart before any freeze: an unreadable reference goes back to the user (`AskReference`), a ticket refused midway stops with a message (`PublishIssues` outcome `stopped`).
- 19:18:46 **contracts**: chart changed. `static` → ok, 12 warnings. logs/03-static-rough.txt. `$K show` and `scopes --flows` agree with the rows. `$K freeze` → 14 parts. CONTRACTS.md written.
  - FRICTION: `$K show` does not list the parameters a stub reads through `params.*` in form texts, spawns and rules, though stub.md says it lists them as `param:x`. So the frozen contract lacks them.
- 19:20:28 **refine level 1**: real leaves written in parts/ (not yet spliced); then the prompts and stand-ins of all the agent states at once.
  - FRICTION: `$K splice … <file>` reads the file from the current directory, not from `<work>` (the first splice failed, ENOENT). Used absolute paths.
- **refine level 1** `Configured` spliced. `$K diff` → unchanged. `static` → 11 errors. logs/04-static-Configured.txt
  - FRICTION: a prompt or stand-in written before its state is refined turns the stub into an agent state (A1, A2, A4, E1). The skill does not say when to write them. The errors go when the agent parts are in.
- **refine level 1** `Gather` spliced. `$K diff` → CHANGED: + `param:reference`, `param:request`, `param:tracker`. `static` → 9 errors (the same cause, and the missing `revise` route). logs/05-static-Gather.txt
- **restart 1**, at the root: an agent sees a start parameter only as a declared input. Contracts of `Gather`, `Explore`, `PublishIssues` revised together (change log, round 1).
- **refine level 1** `AskReference`, `ToExplore`, `Explore`, `Draft` spliced, with the three `revise` routes. `$K diff` → the three planned changes and no other. `static` → ok, 9 warnings. logs/06-static-to-Draft.txt. The three parts frozen again.
  - Departure: these four were spliced together with one diff and one static after them, not one per part, since no intermediate state could be ok before all agent parts were in.
- **refine level 1** `Quiz` spliced. `$K diff` → unchanged. `static` → ok, 8 warnings. logs/07-static-Quiz.txt
- **refine level 1** `ByTracker` spliced. diff unchanged, static ok, 7 warnings. logs/08-static-ByTracker.txt
- **refine level 1** `WriteFiles` (its real parameters) spliced. diff unchanged, static ok. logs/09-static-WriteFiles.txt
- 19:22:46 **refine level 1** `PublishIssues` → a composite of four stubs (`NextTicket`, `ComposeIssue`, `PublishTicket`, `StopReport`). diff: contract unchanged, 4 NEW. static ok, 11 warnings. logs/10-static-PublishIssues-rough.txt. `$K show`, then `$K freeze` of the four.
- **refine level 1** `Report`, `TicketFile/WriteTicket` spliced together. diff unchanged, static ok, GAP and SET FAILS on `Report`. logs/11-static-Report-WriteTicket.txt
- **refine level 2** the four parts of `PublishIssues` spliced, with the prompt of `PublishTicket`. diff → `STUBS none`, unchanged.
- 19:23:49 `revise` route of `PublishTicket` added. static ok, 15 warnings (GAP, SET FAILS, NO CASE). logs/12-static-PublishIssues-leaves.txt
  - Departure: the four were spliced together, one static after them.
  - FRICTION: `static` prints GAP and SET FAILS as warnings, but `check.sh <work>` stops on them (LAYERS FAILED). They come from invented values (`tickets=["x"]`) for a variable whose items have a schema on the producer's output. Instead: messages are composed in an entry `write` (not evaluated by the cases) and `set` from the file; a guard on `NextTicket`; hand cases in processes/cases.json.
- `NextTicket`, `StopReport`, `Report` revised that way. diff unchanged, static ok, 5 warnings. logs/13-static-converged.txt
- 19:25:17 **converge** `static --paths` → 1 path generated, 0 pass, 24 not generated. logs/14-static-paths.txt
  - FRICTION: the path generator changes one start parameter at a time, so a decision needing three given parameters is never passed. It also leaves a required parameter without default out of the path it writes, and the engine then refuses the start ("parameters.request is required"). A run refused at the start is reported as "no end within 30s".
- First try: the three tracker parameters made required. static ok. logs/15-static-params.txt. Dropped for the reason above, before any `--paths` run.
- **restart 2**, at level 0: one optional object parameter `setup` (shapes.md says so; not read closely enough at the rough step). `Configured`, `Gather`, `ByTracker`, `PublishTicket` spliced again. diff → 4 planned changes. static → 1 error (NO CASE `ByTracker:local`). logs/16-static-setup.txt
  - FRICTION: the cases and the generator never vary a field inside an object parameter, so one of `setup.kind`'s two values is unreachable for them. A hand case in cases.json for the rule, hand paths for the branch.
- 19:27:02 the four contracts frozen again. `static --paths` → ok, 2 generated, 2 PASS. logs/17-static-paths.txt
- 14 paths written by hand (13 scripted, `real-tracker`), with the fake tracker and repository in fixtures/.
- 19:28:53 `check.sh <work>` → 14 of 15 PASS, `context-bound` FAIL (expected checkFailed, got failed). logs/18-check-all.txt
- MAPPING.md rewritten with Goals. `check.sh --mapping` → ok. logs/19-mapping.txt
- A call of check.sh with `CHECK_LIMIT=30` in front was refused by the session's permissions; run without it.
- Dry run of `real-tracker` → LAYERS FAILED (NO CASE `Quiz:approved`). logs/20-check-dry-run.txt
  - FRICTION: the cases drawn depend on the last run's traces, so a rule proved in one run is NO CASE in the next with no change to it. Two hand cases for `Quiz`.
- Dry run again → `real-tracker` FAIL only on what the real agent writes (as wanted), `context-bound` FAIL. logs/21-check-dry-run.txt
  - FRICTION: agents.md asks to try the fake's commands by hand; the permissions of this session allow only check.sh, contract.mjs and the CLI. Not done, noted in RESULT.md.
- 19:29:54 `check.sh <work> claude real-tracker` started in the background.
- `inspect --history` of `context-bound`: `checkFailed` was turned into `failed`, since it left the root without its required output `message`.
  - FRICTION: a required output of the root is checked on every end, the engine's `checkFailed` included; `static` does not see it (its data flow reports nothing there). Neither skill says it. `message` made `"required": false` at the root.
- diff unchanged. `static --paths` → ok, 5 generated, 5 PASS, 12 not generated. logs/23-static-paths.txt
- 19:32:22 the real run had ended meanwhile: PASS (`published`). logs/22-check-claude-real-tracker.txt. Its tracker's log and issues read against the outcomes.
- The declines written as `status == "declined"` (SKILL step 5; they had `in ["declined", "expired"]`), path `labels-missing` added.
- 19:33:06 `static --paths` → ok, 4 warnings, 7 generated, 7 PASS, 9 not generated. logs/24-static-paths.txt
  - FRICTION: which paths are generated depends on the hand paths present (their parameters are taken as samples): the end `unconfigured` was generated before them and not after.
- 19:33:49 `check.sh <work>` → 21 of 21 PASS, 5 AMBIGUOUS (all `gen-*`). logs/25-check-all.txt. `--mapping` ok (logs/26-mapping.txt). `$K diff` → STUBS none, unchanged.
- 19:34:34 CONTRACTS.md and RESULT.md finished.

## Totals

- validate attempts: 24, none run alone (19 inside `check.sh --static`, 5 inside `check.sh`)
- check.sh attempts: 26 (19 `--static`, 4 of them with errors: 01, 04, 05, 16; 5 runs of paths; 2 `--mapping`)
- contract diffs: 13 (3 with changes, all planned in a restart)
- restarts: 2 (level 1, level 0)
- sub-agents: 0 (no part had four acts to hand out except `PublishIssues`, refined here; the skill asks for a sub-agent at four: a departure); 1 call of the owner
- wall time: 19:14:29 to 19:34:34, about 20 minutes
