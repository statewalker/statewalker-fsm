# RESULT — s5 report generation

Library: `processes/ReportGeneration` (root) and `processes/Section` (child, one per outline section).
`validate`: `valid: ReportGeneration, Section` (logs/20-validate.txt).

CLI: `FSM="node packages/fsm-process.core/scripts/cli.mjs"`, work = this folder, stand-in agents (`--agent scripted`, the default).

## Paths (final runs on the final library)

| Path (MAPPING end / loop) | Command | Expected | Actual | Evidence |
|---|---|---|---|---|
| approved; sections in parallel: one accepted at once, one after one fix round, one accepted as is after two fix rounds (notes kept) | `$FSM run ReportGeneration --library work/processes --answers work/paths/approved.json --home work/.home/approved` | `ended (approved)` | `ended (approved)` | logs/22, 23: root.1–3 completed; root.3 `roundsExhausted`, its notes in the report's appendix |
| outline sent back, then approved | `… --answers work/paths/outline-returned-then-approved.json --home work/.home/outline-returned-then-approved` | `ended (approved)` | `ended (approved)` | logs/24, 25: outlineProposed → outlineReturned → outlineProposed → outlineApproved |
| abandoned at the outline | `… --answers work/paths/abandoned-at-outline.json --home work/.home/abandoned-at-outline` | `ended (abandoned)` | `ended (abandoned)` | logs/26, 27: no child spawned |
| changes to named sections (section 2), then approved | `… --answers work/paths/changes-then-approved.json --home work/.home/changes-then-approved` | `ended (approved)` | `ended (approved)` | logs/28, 29: only root.4 (section 2) re-spawned; report reassembled with the requester's comment |
| abandoned at final approval | `… --answers work/paths/abandoned-at-final.json --home work/.home/abandoned-at-final` | `ended (abandoned)` | `ended (abandoned)` | logs/30, 31: root.1–3 completed, then declined |

All runs piped `(sleep 12; echo quit) |` to keep stdin open (testing.md).

## Attempts

- validate: **6** (01 chart only — 13 P1 as expected; 02 valid; 05, 08, 11, 20 valid after fixes).
- run: **14** (approved ×4 before it ended right: `failed` handler path, `failed` unchanged outputs, waiting on child keys, then `approved`; 4 other paths first time; changes path once more after a stand-in fix; 5 final runs on the final library).

Failures and their fixes (earliest wrong artefact):
1. Code: `ctx.files.read/write` reject a leading `/` → relative paths in handlers.
2. Chart: the engine fails a visit whose required outputs did not change → 12 outputs marked `"required": false`; the declines assign `outlineReview` / `finalReview`.
3. Code: `child:` entries are instance ids (`root.N`), not spawn keys → the Sections trigger takes the last `pending.length` children (spawn order). Shared writes over an existing file now pass its `version`.
4. Stand-in: the scripted reviewer/reviser dropped the requester's comment on reworked sections → fixed; `feedback` added as an input of ReviewSection.

## Ambiguities in the source and what I decided

1. "two rounds of fixes": two revisions, each re-reviewed; a third "fix" verdict accepts the section as it is and keeps that review's notes.
2. "cancels": declining the open form (outline review, final approval) → `abandoned`.
3. "up to eight questions": forms take flat fields only → `question1` (required) … `question8`.
4. "changes to named sections": the requester names section numbers (comma separated) and one comment, given to every reworked section; no valid number → every section is reworked.
5. A reworked section restarts from a fresh draft with the comment and gets two new fix rounds; its notes replace the earlier ones.
6. Agent or child failure: the source says nothing → `failed` / `childFailed` not routed (the run ends `failed`).
7. Declining the brief form: the source names no outcome → left open.
8. Who writes the outline/introduction/conclusion ("the assistant"): modelled as agent states, like the writers and reviewers.
