# RESULT: to-tickets → `ToTickets`

Library: `processes/ToTickets` (one process, 10 leaves: 4 agent states `Gather`, `Explore`, `Draft`,
`PublishIssues`; 2 forms `AskSetup`, `Quiz`; 3 data decisions `Configured`, `ExploreNeeded`, `Route`;
1 code state `WriteFiles`). Mapping and goals: `MAPPING.md`.

## Scripted paths (`logs/check/summary.txt`)

```
PASS       draft-bound (failed)
PASS       draft-wrong-once (published)
PASS       gather-failed (failed)
PASS       github-issue (published)
PASS       local-explore (published)
PASS       local-spec-skip (published)
PASS       publish-failed (failed)
PASS       quiz-declined (cancelled)
PASS       revise-same-twice (published)
PASS       revise-split (published)
PASS       revise-unclear-twice (published)
PASS       setup-declined (notConfigured)
PASS       setup-local (published)
PASS       setup-unusable-twice (published)
PASS       wide-refactor (published)
```

15/15 PASS, no `AMBIGUOUS`.

| path | what it covers |
| --- | --- |
| local-explore | end `published`, local files; no reference (`referenceKind: none`); codebase explored |
| local-spec-skip | reference = a spec path; `codebaseNotes` given → exploration skipped; a non-default `readyLabel` |
| github-issue | reference = an issue (#7) → tracker publish, sub-issues of #7, block links, label |
| revise-split | loop L1 (user sends the breakdown back: split) |
| revise-same-twice | loop L1 with exactly the same feedback twice (merge) |
| revise-unclear-twice | loop L1b (revise with no feedback is asked again), same answer twice |
| quiz-declined | end `cancelled` (Quiz declined) |
| setup-declined | end `notConfigured` (tracker not provided, setup form declined; the form's message tells the user to run `/setup-matt-pocock-skills`) |
| setup-local | tracker not provided, given in the setup form |
| setup-unusable-twice | loop L3 (github without its folder asked again), same answer twice |
| draft-wrong-once | loop L2: Draft's check fails once (a blocker numbered after the ticket it gates), fixed on retry |
| draft-bound | loop L2 bound: a cyclic breakdown three times → `failed` |
| gather-failed | `failed` from an agent state (a reference that does not exist) |
| publish-failed | `PublishIssues` check (an issue per ticket) fails at once → `failed` (outside effect: no send-back) |
| wide-refactor | expand–migrate–contract breakdown; the contract file is blocked by every migrate batch |

## Real agent (`logs/check/summary-claude.txt`)

Path `paths/real-github-issue.json`: tracker `github` (the fake tracker), reference `#7`, the user
sends the first breakdown back ("Too coarse: make starting the background export job and downloading
the finished CSV separate tickets") and approves the second.

```
PASS       real-github-issue (published)
```

Ran twice (`logs/05-check-real.txt`, then `logs/08-check-real.txt` after a fix to Draft's check;
the first run's log is `logs/check/real-github-issue.prev.txt`). Both PASS.

Route of the final run: `Configured -given-> Gather -gathered-> ExploreNeeded -explore-> Explore
-explored-> Draft -retry-> Draft -drafted-> Quiz -revise-> Draft -drafted-> Quiz -approve-> Route
-github-> PublishIssues -published->`.

Loops the real agent drove:

- **L2 (Draft's check), run 1**: "breakdown.md does not show ticket 1 "Rename the Invoice's customerId
  to accountId"": the agent wrote `` `customerId` `` in backticks in `breakdown.md` and plain in
  `tickets`. My check was too literal (not a rule of the source): fixed to compare titles without
  Markdown marks, curly quotes and spacing, then the scripted paths and the real path were rerun.
- **L2, run 2**: "a prefactor ticket comes after other work: prefactoring is done first": the agent
  first put prefactor tickets after an expand–migrate–contract rename; on the retry it numbered the
  four prefactors 1–4. A genuine use of the source's rule "Any prefactoring should be done first".
- **L1 (Quiz)**: driven by the path's user answer (revise once, then approve).

What the files showed (run 2; run 1 was read the same way and matched):

- `context.md`: `## Request`, `## Reference` with #7's body and `### Comments` with both comments
  (the 5,000+ invoices remark and the PM's monthly email request).
- `exploration.md`: `## Glossary` (Account, Statement, Invoice, Export, with the words to avoid),
  `## ADRs` (0001 background jobs, 0002 integer cents), `## Prefactoring` (format-neutral row builder,
  `customerId` → `accountId`, missing invoice date, a shared statement query).
- `breakdown.md` / `tickets` (12 tickets): 4 prefactors first, then the `customerId` → `accountId`
  rename as expand (5) – migrate billing (6) – migrate statements (7) – contract (8, blocked by 6 and
  7), then four vertical slices (start the export job; poll and download; progress/failure states for
  large statements; scheduled monthly email). The user's split (start job vs download) is there. Uses
  the glossary (Account, Statement, Export) and respects both ADRs.
- Tracker (`fixtures/tracker/log.jsonl`): 12 `create` in number order, each followed by its `block`
  links (to already-created issues), `sub` of #7 and `label ready-for-agent`; besides those only two
  `view`s (#7 when gathering, one created issue to verify). No `close`, `edit` or `comment`: #7 is
  unchanged. Issue bodies (run 1, checked in `.server/issues.json`): `## Parent #7`, `## What to build`,
  `## Acceptance criteria` checkboxes, no `## Blocked by` (native links used), no file paths.
- `published.md`: one line per operation, and "Parent issue #7 was not modified".

Where the real agent went another way than the stand-in: it drafted far more tickets (8 in run 1, 12 in
run 2, against the stand-in's 3–4), treated the `customerId` legacy name as a prefactor (run 1) or as a
wide refactor with expand–contract (run 2), and took loop L2 once in each run. The path's checks do not
depend on the stand-in's wording, so both runs passed.

## Runs it took

- `validate`: 3 runs (`logs/01`, `02`, `06`), plus the one inside every `check.sh`.
- `check.sh`: 5 runs: 2 full scripted (`logs/03`, `07`), 1 negative sanity run of a temporary path (`logs/04`, path deleted after), 2 real-agent runs (`logs/05`, `08`).

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the codebase (glossary, ADRs, specs, code) | `repo` | `fixtures/repo`, written by `fixtures/setup.sh` from `processes/ToTickets/scripted/fake.json` (`repo` key) |
| the issue tracker (issues, native blocking links, sub-issues, labels) | `trackerPath` | `fixtures/tracker/tracker` (a node CLI: `view`, `create`, `label`, `block`, `sub`, `comment`, `edit`, `close`), state in `fixtures/.server/issues.json` (outside the tracker folder), every operation logged in `fixtures/tracker/log.jsonl`; issues from `fake.json` (`issues`) |
| the conversation context | `request` | the path's `request` text |
| `/setup-matt-pocock-skills` | — | not run: only named in the setup form's message |

The stand-ins (`scripted/to-tickets.ts`) import `fake.json`; their judgments (the breakdowns) sit in a
table keyed by the exact `request` text.

## Decisions where the source was ambiguous

- **Tracker not provided** ("should have been provided to you. If not, tell the user to run
  /setup-matt-pocock-skills"): a later step needs it, so it is a parameter `tracker` with a data
  decision (`Configured`) and a form (`AskSetup`) whose message is the notice; decline → new end
  `notConfigured` (patterns.md).
- **Triage label vocabulary**: only the ready label is used by the source, with its own default
  ("`ready-for-agent` unless instructed otherwise"): a parameter `readyLabel` defaulting to it, never
  asked for.
- **"If you have not already explored the codebase"**: a fresh run has explored nothing; the caller can
  pass what it already knows as `codebaseNotes`, which skips `Explore` (`ExploreNeeded`).
- **Reference kinds**: a spec path is read from `repo`; an issue number/URL from the tracker (which then
  needs `trackerPath`). A local-files tracker with an issue reference has no parent section (the local
  template has none).
- **Quiz decline**: the source's only end is a success, so a declined Quiz goes to a new end `cancelled`
  (patterns.md); `quizAnswer: "declined"` tells it apart.
- **Local files**: written by code (`WriteFiles`) from the approved structured `tickets`, at
  `.scratch/<slug>/issues/<NN>-<title-slug>.md`, so the template is filled exactly; the file name's slug
  is the title in kebab-case (the source gives `<slug>` without saying of what).
- **Tracker publish**: one agent state does create + native `block` + `sub` + label in number order;
  the check (every ticket has an issue) fails at once, never sends back (a second publish would
  duplicate issues).
- **Checks the source implies** (engine): numbers 1..N, every blocker numbered lower (no cycle),
  prefactor tickets first, migrate ← expand, contract/integrate ← every migrate, each ticket has a
  title, what it delivers, ≥1 criterion; the breakdown shows every title.
- **`timedOut`** of each agent state is routed to the root end (where `failed` goes): the run then ends
  on `timedOut`. Untested (testing.md: no path needed).

## Untested checks

- `Gather`'s check (`referenceKind` in none/spec/issue, an issue with its number) and `Explore`'s check
  (the three sections): no honest input makes a stand-in break them; they fail at once.
- "Each slice is sized to fit in a single fresh context window", "vertical, not horizontal", and "avoid
  file paths and code snippets": judgments left to the agent's prompt and the user in `Quiz`, no code
  check.
- "Do NOT close or modify any parent issue": checked only on the real path (the tracker log has no
  `close`, `edit`, `comment`); the scripted stand-in cannot reach the tracker.
