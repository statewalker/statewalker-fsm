## Purpose and ends

- **Purpose:** produce a technical report on a subject, for a stated audience, that answers every question in the brief (up to eight).
- **Start:** a report begins only once its brief is accepted. Before that the requester can withdraw freely, and no abandoned report is recorded (owner).
- **End: approved.** The requester accepts that every question is answered for the audience. Approval does not guarantee factual accuracy, though accuracy is a goal of writing and review (owner). The assembled version approved is final as it stands, even with contradictions the assistant pointed out (owner).
- **End: abandoned.** The requester explicitly cancelled at the outline or at final approval, or when told of a persistent failure (the last is owner). Nothing is issued as final; finished work stays available to the requester, marked unapproved (owner).
- **Both ends are final** (owner). A later correction or restart is a new request, which may use the old work as source material.
- **Silence is never an end** (owner): it is neither approval nor cancellation.

## Roles

**Requester** (one named person)
- Goal: a report that answers their questions for their audience.
- Behaviour: gives the brief, comments on outlines and reports, and may supply material, marking it confidential where needed (owner).
- Decides: outline approval, amendments, final approval, rework, restoring earlier versions, what to do about a persistent failure, and cancellation. The rule is their own satisfaction.
- Never: is replaced by someone else in approving. Other people's opinions reach the process only through the requester (owner).

**Assistant**
- Goal: take the brief to an approved report.
- Behaviour: checks the brief; proposes and revises the outline; writes the introduction and conclusion; assembles and delivers the report; points out contradictions, departures and serious notes; acknowledges and holds messages sent during writing (owner, except outlining, introduction, conclusion and assembly).
- Decides: whether the brief is complete, by the rule under "Brief" (owner). It proposes which sections a whole-report comment affects; the requester confirms (owner).
- Never: merges or drops questions itself, sends accepted sections back on its own initiative before assembly, adds new claims in the introduction or conclusion, treats silence as an answer, or assembles a report with a section missing or unreviewed (owner).

**Writer** (an AI agent, one per section)
- Goal: a section that answers its question, covers its bullet points and suits the audience; on rework, one that also meets the requester's comments (owner).
- Behaviour: drafts, then revises against the reviewer's list. Keeps its section even when a step fails; there is no replacement (owner).
- Decides: what to write by following the evidence. If an approved bullet is wrong or unsupported, it writes what the evidence shows and flags the departure, without stopping to ask; the departure itself leaves heading and question the same (owner).
- Sources: requester material and public sources, with requester material taking priority and conflicts pointed out. Every factual claim is cited, and a gap is stated plainly (owner).
- Never: guesses, states an unsupported claim as fact, or quotes, cites or reveals confidential material in the report or in outside searches (owner).

**Reviewer** (another AI agent)
- Goal: sections that meet their bullets and audience and are soundly sourced.
- Behaviour: accepts the section or lists what to fix.
- Checks: bullet points and audience; also that the question is answered, every factual claim has a source, the source says what is claimed (owner), the length, language and format are respected (owner), and on rework the requester's comments are met, these prevailing over the old bullets where they conflict (owner).
- Decides, by severity (owner): a missed answer, an unsourced or misquoted claim, or a claim believed false is **serious**. Style and wording points are **minor** and alone do not prevent acceptance.
- Never: counts a justified, evidence-based departure from a bullet as a fault (owner), or checks the introduction and conclusion (owner).

## Entities and their lifecycles

**Brief**
- Contents: subject, audience and one to eight questions. Length, language and format are optional (owner).
- *Submitted* → *returned*, when something is missing, unclear or over the limit; the assistant says exactly what to fix and may suggest questions to merge or drop (owner).
- *Submitted* → *accepted*, when complete. Outlining does not start before this (owner).
- Accepted, it remains open to change until the outline is approved, within eight questions; the outline is revised to match (owner).
- Subject and audience are fixed from outline approval; changing either is a new request (owner).
- After outline approval, what the report covers can still change at final approval in two ways (owner): adding, removing or reordering sections is an outline amendment; a comment changing what an existing section should say or answer is rework of that section, with no outline approval.

**Outline**
- *Proposed* → *sent back with comments* → *revised and shown again in full* → *approved*, or the report is cancelled.
- Approved, it is frozen while sections are written (owner).
- *Amendment*, at final approval: only adding, removing or reordering sections, within the eight-question limit. It is *proposed*, then *approved*, *sent back* or *dropped* (owner).

**Section**
- *Drafted* → *under review* → *accepted*, or *to be fixed* → *revised* → *under review* again.
- At most two revisions and three reviews. If the third review is satisfied, there are no notes; otherwise the section is *accepted as it is*, with only the unresolved notes kept (owner).
- *Accepted* → *in rework*, only from final approval, with a fresh allowance of two rounds of fixes (owner).
- *Accepted* → *removed*, only through an approved outline amendment (owner).
- *Being drafted, reviewed or revised* → *dropped*, when its writer or reviewer keeps failing and the requester chooses to drop it. It leaves from that unfinished state, without having been accepted (owner).
- Every version delivered to the requester is kept and can be *restored* (owner).

**Reviewer note**
- Serious or minor. *Open* → *resolved*, or *remaining* when the section is accepted as it is. New review notes on a reworked section replace its old ones; a restored version brings back the notes it had then (owner).

**Report**
- *In outline* → *in writing* → *assembled and delivered* → *approved* or *abandoned*, or back to writing, to an amendment or to reassembly.
- *Waiting on a failure*, when a step keeps failing (owner).
- The existing report stays intact until an amendment is approved (owner).

**Held message**
- Anything the requester sends while sections are being written, including "stop" or a new document. *Held* → at final approval, *confirmed* (takes effect) or *dropped* (owner).

## Interactions

- **Requester → assistant: brief.** Followed by a return with what to fix, or by the outline. The requester may correct it or withdraw (owner).
- **Assistant → requester: outline.** Followed by approval, return with comments, or cancellation. Returns are unlimited and no count triggers anything (owner). Any assumptions on length, language or format are stated with it, and approval accepts them (owner).
- **Assistant → writers: approved outline.** All sections are written at the same time, each by its own writer.
- **Writer → reviewer: section.** Followed by acceptance or a list of fixes, up to two rounds.
- **Requester → assistant, during writing: any message.** The assistant acknowledges it, says it will be dealt with at final approval, and does not pass it to the writers, who are not interrupted (owner).
- **Assistant → requester: assembled report.** With it come contradictions between sections, departures from the outline, prominently shown serious notes, and held messages to confirm or drop (owner). The assistant also explains where evidence kept a comment from being followed, and points out claims omitted because they rest only on confidential material (owner).
- **Requester → assistant: response to the report.** One or more of:
  - approval or cancellation;
  - comments on named sections, which go straight to their writers and reviewers as rework with no outline approval, even if they change what the section should say or answer. They prevail over the old bullets where they conflict (owner);
  - a comment on the whole report: the assistant proposes which sections to change and how, and nothing is rewritten until the requester confirms the list (owner);
  - adding, removing or reordering sections: an amendment, approved first; only new or changed sections are written (owner);
  - changes to the introduction or conclusion, made directly by the assistant (owner);
  - restoring an earlier delivered version of a section, without further writing or review (owner).
- **Assistant → requester: proposed amendment.** Followed by approval, return without limit, dropping it (the report stays as it was and can still be approved), or cancellation (owner).
- **Comments and an amendment in the same reply:** the amendment is settled first, then reworked and new sections are written together and the report is assembled once. If the amendment is dropped, the comments still go ahead (owner).
- **Repetition at final approval:** change requests are unlimited, and no count triggers anything (owner).
- **Assistant → requester: persistent failure.** The requester chooses to try again, drop the section, or cancel there and then (owner).

## Stages and their contracts

**1. Brief**
- Needs: a request. Gives: an accepted brief. Goal: a clear basis for the outline.
- Acceptance: subject and audience are present; there are one to eight questions; nothing is unclear (owner).
- Ways out: accepted; returned for correction; withdrawn, with no report recorded (owner).

**2. Outline**
- Needs: an accepted brief. Gives: an approved outline. Goal: agreement on what each section will say.
- Acceptance: it has a title and one section per question; each section has a heading and two or three bullet points; assumptions on unstated length, language and format are shown (owner); the requester has explicitly approved it.
- Ways out: approved; sent back and revised; cancelled (abandoned).

**3. Sections**
- Needs: an approved outline; on rework, the current section and the requester's comments (owner). Gives: accepted sections with any remaining notes. Goal: every question answered for the audience.
- Acceptance: every section still in the outline is accepted, either by its reviewer or after two rounds of fixes; every one has been reviewed; unresolved notes are kept beside their section.
- A section with serious notes still goes forward after two rounds (owner).
- Ways out: all accepted; or waiting on a persistent failure (try again, drop the unfinished section, cancel) (owner).

**4. Assemble**
- Needs: every section still in the outline accepted. Gives: the assembled report, delivered to the requester. Goal: one complete report ready for a decision.
- Acceptance: sections are in outline order under the title; an introduction and a conclusion are present, match the current sections and add no claim absent from them (owner); all remaining reviewer notes are in the appendix; no section of the current outline is missing.
- Contradictions found are pointed out at delivery and do not hold up assembly (owner).
- Ways out: final approval; or waiting on a persistent failure of the assistant's own step (owner).

**5. Final approval**
- Needs: the assembled report. Gives: a decision. Goal: the requester's explicit verdict.
- Acceptance: the requester has explicitly approved; each held message has been confirmed or dropped (owner).
- Ways out: approved; cancelled (abandoned); commented sections back through stage 3, then reassembled; an amendment, then any new or changed sections written and the report reassembled (owner); introduction or conclusion changed, or a section version restored, then reassembled (owner).

## Artefacts

- **Brief:** subject, audience, one to eight questions, and optionally length, language and format. Accepted by the assistant (owner).
- **Outline:** title, and one section per question with a heading and two or three bullets, plus any assumptions (owner). Accepted by the requester.
- **Section:** answers its question, with cited claims and gaps stated plainly (owner). Accepted by the reviewer, or as it is after two rounds of fixes.
- **Reviewer notes:** what remains to fix, with serious notes marked (owner). Kept beside the section.
- **Introduction and conclusion:** written by the assistant from the finished sections, not reviewed, and updated at every reassembly. A recommendation that follows directly from the sections is allowed (owner). Accepted by the requester as part of the report.
- **Appendix:** only the reviewers' remaining notes, by section, with serious ones marked. It stays in the approved report for all readers and is left out when there are no notes. Contradictions and departures are not listed there (owner).
- **Report:** title, introduction, sections in outline order, conclusion, and the appendix if there are notes. Accepted by the requester.

## Limits and exceptions

- **Questions:** at most eight, including after an amendment (owner for the amendment).
- **Fixes:** two rounds per section, renewed at each rework (renewal is owner).
- **Outline returns and final change requests:** no limit (owner).
- **Requester silence:** the process waits where it stands, with no deadline and all work kept (owner).
- **Cancelling:** takes effect only at the outline or at final approval, with one exception: when the requester has been told of a persistent failure (owner). A "stop" sent during writing is held; if confirmed at final approval, the report ends abandoned (owner).
- **Failed step** (assistant, writer or reviewer): that step alone is run again, without counting as a round of fixes. After three failed attempts in a row the requester is told; other sections carry on to acceptance and finished ones are kept (owner).
- **After that failure notice:** the report waits with no deadline for the requester's choice. Dropping the unfinished section counts as an approved outline amendment, so no further approval is needed (owner).
- **Contradictions between sections:** no extra fixing round before assembly; the requester decides at final approval what to rework, if anything (owner).
- **Requester comment against the evidence:** the evidence prevails. The writer follows the comment as far as the sources allow; the requester may supply a source or have the claim attributed to them as their own view (owner).
- **Unsupported content requested in the introduction or conclusion:** the assistant declines, says what is missing, and proposes a comment on a section or a new section; the requester chooses (owner).
- **Confidential material:** unmarked material may be quoted. Marked material may guide the writing only; a claim resting only on it is left out and pointed out to the requester (owner).
- **Sections not named or confirmed for change:** stay word for word as they were (owner).
