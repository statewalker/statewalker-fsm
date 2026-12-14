# RESULT — Writing a technical report

Library: `processes/Report` (root) and `processes/Section` (one child per section, spawned by `Report/Sections`).

## check.sh (scripted stand-ins)

`scripts/check.sh <work>` → `logs/06-check.txt`:

```
validate: ok; build: ok
PASS       01-approved (approved)
PASS       02-brief-unusable (approved)
PASS       03-brief-declined (abandoned)
PASS       04-outline-sendback (approved)
PASS       05-outline-sendback-same-twice (approved)
PASS       06-outline-cancelled (abandoned)
PASS       07-section-fix-once (approved)
PASS       08-section-limit (approved)
PASS       09-final-changes (approved)
PASS       10-final-changes-same-twice (approved)
PASS       11-final-unusable (approved)
PASS       12-final-cancelled (abandoned)
PASS       13-outline-failed (failed)
PASS       14-section-failed (childFailed)
```

14/14 PASS. It took **2 validate runs** (the first with charts only: P1 only; the second `valid:` with no warnings) and **2 check.sh runs** (the first: 12 PASS, 2 route FAIL on self-loops, see LOG.md FRICTION; fixed in the paths' `route`, not in the library). A third scripted check.sh run after the Draft prompt change (`logs/09-check.txt`, 14/14 PASS) and two real-agent check.sh runs (below): **5 check.sh runs in all**.

Evidence beyond the end event (the route checker cannot see self-loops or child states):
- 02: `unusable`, visits `Brief: 2` (`logs/04-inspect-02.txt`); 11: `unusable`, visits `Final: 2` (`logs/05-inspect-11.txt`).
- 07: section 1 events `drafted fix drafted accept published`; 08: `drafted fix drafted fix drafted limit published`, and report.md's appendix lists the remaining note; 14: section 1 `Draft` failed, section 2 cancelled, root ended `childFailed`.

## Real agent

`check.sh <work>/agent claude` on path `08-section-limit` (a sub work folder `agent/` with `processes` symlinked and that one path; check.sh has no path filter). Real Claude CLI agents play Propose, Draft, Review and Frame.

- **Run 1** (`logs/07-check-claude.txt`, `logs/08-inspect-claude.txt`): NOT ENDED. The outline was proposed and approved; section 2 went through `drafted fix drafted fix drafted accept`; but section 1's writer read "unpublished internal load tests" as data it must not invent, said it "marked the step as failed", and submitted **no outputs**. Because every Draft output is `"required": false` (rule 1, it is in a loop), the engine raised no `failed`: Draft's trigger waited forever. Fixed in `Section/prompts/Draft.md`: unpublished data is a TODO line, never a failure; only data a bullet calls confidential fails; always write `draft.md` otherwise.
- **Run 2** (`logs/10-check-claude.txt`, `logs/11-inspect-claude.txt`): **PASS (approved)**. Root: briefed, proposed, approve, outlined, written, collected, framed, assembled, approved. Section 1 (unpublished load tests): `drafted fix drafted fix drafted limit published` — the real reviewer asked for the missing figures three times, and the section was accepted as it is with five notes, listed in the report's appendix. Section 2: `drafted fix drafted accept published`. report.md: 2,735 words, title, introduction, both sections, conclusion, appendix.

The loop was forced only by real input the real agents read (a question about *unpublished* load tests), not by a test setting.

Known gap: an agent that declines by submitting empty outputs leaves a state with only optional outputs waiting forever. The prompts now say exactly when to fail, but the library has no leaf `timeout` to catch it.

## Outside resources

None. The source names no repository, tracker or delivery channel. The report is the file `report.md` of the root instance (shown to the requester in the `final` form). The agents need nothing outside the run: their inputs are variables and the instance's files.

## Where the source was ambiguous, and what I decided

1. **Cancel at the brief.** The source names cancelling only "at the outline or at the final approval". A brief form can be declined too; I route it to the same `abandoned` end (path 03).
2. **"up to eight questions".** A brief with no question or more than eight is asked again (`Brief → unusable → Brief`, path 02), with the count in the next form's message. Questions are one per line (forms allow no arrays).
3. **Outline loop.** "revises it until it is approved": unbounded (a person drives it). Sending it back with the same comment twice is tested (path 05).
4. **"After two rounds of fixes"**: the reviewer reviews at most three drafts; on the third review that still asks for fixes, the section is accepted as it is (`limit`) and its notes are kept in the shared data (`notes/<slot>.md`) and listed in the report's appendix. A section accepted at any point has no remaining notes.
5. **"asks for changes to named sections"**: sections are named by number or heading (comma-separated) in the final form, with comments. The comments go to each rewritten section's writer together with its previous text. A request naming no section of the outline is asked again (`Final → unusable → Final`, path 11). Each rewritten section goes through the full draft/review cycle again (up to two rounds of fixes).
6. **"the report is assembled again"**: the whole Assemble stage runs again (sections re-joined, introduction and conclusion rewritten by the assistant for the new round), since the introduction names the sections.
7. **Failures** (source silent). If the outline agent or the introduction/conclusion agent fails, the report ends `failed`; if a section's writer or reviewer fails, the child fails and the report ends `childFailed` (the other sections are cancelled). Common sense: a report missing a section cannot be assembled, and nobody in the source decides what to do instead. The prompts say when to fail: a brief referring to a document the agent cannot read (path 13), a bullet needing confidential data (path 14).
8. **"the assistant"** (outline, introduction, conclusion) is an agent state; joining the sections and the appendix is code (deterministic).
