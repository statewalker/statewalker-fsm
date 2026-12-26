# RESULT: writing a technical report

Two processes, tables only: `Report` (root) and `Section` (one child per section, all at once). MAPPING.md gives the source sentence behind each state.

## Checks

The last full check (`logs/11-check-full.txt`, also `logs/check/summary.txt`), with nothing changed in `processes/` since the real run:

```text
validate: ok; build: ok
routes: ok (Report 24 pairs, 11 covering routes; Section 11 pairs, 6 covering routes)
cases: 2 finding(s)            (both contested below)
dataflow: ok
proof: Report 6/6 ends; Section 3/3 ends
PASS gen-abandoned-1, gen-abandoned-2, gen-abandoned-3 (abandoned)
PASS gen-approved-1, gen-approved-2, gen-approved-3 (approved)
PASS own-appendix (abandoned)
PASS own-changes (approved)
PASS own-incomplete (incomplete)
PASS smoke (approved)
```

Validate runs: 3 (plus the one inside each check). Check runs: 8 (1 `--mapping`, 2 `--static`, 2 full, 2 of named paths, 1 with the real agent). The outputs are in `logs/`; the Mermaid diagram is `logs/check/sequence.md`.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `approved` | `smoke`, `gen-approved-*`, `own-changes`, the real run |
| `abandoned`, cancelled at the outline | `gen-abandoned-3` |
| `abandoned`, cancelled at the final approval | `gen-abandoned-1`, `own-appendix` |
| `abandoned`, cancelled at the brief (assumed) | `gen-abandoned-2` |
| `incomplete` | `own-incomplete`: a writer's check gives up, `missing` names the section |
| `failed`, `checkFailed`, `childFailed` of `Report` | `proof.md` only: the engine sends them, and routing them out is all the chart does |
| the outline sent back until approved | `own-changes`, `gen-abandoned-3`, the real run |
| a section fixed, then accepted | `smoke`, `own-changes`, the real run |
| two rounds of fixes, then accepted as it is, its notes in the appendix | `own-appendix`; the bound is also two rule cases in `processes/cases.json` |
| changes to a named section, only that one written again | `own-changes` (3 children in all, 1 on the second pass), `gen-approved-2`, the real run |
| an unusable answer asked again (nine questions, a rejection without a comment, an unknown section) | `own-appendix` |

The `own-*` paths are hand-written: when they were made, the generator had built none through `changesAsked`, `acceptedAsIs` or `incomplete`. With the rule cases in place it now builds one through `changesAsked` (`gen-approved-2`), but still none through the other two.

## The real agent

Path `real-changes`. It passed its scripted dry run, then ended `approved` with the real agent, as expected, on the first try (`logs/check/summary-claude-real-changes.txt`). All four agent states ran.

- The outline was sent back with "Keep every section under 150 words, and say in the first section how to measure whether a cache helps." The revision added the measuring point to section 1. Both sections came out under 150 words, counted by hand from the form.
- Both first drafts were accepted at once, where the stand-ins need one or more rounds.
- On the second pass only section 2 was written again. Its reviewer asked for one fix: remove the aside "we assume for a typical web application" from the first sentence. The next draft was accepted.
- The final report opens section 2 with its main expense, as the requester asked, and the conclusion was rewritten to agree. Section 1 reads the same as before.
- Not exercised with the real agent: `acceptedAsIs` and the appendix, which only scripted paths show.

## Assumptions

| source | chosen | why |
| --- | --- | --- |
| "After two rounds of fixes the section is accepted as it is" | a round is one list of fixes plus the revision: up to three drafts and three reviews, and the third review's notes are the ones kept | remaining notes must describe the final text |
| cancelling is named at the outline and the final approval only | declining the brief ends `abandoned` too; `status` says where | every form can be declined, and it is the source's non-success end |
| "sends it back with comments" | a rejection without a comment is asked again | the assistant would have nothing to revise from |
| "asks for changes to named sections" | sections are named by id; one text of changes goes to every section named | the source gives no form for it; the writer is told to make the changes that concern its section |
| "only those sections go through step 3 again" | the writer starts from the finished section; the fix rounds start again at zero; the reviewer also checks the requested changes | step 3 again means its own rounds; an unchecked change could be missed |
| comments on the outline | they also reach the section writers and the introduction and conclusion, but not the reviewer's criteria | a comment may bind the writing; the source limits the review to bullet points and audience |
| "one section per question" | exactly one, in the order the assistant finds best | the source sets no order |
| the introduction and conclusion | rewritten at each assembly | they must fit the changed sections |
| no end for an agent that cannot do its work | `incomplete` when a section's check gives up; else the engine's `failed`, `childFailed`, `checkFailed` | `abandoned` means the requester cancelled |
| `Outline`, `Frame`, `Draft`, `Review` checks | sent back at most twice for malformed output | a later step or a person reads each output |

Roles are the source's own: requester, assistant, writer, reviewer. No question went to the owner: no open point changes a route without a hint in the source.

## Contested findings

- `GAP` and `SET FAILS` on `Report/Sections`: the generated cases hold `sections = ["x"]`, a text where the outline's schema demands objects with an `id`. `Outline`'s rule lets no such list through. The hand cases in `cases.json` and `own-incomplete` show the rule on real items.
- `UNCHANGED OUTPUT` on `Section/Review` (`verdict`, `notes`): `Draft` sets both to null before every review, as agents.md asks, so a verdict always changes them. Every run confirms it.
- `AMBIGUOUS` (the smoke path's checks also hold on similar generated paths) and `unproved` (event pairs no run takes): advice about the generated paths. The pairs left are engine failures and re-asks of malformed agent output, each on a covering route.

## Departures, outside resources

None of either. One stand-in row of `Outline` (the brief whose only question is `x`) exists only so that the prover can walk the routes past the outline.
