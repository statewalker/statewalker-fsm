# RESULT

`source.md`, the agent skill `to-tickets`, as one table-only process, `ToTickets`: 17 states, five of them agent work (`Fetch`, `Explore`, `Draft`, `ReadTracker`, `CreateIssue`), one form (`Quiz`), no trigger or handler code.

## Ends

| end | when |
| --- | --- |
| `published` | every approved ticket is a local file or an issue; `published` lists number and file or identifier |
| `publishStopped` | the tracker did not answer, refused an issue, or an issue failed its check; `publication.md` says which tickets are there |
| `cancelled` | the user declined the quiz; nothing published |
| `unconfigured` | no tracker or label vocabulary; `notice` says to run `/setup-matt-pocock-skills` |
| `noMaterial` | nothing to break down, or a reference that cannot be read; `notice` says which |
| `checkFailed`, `failed` | an agent's work failed before anything was published |

## Checks

- `check.sh --static`: `static: ok`, 0 warnings; 17 of 17 states reached, 7 ends witnessed. `check.sh --mapping`: `MAPPING.md: ok`. `validate --strict` is clean.
- Trial paths (`.scratch/paths/`), run in a copy with the stand-ins, all PASS: `issues-merged` (an issue reference, one round of changes, native edges, sub-issues), `local-wide-refactor` (a draft sent back once for a missing edge, an empty "revise" asked again, four files), `plain-edges-in-text` (edges in the body, no label, already explored), `tracker-refuses` (stopped after one issue), `no-codebase`.
- Generated paths (`--paths`), run in a copy that also held the trial paths: 8 generated, 8 pass. Six were not generated, because the generator's simulated start parameters do not fit the route; the trial paths take each of them:

  | not generated | taken by |
  | --- | --- |
  | end `published` on a real tracker, `NextIssue:published`, `CreateIssue:created` | `issues-merged`, `plain-edges-in-text` |
  | loop `Quiz:changesRequested` | `issues-merged` |
  | loop `Quiz:reask` | `local-wide-refactor` |
  | `Explore:noCodebase` | `no-codebase` |

- Real agent (step 5b): **not run yet**; the shell runs it after the review. The path is `.scratch/paths/real-gift-card.json`: issue 12 with its comment, a small shop, a request to merge down to two tickets, then approval and publishing on the fake tracker. Its dry run with the stand-ins fails only on the three facts of the fake's log, which a stand-in does not write; those operations were tried by hand on a copy of the fake and are logged as the path expects.
- Validate runs by hand: 4. Check runs: see `LOG.md`.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `tracker`, `trackerProject` | `fixtures/bin/gh`: `acme/shop` (native blocking), `acme/plain` (none), `acme/limited` (refuses after one issue) |
| the tracker doc the setup writes | `trackerDoc` | `fixtures/docs/issue-tracker.md`, `issue-tracker-plain.md`; its content is ours, the source only names it |
| the codebase | `codebase` | `fixtures/repos/shop`, with a glossary and an ADR |
| a spec file | `reference` | `fixtures/docs/export-spec.md` |

Not tried: Linear or any tracker other than GitHub's `gh`; a page fetched by URL.

## Decisions on what the source leaves open

- **Conversation**: a run remembers nothing, so what is "already in context" is the start parameter `conversation`; "already explored" is `alreadyExplored`.
- **Setup missing** ends the run. The source gives the tracker and the label vocabulary together, so either missing counts, for local files too. A real tracker also needs `trackerProject`.
- **A reference that cannot be read** ends the run even when a conversation is given: the user named it as the source.
- **A codebase path with no code** does not stop the run, the step being optional; the quiz tells the user.
- **Declining the quiz** is a new end, `cancelled`.
- **Approving** publishes the list as shown; remarks count only with "revise".
- **Native blocking** is learned by a read-only look before the first write. A ticket with no blockers keeps its "None (can start immediately)" line there, as no edge was set.
- **One issue per visit**: each issue is checked against its request (label, blockers, parent) before the next, which may name it as a blocker. After a failed check the prompt forbids a second issue; no rule can see one.
- **Publishing that stops half way** has its own end and file: the source does not foresee it, and the issues made stay on the tracker.
- **The integrate ticket** is blocked by the batches (source) and by the contract too, since the source calls it "final".
- **Bounds**: an agent's malformed output is sent back twice, then the run ends (`checkFailed`). The source gives no number.
- **"Work the frontier"** is read as the publishing order; doing the tickets follows the end and is out of scope.
- **Roles**: `ticket writer` is assumed, for the skill's one agent.

## Questions

None asked: no open point changed a route that neither the source nor ordinary practice settles.

## Review, round 1

| finding | answer |
| --- | --- |
| `Draft`'s `feature` and `tickets` were required outputs, so a draft without them failed the run instead of being sent back | fixed: both are `"required": false`, the rule's `has()` guards kept, and the send-back message names them. Tried in a copy with a first draft holding neither: `Draft` took `revise`, then the run ended on `published` |
| On a tracker with no sub-issue operation, a truthful `record.parent` was empty and could never pass the check | fixed: `CreateIssue`'s prompt reads the parent from the body's `## Parent` section there, and only there; `blockedBy` is worded the same way |

## Departures and untested rules

- No departure: every rule of the source with a route is in a table.
- Rules in `Draft`'s prompt that no expression can judge: that a slice is really end to end, demoable and fits one context window, that a blocker genuinely gates, glossary words, ADRs, no file paths or snippets. The user judges them in the quiz.
- `layers` is the agent's own word for what a slice crosses.
- `record` is what the agent reads back from the tracker; the rules compare it with the request but cannot see the tracker. The trial path reads the fake's log, also for "Do NOT close or modify any parent issue".
- A tracker with no sub-issue operation is in no fake: `CreateIssue`'s wording for it is untested.
- `failed` routes and the three-call bounds are proved by the routes layer, and no path runs them.
- `.scratch/*/issues/*.md` is `"required": false`: its path is computed, and the static check cannot match a computed write to the pattern.

## Sequence

```mermaid
%% ToTickets
sequenceDiagram
  participant ToTickets as ToTickets
  participant ToTickets_agent as ToTickets agent
  actor role_user as user
  ToTickets->>ToTickets_agent: Fetch (reference.md, codebase, reference, tracker, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: reference.md, Fetch_rounds, notice, parentIssue, sourceIssue
  ToTickets->>ToTickets_agent: Explore (codebase.md, codebase, conversation)
  ToTickets_agent-->>ToTickets: codebase.md, Explore_rounds
  Note over ToTickets: Breakdown
  ToTickets->>ToTickets_agent: Draft (breakdown, conversation, feedback)
  ToTickets_agent-->>ToTickets: Draft_rounds, breakdown, feature, featureSlug, tickets
  ToTickets->>role_user: Quiz: asks quiz
  role_user-->>ToTickets: answers quiz
  Note over ToTickets: again: Quiz —changesRequested→ Draft
  Note over ToTickets: PublishIssues
  ToTickets->>ToTickets_agent: ReadTracker (tracker, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: ReadTracker_rounds, nativeBlocking
  ToTickets->>ToTickets_agent: CreateIssue (issue.md, issueRequest, nativeBlocking, parentIssue, position, published, tracker, trackerDoc, trackerProject)
  ToTickets_agent-->>ToTickets: CreateIssue_rounds, position, published, record
  Note over ToTickets: again: ReadTracker —checkFailed→ RecordStop
  Note over ToTickets: again: ReadTracker —failed→ RecordStop
  Note over ToTickets: again: CreateIssue —created→ NextIssue
  Note over ToTickets: again: CreateIssue —refused→ RecordStop
  Note over ToTickets: again: CreateIssue —checkFailed→ RecordStop
  Note over ToTickets: again: CreateIssue —failed→ RecordStop
  Note over ToTickets: again: Fetch —fetched→ NeedExploring
  Note over ToTickets: again: Explore —explored→ Breakdown
  Note over ToTickets: again: Explore —noCodebase→ Breakdown
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (1 processes, 17/17 states reached, 7 ends witnessed; 14 table leaves, 11410 cases; 26 reads checked)
  time: validate 54 ms, reach 5 ms, triggers 1599 ms, dataflow 14 ms; total 1709 ms (engine load 36 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-gift-card

## the design session's trial paths (.scratch/paths)
kept 5 of 5
PASS       issues-merged (published)
PASS       local-wide-refactor (published)
PASS       no-codebase (published)
PASS       plain-edges-in-text (published)
PASS       tracker-refuses (publishStopped)

## generated paths (check.sh --static --paths)
time: validate 69 ms, reach 3 ms, triggers 1506 ms, dataflow 14 ms, paths 220055 ms; total 221682 ms (engine load 35 ms)
paths: 8 generated for ToTickets (8 pass, 0 fail), 6 not generated; ends 5/5, decision branches 21/24; rows written to 1 stand-in file(s)
  PASS paths/gen-unconfigured.json  end unconfigured (unconfigured, 1 steps, 0 answers)
  PASS paths/gen-noMaterial-1.json  end noMaterial (noMaterial, 3 steps, 0 answers)
  PASS paths/gen-cancelled-1.json  end cancelled (cancelled, 5 steps, 1 answers)
  PASS paths/gen-publishStopped-1.json  end publishStopped (publishStopped, 13 steps, 1 answers)
  PASS paths/gen-noMaterial-2.json  branch Intake:noMaterial (noMaterial, 2 steps, 0 answers)
  PASS paths/gen-cancelled-2.json  branch Quiz:changesRequested (cancelled, 7 steps, 2 answers)
  PASS paths/gen-published.json  branch ChooseTracker:localFiles (published, 8 steps, 1 answers)
  PASS paths/gen-publishStopped-2.json  branch ReadTracker:trackerUnreachable (publishStopped, 9 steps, 1 answers)
  not generated end published (ToTickets/ChooseTracker: the simulated data takes localFiles, not realTracker (the route's earlier inputs decide it))
  not generated loop Quiz:changesRequested Draft:drafted (ToTickets/WriteTicket: the simulated data takes ticketWritten, not published (the route's earlier inputs decide it))
  not generated loop Quiz:reask (ToTickets/WriteTicket: the simulated data takes ticketWritten, not published (the route's earlier inputs decide it))
  not generated branch Explore:noCodebase (ToTickets/NeedExploring: the simulated data takes skipped, not unexplored (the route's earlier inputs decide it))
  not generated branch NextIssue:published (ToTickets/ChooseTracker: the simulated data takes localFiles, not realTracker (the route's earlier inputs decide it))
  not generated branch CreateIssue:created (ToTickets/ChooseTracker: the simulated data takes localFiles, not realTracker (the route's earlier inputs decide it))

## full check (check.sh <work>, every path, scripted)
13 PASS
```

### Review

Verdict: pass.

### Contested

none

### Trial (one path with the real agent)

```
Trial: real-gift-card with the real agent (check.sh <copy> claude real-gift-card)
PASS       real-gift-card (published)

└─
── run 077a56d7-d8c2-45e9-bd94-6d33b0c4586b ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/CreateIssue/2/agent-progress
│ Working (claude, claude-haiku-5-5)
│ 
│ > - Created: "Pay an order with a gift card and the rest by bank card", with `issue.md` as its body, unchanged.
│ > - Blocker: added #13 as a native blocker of #14.
│ > - Parent: made #14 a sub-issue of #12. This adds #14 to #12's sub-issue list. I did not close, edit, label or comment on #12 or any other issue.
│ > - Check: before creating anything, I confirmed no open issue with this title existed, since this was a re-visit of the step.
│ > Submitted `event: created` with the record `{id: "#14", labels: ["agent-ready"], blockedBy: ["#13"], parent: "#12"}`.
│ 
│ Tool calls: 8 · inputTokens 20, outputTokens 108, cacheReadTokens 127981, cacheWriteTokens 12489
└─
── run 077a56d7-d8c2-45e9-bd94-6d33b0c4586b ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/CreateIssue/2/agent-progress
│ Working (claude, claude-haiku-5-5)
│ 
│ > - Blocker: added #13 as a native blocker of #14.
│ > - Parent: made #14 a sub-issue of #12. This adds #14 to #12's sub-issue list. I did not close, edit, label or comment on #12 or any other issue.
│ > - Check: before creating anything, I confirmed no open issue with this title existed, since this was a re-visit of the step.
│ > Submitted `event: created` with the record `{id: "#14", labels: ["agent-ready"], blockedBy: ["#13"], parent: "#12"}`.
│ > tool StructuredOutput
│ 
│ Tool calls: 9 · inputTokens 20, outputTokens 108, cacheReadTokens 127981, cacheWriteTokens 12489
└─
── run 077a56d7-d8c2-45e9-bd94-6d33b0c4586b ──
Run control: running, held: 0  [pause | continue | step]

── run 077a56d7-d8c2-45e9-bd94-6d33b0c4586b ──
Run control: not live  [pause | continue | step]

run 077a56d7-d8c2-45e9-bd94-6d33b0c4586b: ended (published)
route: ToTickets > CheckSetup -configured-> Intake -referencePassed-> Fetch -fetched-> NeedExploring -unexplored-> Explore -explored-> Breakdown > Draft -drafted-> Quiz -changesRequested-> Draft -drafted-> Quiz -approved-> ChooseTracker -realTracker-> PublishIssues > ReadTracker -trackerReady-> NextIssue -issueLeft-> ComposeIssue -composed-> CreateIssue -created-> NextIssue -issueLeft-> ComposeIssue -composed-> CreateIssue -created-> NextIssue -published-> (end)
visits: {"ToTickets":1,"CheckSetup":1,"Intake":1,"Fetch":1,"NeedExploring":1,"Explore":1,"Breakdown":1,"Draft":2,"Quiz":2,"ChooseTracker":1,"PublishIssues":1,"ReadTracker":1,"NextIssue":3,"ComposeIssue":2,"CreateIssue":2} children: {}
vars: {"tracker":"github","trackerProject":"acme/shop","trackerDoc":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s6-to-tickets-skill/b/trial-1798321285063/.home/real-gift-card/world/docs/issue-tracker.md","readyLabel":"agent-ready","codebase":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s6-to-tickets-skill/b/trial-1798321285063/.home/real-gift-card/world/repos/shop","reference":"12","conversation":"","alreadyExplored":false,"applyReadyLabel":true,"event":"created","sourceIssue":"#12","parentIssue":"#12","feature":"Gift card checkout","tickets":[{"number":1,"title":"Show a gift card's balance at checkout","kind":"slice","refactor":"","layers":["schema","API","UI","tests"],"blockedBy":[],"delivers":"A customer types a gift card code on the checkout page and sees that gift card's balance, or a clear message when the code is not known. Looking up a balance spends nothing. Gift cards are stored with a code and a balance; support enters them, and creating or selling them is out of scope.\n\nThis ticket also carries the prefactoring for the next one, to be done first: an order records its payment as a list of tenders, each with its kind and amount, instead of one payment method and one paid amount. The bank card is the only tender for now, and customers still pay by bank card exactly as today.","criteria":["Paying an order by bank card charges the whole total once and records exactly one bank card tender for that total.","An order counts as settled when the amounts of its tenders add up to its total, and not before.","The schema can store several tenders for one order, each with its kind and an amount in whole cents.","The single payment method and single paid amount no longer exist on the order, in the schema or in the API.","Orders already paid by bank card keep their payment, as one bank card tender of the same amount.","Paying by bank card on the checkout page and the result returned to the customer after paying are unchanged, and the test suite passes.","Entering the code of a stored gift card on the checkout page shows its balance, formatted with two decimals.","Entering an unknown code shows a message that the gift card was not found, and the customer can still pay by bank card.","Looking up a gift card changes neither its balance nor the order.","Gift card codes are unique, and balances are stored and returned by the API as whole cents that cannot be negative.","The page and the API say \"gift card\", never \"voucher\".","Tests cover the lookup of a known and an unknown code, and what the checkout page shows for each."]},{"number":2,"title":"Pay an order with a gift card and the rest by bank card","kind":"slice","refactor":"","layers":["schema","API","UI","tests"],"blockedBy":[1],"delivers":"A customer pays an order with a gift card, and its balance goes down by what was used. When the balance covers the order, the gift card pays all of it and no bank card is needed. When it does not, the customer sees how much remains, enters a bank card, and pays both parts in the same checkout: the gift card is used for its whole balance, the bank card is charged only the remainder, and the order is settled by the two tenders. If the bank card is declined, the customer loses nothing from the gift card and can try again.","criteria":["Paying a 2500 cent order with a gift card holding 4000 cents settles the order and leaves a balance of 1500 cents.","A gift card whose balance equals the order's total settles the order and is left with a balance of 0.","When the gift card covers the order, the order records one gift card tender for its total, and the payment provider is not called.","Every gift card tender identifies the gift card used.","Looking up the gift card again after the payment shows the reduced balance.","When the code is unknown, the payment is refused with a message, no bank card is charged and no tender is recorded.","Two payments made at the same time with the same gift card can never spend more than its balance.","When the balance is lower than the total, the checkout page shows the amount taken from the gift card and the remainder to pay by bank card, and asks for the bank card.","Paying a 2500 cent order with a gift card holding 1000 cents charges the bank card exactly 1500 cents and leaves the gift card with a balance of 0.","When both are used, the order records a gift card tender and a bank card tender whose amounts add up to its total, and is settled.","When the balance is lower than the total and no bank card is given, the payment is refused with a message, the balance is unchanged and no tender is recorded.","When the bank card charge fails, the gift card's balance is what it was before, the order is not settled, no tender is recorded, and the customer sees a message and can retry.","If the gift card's balance changed since it was shown, the bank card is not charged more than the remainder the customer saw without the customer confirming the new amount.","A gift card with a balance of 0 adds no tender, and the customer is told that the whole order is to be paid by bank card.","Paying by bank card alone still works as before."]}],"breakdown":[{"number":1,"title":"Show a gift card's balance at checkout","kind":"slice","refactor":"","layers":["schema","API","UI","tests"],"blockedBy":[],"delivers":"A customer types a gift card code on the checkout page and sees that gift card's balance, or a clear message when the code is not known. Looking up a balance spends nothing. Gift cards are stored with a code and a balance; support enters them, and creating or selling them is out of scope.\n\nThis ticket also carries the prefactoring for the next one, to be done first: an order records its payment as a list of tenders, each with its kind and amount, instead of one payment method and one paid amount. The bank card is the only tender for now, and customers still pay by bank card exactly as today.","criteria":["Paying an order by bank card charges the whole total once and records exactly one bank card tender for that total.","An order counts as settled when the amounts of its tenders add up to its total, and not before.","The schema can store several tenders for one order, each with its kind and an amount in whole cents.","The single payment method and single paid amount no longer exist on the order, in the schema or in the API.","Orders already paid by bank card keep their payment, as one bank card tender of the same amount.","Paying by bank card on the checkout page and the result returned to the customer after paying are unchanged, and the test suite passes.","Entering the code of a stored gift card on the checkout page shows its balance, formatted with two decimals.","Entering an unknown code shows a message that the gift card was not found, and the customer can still pay by bank card.","Looking up a gift card changes neither its balance nor the order.","Gift card codes are unique, and balances are stored and returned by the API as whole cents that cannot be negative.","The page and the API say \"gift card\", never \"voucher\".","Tests cover the lookup of a known and an unknown code, and what the checkout page shows for each."]},{"number":2,"title":"Pay an order with a gift card and the rest by bank card","kind":"slice","refactor":"","layers":["schema","API","UI","tests"],"blockedBy":[1],"delivers":"A customer pays an order with a gift card, and its balance goes down by what was used. When the balance covers the order, the gift card pays all of it and no bank card is needed. When it does not, the customer sees how much remains, enters a bank card, and pays both parts in the same checkout: the gift card is used for its whole balance, the bank card is charged only the remainder, and the order is settled by the two tenders. If the bank card is declined, the customer loses nothing from the gift card and can try again.","criteria":["Paying a 2500 cent order with a gift card holding 4000 cents settles the order and leaves a balance of 1500 cents.","A gift card whose balance equals the order's total settles the order and is left with a balance of 0.","When the gift card covers the order, the order records one gift card tender for its total, and the payment provider is not called.","Every gift card tender identifies the gift card used.","Looking up the gift card again after the payment shows the reduced balance.","When the code is unknown, the payment is refused with a message, no bank card is charged and no tender is recorded.","Two payments made at the same time with the same gift card can never spend more than its balance.","When the balance is lower than the total, the checkout page shows the amount taken from the gift card and the remainder to pay by bank card, and asks for the bank card.","Paying a 2500 cent order with a gift card holding 1000 cents charges the bank card exactly 1500 cents and leaves the gift card with a balance of 0.","When both are used, the order records a gift card tender and a bank card tender whose amounts add up to its total, and is settled.","When the balance is lower than the total and no bank card is given, the payment is refused with a message, the balance is unchanged and no tender is recorded.","When the bank card charge fails, the gift card's balance is what it was before, the order is not settled, no tender is recorded, and the customer sees a message and can retry.","If the gift card's balance changed since it was shown, the bank card is not charged more than the remainder the customer saw without the customer confirming the new amount.","A gift card with a balance of 0 adds no tender, and the customer is told that the whole order is to be paid by bank card.","Paying by bank card alone still works as before."]}],"featureSlug":"gift-card-checkout","feedback":"Granularity: too fine. Merge or split: Merge until there are exactly two tickets in all: one that shows the gift card's balance at checkout, and one, blocked by it, that pays the order with the gift card and the rest by bank card, with any prefactoring folded into the first.","position":2,"published":[{"number":1,"ref":"#13"},{"number":2,"ref":"#14"}],"nativeBlocking":true,"nextTicket":{"number":2,"title":"Pay an order with a gift card and the rest by bank card","kind":"slice","refactor":"","layers":["schema","API","UI","tests"],"blockedBy":[1],"delivers":"A customer pays an order with a gift card, and its balance goes down by what was used. When the balance covers the order, the gift card pays all of it and no bank card is needed. When it does not, the customer sees how much remains, enters a bank card, and pays both parts in the same checkout: the gift card is used for its whole balance, the bank card is charged only the remainder, and the order is settled by the two tenders. If the bank card is declined, the customer loses nothing from the gift card and can try again.","criteria":["Paying a 2500 cent order with a gift card holding 4000 cents settles the order and leaves a balance of 1500 cents.","A gift card whose balance equals the order's total settles the order and is left with a balance of 0.","When the gift card covers the order, the order records one gift card tender for its total, and the payment provider is not called.","Every gift card tender identifies the gift card used.","Looking up the gift card again after the payment shows the reduced balance.","When the code is unknown, the payment is refused with a message, no bank card is charged and no tender is recorded.","Two payments made at the same time with the same gift card can never spend more than its balance.","When the balance is lower than the total, the checkout page shows the amount taken from the gift card and the remainder to pay by bank card, and asks for the bank card.","Paying a 2500 cent order with a gift card holding 1000 cents charges the bank card exactly 1500 cents and leaves the gift card with a balance of 0.","When both are used, the order records a gift card tender and a bank card tender whose amounts add up to its total, and is settled.","When the balance is lower than the total and no bank card is given, the payment is refused with a message, the balance is unchanged and no tender is recorded.","When the bank card charge fails, the gift card's balance is what it was before, the order is not settled, no tender is recorded, and the customer sees a message and can retry.","If the gift card's balance changed since it was shown, the bank card is not charged more than the remainder the customer saw without the customer confirming the new amount.","A gift card with a balance of 0 adds no tender, and the customer is told that the whole order is to be paid by bank card.","Paying by bank card alone still works as before."]},"issueRequest":{"title":"Pay an order with a gift card and the rest by bank card","label":"agent-ready","blockedBy":["#13"],"parent":"#12"},"record":{"id":"#14","labels":["agent-ready"],"blockedBy":["#13"],"parent":"#12"}}
form quiz#1: Proposed breakdown of "gift-card-checkout": 1. **Record an order's payment as a list of tenders** - Blocked by: None (can start immediately) - What it delivers:
form quiz#2: Proposed breakdown of "gift-card-checkout": 1. **Show a gift card's balance at checkout** - Blocked by: None (can start immediately) - What it delivers: A custo
```

Verified: yes
