# Evaluation: s11-company-creation, h6 (Formalize3)

**Total 17 / 24. C9: pass.** The session itself ended `failed`: its second agent call ran out of time while applying the owner's answers. What is scored is the library the first call left. Everything below was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict`: `valid: CompanyCreation, CompanySetup, FollowUpRegistration, FounderIdentity, Payment, Signature`, no warnings. `validate: ok; build: ok`. |
| C2 | 2 | 14 of the 17 expected paths are covered and pass (table below). Of the 54 scripted paths, 53 pass on the library. The 54th waits for a 15-day deadline and passes on a short-timer copy (`compiler/short.ts`). |
| C3 | 2 | Every stage, person, decision and parallel group is in the chart. One invention costs a point: an assistant that cannot work counts as the client stopping (below). The library also keeps the writer's defaults where the expert answered otherwise. |
| C4 | 2 | People are forms, per-founder work is children, the 15 days are a timer (`after: 15d`), agents have stand-ins and the tools they need. But the child's ending does not reach its parent: `NoteEnding` guesses it from which files exist. The whole file is also a one-item spawn (`forEach: [params.client]`). |
| C5 | 2 | Most goals are imperatives with checkable outcomes. The compiler's steps are not: `EndCouldNotWork` says "End the run as couldNotWork." with the outcome "A step before is known to have had no result." `SetUp`'s outcome is "The file's result is in the shared data." |
| C6 | 3 | Rules are CEL tables; `cases: ok (63 table leaves, 22016 cases)`. Spawn keys are fixed per visit. Loops without a person are bounded (3 agent calls). The lawyer's rounds stop at 3. |
| C7 | 3 | Two runs on fresh homes: same end, children, visits and files for 53 paths. The deadline path matches on two short-timer copies. |
| C8 | 0 | `LOG.md`: `End: failed`, 1 `Compile`, 0 `Check`, 2 agent calls, 3057 s of machine time, 2400 s of it the `Answer` call that was cut off. $1.988 is a low figure: the cut call is logged at $0. No `RESULT.md`. |
| C9 | pass | `check.sh c claude real-created`: `PASS real-created (created)`. `ListLicences` was not run by a real agent: the path's activity is not regulated. |

## The session

- `Model` (630 s) wrote the model; `Compile` accepted it and raised ten questions. The expert answered all ten.
- `Answer` changed the model, then its check did not finish. In the writer's words: "The check was stopped at its 10-minute limit without a result, so waiting longer isn't the fix: the path search is blowing up on something in my changes."
- It spent the rest of its 2400 s profiling the compiler (in memory, on its own frozen copy) and reshaping the model to suit the search. None of that reached the folder.
- Compiling the folder's `model.json` with the frozen compiler gives exactly its `processes/` and `paths/`, and the model has no `answers`. So **no answer of the expert was applied**.
- The repository's compiler has uncommitted changes to this same search. The writer did not make them, and I did not test them.

## The main fault: a failure is billed as the client stopping

`CompanySetup` ends `couldNotWork` when an assistant fails. The parent sees only "not created", finds no letter and no closing note, and writes `stopped`. On `company-setup-end-could-not-work3-could-not-work-elsewhere-client-stopped-name-held`:

```
RegistryAnswer:registered … DraftCalendar:failed, EndCouldNotWork3:couldNotWork
Ending:clientStopped, Invoice:invoiced, NameHeld:nameHeld, ReleaseName:stopped
│ ▌ Release the name "Quay Bakery" at the registry.
```

The company is registered by then, yet the run invoices its client for stopping and asks for its name to be released. Four generated paths expect this ending and pass, so the checks protect the fault.

## Expectations

| expected | result |
| --- | --- |
| Intake: a rule on data, asked again with what is wrong | Met. My probe with shares of 90 shows "The shares must add up to 100." |
| Founder checks: one child each, asked again, a letter without the reason | Met. The letter is fixed text and gives no reason. |
| Licences: agent list, corrected or approved, two gates | Met. `LicencesFirst` holds the filing, `TradingLicences` only the handover. |
| Names: three, then three more; reservation renewed once, beside the work | Loop met. The reservation is checked before filing and after a return, not on day 30: stated as a departure. |
| Articles always, agreement with two or more founders; three rounds; change back to review | Met. |
| Bank: first, second, partner; certificate for the whole capital | Met. The amount must reach the capital. |
| Registration: 15 days, returned twice goes to the partner, a question | Met; the question was asked. |
| After registration: up to three parallel tasks | Social security is conditional. The owners' declaration is always made, listing founders strictly above 25 percent: stated as an assumption. |
| Handover: company file, calendar reviewed | Met. |
| Client stops from every earlier state; invoice; name released if reserved | Met in the chart. My probes stop at the lawyer's review, the bank and the payments. A stop while an assistant works waits for the next step that waits. |
| Ends distinct | Partly: created, declined, stopped, abandoned; but an assistant's failure ends as `stopped`. |

| expected path | result |
| --- | --- |
| One founder, unregulated | **missing**; my probe passes |
| Several founders, regulated | `company-setup-review-licences-licences-corrected-twice` |
| Wrong shares once | **missing**: the one wrong-form path is never corrected; my probe passes |
| Expired document once | `founder-identity-check-identity-documents-wanting-twice` |
| Founder not cleared | `founder-identity-check-identity-refused-elsewhere` |
| Second name | `company-setup-names-left-name-left-twice` (the third name) |
| All names taken | `company-setup-propose-names-names-proposed-twice` |
| Three review rounds | `company-setup-lawyer-review-rounds-spent` |
| Change at signature | `signature-sign-change-asked` |
| Second bank | `company-setup-second-bank-account-opened` |
| Both refuse: online, stop | `company-setup-online-account-online-refused-twice`, `company-setup-partner-bank-given-up-elsewhere-abandoned` |
| Remarks once, twice | `company-setup-reservation-after-return-over-after-return`, `company-setup-registry-answer-returned-twice` |
| No employees | `company-setup-obligations-social-not-needed` |
| Client stops before the name is reserved | `stopped`, `company-setup-propose-names-stopped-elsewhere-client-stopped` |
| Client stops after it is reserved | **missing**: only assistant failures get there; my probes pass |

## Expert's answers the library contradicts

| question | expert | library |
| --- | --- | --- |
| A founder does not pay | Remind them, then the partner decides | `PayIn` → `CloseFile`: the firm stops at once |
| The renewed reservation is over | The partner decides; the name is secured again before filing | The partner decides, then straight to `CorrectFile` |
| A child fails | The others go on, the case manager is told, the part is retried | `childFailed` ends the run |

The other answers match what the writer had already built, except that the client is not told why when a licence is refused.

## C4: hierarchy, context, tiers

- The composites are real phases: `IntakeForm`, `Licensing`, `CompanyName`, `Documents`, `Deposit`, `Registration`, `Calendar`, and `Closing` in the parent. Each has a description, an outcome and outputs its leaves write.
- Agents get their context from their ancestors. From `agent.DraftDocuments.1.json` of the C9 run:

> ## Where this state sits
>
> - Part of the process CompanyCreation — Create a client's private limited company, from the intake form to a company that can trade. […]
> - Started by its state CompanyCreation › SetUp — Take the client's file through every stage, until the company is created or the file ends. […]
> - Process CompanySetup — Take the client's file from the intake form to the company file. […]
> - Inside CompanySetup › Documents — Draft, review and sign the company's documents. Expected outcome: articles.md and shareholders-agreement.md hold the documents every founder signed.

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `ListLicences` | normal | medium | yes: judgement on the activity |
| `DraftDocuments` | normal | medium | yes: writing from a template and rules |
| `DraftCalendar` | normal | medium | yes: writing |

No state names a vendor's model.

## C9: what the agents wrote

- `articles.md` fills in the template: name, address, activity, capital, each founder with share and amount, director. `shareholders-agreement.md` is a full agreement between the two founders.
- `calendar.md` has ten dated obligations. Four say only "by the statutory deadline", and it says itself that the dates must be confirmed for the country.
- `company-file.md` holds the registration and tax numbers, articles, certificate, licences and calendar.

## The path checks

- Most paths pin their route, visits and forms, and tell themselves apart.
- `created` is `AMBIGUOUS` with four other paths: its route pins only the parent's two steps.
- 37 of 62 crossings are checked by no path, among them `beneficialOwnerPercent`, `proofMaxAgeMonths`, `change-requests.md` and the lawyer's edited texts.
- No generated path answers a withdraw form.

## What the model could not express

- **Work after a cancel.** A cancel can only lead to an end, so the invoice and the release needed a parent process around a one-item child.
- **Which end a child reached.** A spawn tells only "joined" from "missing", so the parent reads files to find out.
- **A clock beside other work.** The 30-day reservation is a question to the case manager (departure).
- **A form for one particular person.** Founders share a role and are named in the message (departure).
- **A refusal that ends the file at once.** It waits for the other founders' checks (departure).

## Top three changes

1. **Bound the check.** `compiler/routes.ts` (`search`) and `compiler/children.ts`: merge equivalent states and cap the search. `check-model.sh`: a time budget, with a compiler finding when it is spent. In `processes/Formalize3/process.fsm.json`, a failed `Answer` should go to `Check` or `Report` on the last model that compiled. (C8, C3)
2. **Keep a child's failure apart from its other endings.** `compiler/model.ts`, `settleChildren`: `couldNotWork` gets an event and an end of its own in the parent. `model.schema.json`: a cancel may lead to a step, and `spawn.missing` may name one event per child end. (C3, C4)
3. **Generate the missing paths.** `compiler/routes.ts`: withdraw routes for a cancel on a child, before and after what it depends on, and lists of one item. `compiler/artifacts.ts`: a correction form gets a right answer on a later visit. (C2)

The findings, each with its fix, are in `evaluation.json`.
