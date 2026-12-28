## Purpose and ends
- Purpose: a technical report that answers the requester's questions on a subject, for a stated audience.
- **Approved:** the requester has explicitly approved the assembled report. Unresolved faults may remain if the requester approves knowing of them (owner).
- **Abandoned:** the requester has explicitly cancelled, at the outline or at final approval. Nothing else abandons a run (owner).
- Silence is neither approval nor cancellation (owner).

## Roles
- **Requester:** wants their questions answered. Gives the brief; approves, comments or cancels at the outline and at final approval; decides what to do about faults, gaps and contradictions pointed out to them (owner).
- **Assistant:** carries the report from brief to delivery. Outlines, assembles, writes the introduction and conclusion, and handles dropped or moved sections (owner). Never fills gaps in a brief or drops its questions (owner), sends sections back over contradictions or repairs them itself (owner), or assembles with a section missing (owner).
- **Writer (AI agent, one per section):** drafts and revises its section. Uses requester material and public sources; gives a source for every factual claim (owner). Says plainly what could not be established (owner).
- **Reviewer (AI agent):** accepts a section or lists what to fix. Judges by bullet points, audience and sourcing; an unsupported claim is something to fix (owner). On rework, also judges by the requester's comments, which prevail over the old bullets (owner). Accepts an honest statement that sources do not answer the question (owner).

## Entities and their lifecycles
- **Brief:** incomplete → returned to the requester with what is missing or excessive → complete (owner).
- **Outline:** proposed → sent back and revised, any number of times → approved. A new question at final approval reopens it for that addition only (owner).
- **Section:** drafted → under review → in revision → accepted. Accepted either by the reviewer, or as it is after two rounds of fixes, with remaining notes kept.
  - If the reviewer still finds that it fails its question or contains a wrong claim, it is accepted but marked unresolved (owner).
  - Reopened by the requester: existing text is revised, with a fresh two rounds of fixes (owner).
  - Dropped or moved at final approval (owner).
- **Report:** assembled → awaiting approval → approved, or changed, reassembled and awaiting approval again.

## Interactions
- **Requester → assistant:** brief; it may be returned (owner).
- **Assistant → requester:** outline; approval, comments or cancellation follows.
- **Writer ↔ reviewer:** section and fixes, at most two rounds.
- **Assistant → requester:** report, pointing out unresolved sections, unanswered questions and contradictions (owner). Approval, changes or cancellation follows.
- **Requester → assistant, changes at final approval (owner):**
  - Existing section, including a changed purpose: that section is reworked.
  - New question: the addition is approved at the outline, then only the new section is written.
  - Introduction, conclusion, dropped or moved sections: the assistant handles them directly.
  - Comment naming no section: the assistant proposes the affected sections and the change in each; rework starts only once the requester confirms or corrects the list.
  - In every case the whole report is reassembled and returns for approval.

## Stages and their contracts
- **Brief.** Gives a complete brief. Holds when there is a subject, an audience and one to eight clear questions (owner). Way out: outline.
- **Outline.** Needs a complete brief. Gives a title and one section per question, each with a heading and two or three bullets. Holds when the requester has approved it. Ways out: sections, revision, abandoned.
- **Sections.** Needs an approved outline, or confirmed sections to rework. All are written at the same time. Holds when every section is accepted. Way out: assembly.
- **Assembly.** Needs every section accepted. Gives the report; the assistant looks for contradictions while assembling (owner). Holds when sections are in outline order and remaining notes are in the appendix. Way out: final approval.
- **Final approval.** Needs the assembled report. Holds when the requester has explicitly approved. Ways out: approved, changes, abandoned.

## Artefacts
- **Outline:** accepted by the requester.
- **Section:** covers its bullets for the audience, with claims sourced (owner); accepted by the reviewer or by the two-round limit.
- **Report:** title, introduction, sections, conclusion, appendix of remaining notes; accepted by the requester.

## Limits and exceptions
- Outline send-backs and final change requests are unlimited; the two-round limit covers only reviewer fixes within a section (owner).
- Silence: the run waits where it stands, with no deadline and all work kept. A reminder may be sent (owner).
- Failed writer or reviewer: only that step is run again, and this is not a round of fixes. If it keeps failing, the requester is told; finished sections are kept and assembly waits (owner).
- A request to cancel or drop a section during writing is held until final approval; writers are not interrupted. This also applies while a section keeps failing (owner).
