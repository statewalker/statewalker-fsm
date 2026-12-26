# RESULT: to-tickets → `ToTickets`

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS cancelled (cancelled)          PASS local-explore (published)
PASS draft-bound (checkFailed)      PASS local-revise (published)
PASS github-native (published)      PASS missing-reference (failed)
PASS github-partial (checkFailed)   PASS unconfigured (unconfigured)
PASS github-text (published)        PASS unsupported (unsupported)
PASS wide-refactor (published)
```

`logs/check/summary-claude-real-github.txt`: `PASS real-github (published)`, all four agent states (`Gather`, `Explore`, `Draft`, `PublishIssues`) run by `claude`; none missed.

Counts: `validate` 3 runs by hand (`logs/01`, `03`, `04`; each `check.sh` run validates again), `check.sh` 2 full scripted runs (`logs/05`, `logs/09`), 1 scripted dry run of the real path (`logs/06`), 2 real-agent runs (`logs/07`, `logs/08`), 1 `check.sh --mapping` (`logs/02`).

## The real agent (step 5b)

Path `real-github` (issue #12 on `acme/shop`, native links): ended `published` on the expected route, with no loop taken (no check sent anything back; the agent's first context, exploration, draft and record all passed). Its files:
- `context.md`: `## Request`, `## Reference` (#12's body), `## Comments` (both comments).
- `exploration.md`: the glossary (with terms the code adds: `totalCents`, invoice), both ADRs, and a prefactoring tied to dev-li's comment ("add no read to the orders repository") and ADR 0002.
- `tickets` (run 2): a prefactor "Introduce the order history read model", then three slices; #16 (status filter) blocked by #14 and #15. Run 1 drew five tickets, two prefactors first.
- On the fake: 4 issues `#13`–`#16`, each with `ready-for-agent`, each a sub-issue of #12, native `blocked_by` links; nothing closed, edited or commented on #12 (`fixtures/.server/log.jsonl`).
- Differences from the stand-in: the agent made more and longer acceptance criteria, used `read model` as a layer name, and its record's `parent` was the number `12` rather than the string (the trigger normalises it). Run 1 failed only on my path's `vars` check of that value; I dropped the check (agents.md: no `vars` of the stand-in's values) and reran.
- Not run by a real agent: the `text` edges mode (`acme/legacy`), the refused title (`acme/strict`), the local publisher (code, no agent), and the `draft-bound` loop (a rule no honest input breaks: the stand-in keeps giving a one-layer slice).

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| the codebase (`repo`) | `fixtures/repos/shop`, a plain git repository built by `fixtures/setup.sh` from `processes/ToTickets/scripted/world.json` (`CONTEXT.md`, two ADRs, orders/billing/api/ui code, a spec) |
| a spec reference | `fixtures/repos/shop/docs/specs/order-history.md` |
| GitHub issues (`tracker: github`, `trackerRepo`) | `fixtures/bin/gh` → `fixtures/.server/gh.mjs`: issue view/list/create/edit/close/comment, label list, `gh api` for issues, sub-issues, `dependencies/blocked_by`; refuses an issue command with no `-R`; state and `log.jsonl` under `.server/`. Repos: `acme/shop` (native links, issue #12), `acme/legacy` (no native links: 404), `acme/strict` (refuses titles containing "Contract": the switch, listed only in `world.json`) |
| local-files tracker | the run's own folder (`.scratch/<feature>/issues/`) |

## Narrowings and assumptions

- **Trackers**: "A real issue tracker (GitHub, Linear, …)" narrowed to GitHub; any other `tracker` ends on `unsupported` (assumed end).
- **Setup missing**: no `tracker` (or GitHub with no `trackerRepo`) ends on `unconfigured`, `todo` telling the caller to run `/setup-matt-pocock-skills`. The label vocabulary is one parameter `readyLabel` (default `ready-for-agent`), not checked for presence: the source gives its default.
- **"If you have not already explored"**: a start parameter `alreadyExplored` (a run remembers nothing).
- **The quiz's decline**: the source names no end for it, so a new `cancelled` end doing nothing outside.
- **"Iterate until the user approves"**: an unbounded loop (a person in it, who may decline); a change asked with no text is re-asked (`unusable`).
- **Cast**: one agent role (`ticket agent`) for every agent step (the skill has one agent); `user` for the quiz; the tracker is an outside service reached through the agent.

## Ambiguities and decisions

- **"Work the frontier … top to bottom"**: read as the publishing order (blockers first, issue numbers rising with ticket numbers, checked by `PublishIssues`' trigger); it might instead describe how the tickets are worked afterwards, which is after the run's end.
- **"Do NOT close or modify any parent issue" vs "make each ticket its sub-issue"**: linking a sub-issue is the source's own act and allowed; closing, editing or commenting on #12 is not (the fake logs each as its own op, the real path's log check refuses them).
- **Native edges vs "Blocked by" text**: the agent tries the native call and falls back to text on a 404; `edges` records which, the `## Blocked by` section is omitted with native edges (the source's issue template says so).
- **Vertical slices**: "through every layer" cannot be judged from text; the agent returns `layers` per ticket and the check asks a slice for at least two layers with `tests` among them (my reading: tests always, at least one more).
- **Soft rules** left in the prompt, unchecked: a slice fits one context window; no file paths or code snippets (except a prototype's, noted).

## Checks that send back, and their paths

| check | loop | path |
| --- | --- | --- |
| `Draft` (edges, order, layers, expand–contract, unchanged after feedback) | `revise`, `checkFailed` on the third | wrong once: `wide-refactor`; bound: `draft-bound` |
| `Gather` (headings, `sourceIssue`) | `revise`, `checkFailed` on the third | shares the bound helper with `Draft` (`draft-bound`); wrong-once untested (no honest input key) |
| `Explore` (three headings) | same | same as `Gather` |
| `PublishIssues` (the record) | `recheck` once, then `checkFailed` with `posted` | `github-partial` (the fake refuses one title: `posted` `#70`–`#72`) |

`failed`: one path (`missing-reference`, `Gather`); the other agent states' `failed` routes lead to the same end and are listed here untested.
