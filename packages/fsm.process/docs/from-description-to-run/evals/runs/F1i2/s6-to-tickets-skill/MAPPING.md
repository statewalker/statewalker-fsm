# MAPPING: to-tickets

Source: `source.md`. One process, `ToTickets`. Answers q1–q3 are in `RESULT.md`.

## Stages

| source | state (events) | kind |
| --- | --- | --- |
| "Break a plan, spec, or conversation into a set of **tickets**" | `ToTickets/ToTickets` | the process |
| "The issue tracker and triage label vocabulary should have been provided to you." | `ToTickets/CheckSetup` (`setupPresent`, `setupAbsent`) | a decision from parameters |
| "If not, tell the user to run `/setup-matt-pocock-skills`." | `ToTickets/TellSetup` (`setupMissing`) | a person's step (a notice); the run then ends (q1) |
| "Work from whatever is already in the conversation context. If the user passes a reference … fetch it and read its full body and comments." and "### 2. Explore the codebase (optional)" | `ToTickets/GatherContext` (`gathered`, `noSource`, `labelsAbsent`, `revise`, `checkFailed`, `failed`) | agent work, checked, at most 3 rounds |
| (no source sentence: there is nothing to break down) | `ToTickets/AskSource` (`supplied`, `cancelled`) | a person's step; added by the chart |
| "Break the work into **tracer bullet** tickets." with the vertical-slice rules, blocking edges and expand–contract | `ToTickets/DraftTickets` (`drafted`, `revise`, `checkFailed`, `failed`) | agent work, checked, at most 3 rounds |
| "Present the proposed breakdown as a numbered list." "Ask the user:" "Iterate until the user approves the breakdown." | `ToTickets/QuizUser` (`approved`, `revisionAsked`, `cancelled`) | a person's choice with text |
| "Apply the `ready-for-agent` triage label unless instructed otherwise" | `ToTickets/Start` (`started`) | code: resolves the label, empties the published list |
| "publish one issue per ticket in dependency order (blockers first)" | `ToTickets/PickNext` (`published`, `fileDue`, `issueDue`) | a decision: next ticket whose blockers are published |
| "**Local files** → write one file per ticket under `.scratch/<feature-slug>/issues/<NN>-<slug>.md`" | `ToTickets/WriteFile` (`written`) | code |
| "**A real issue tracker (GitHub, Linear, …)** → publish one issue per ticket" with "Do NOT close or modify any parent issue." | `ToTickets/CreateIssue` (`created`, `revise`, `checkFailed`, `failed`) | agent work, checked, at most 3 rounds |

The source names no wait with a deadline and no parallel group. Its people are the user (`TellSetup`, `AskSource`, `QuizUser`).

## Ends

| end | what holds there |
| --- | --- |
| `published` (`PickNext`) | `publishedTickets` has as many entries as `tickets` |
| `cancelled` (`AskSource`, `QuizUser`) | the user gave up before approving; nothing is published (q2) |
| `setupMissing` (`TellSetup`) | the user was shown the setup instruction; nothing is published (q1) |
| `checkFailed` (`GatherContext`, `DraftTickets`, `CreateIssue`) | an agent's result failed its check in all rounds; from `CreateIssue`, some issues may already exist on the tracker |
| `failed` (`GatherContext`, `DraftTickets`, `CreateIssue`) | the agent could not do the work; from `CreateIssue`, some issues may already exist |

## Loops

| loop | route |
| --- | --- |
| nothing to break down | `GatherContext` `noSource` → `AskSource` `supplied` → `GatherContext` (the user may decline) |
| changes asked | `QuizUser` `revisionAsked` → `DraftTickets` `drafted` → `QuizUser` (no bound, as "Iterate until the user approves") |
| failed agent check | `revise` back to `GatherContext`, `DraftTickets` or `CreateIssue`; `checkFailed` when rounds run out |
| one ticket at a time | `PickNext` → `WriteFile` `written` or `CreateIssue` `created` → `PickNext` |

## Sentences left out

| sentence | why |
| --- | --- |
| "Work the **frontier**: any ticket whose blockers are all done. For a purely linear chain that means top to bottom." | guidance for whoever implements the tickets; the run ends at publication (q3) |
| "disable-model-invocation: true" (front matter) | how the skill is invoked, not a step of the process |

## Cast

| role | states | sends |
| --- | --- | --- |
| user (starts the run) | `TellSetup`, `AskSource`, `QuizUser` | `setupMissing`, `supplied`, `cancelled`, `approved`, `revisionAsked` |
| ticket writer | `GatherContext`, `DraftTickets`, `CreateIssue` | `gathered`, `noSource`, `labelsAbsent`, `drafted`, `created` |
| (decision) | `CheckSetup`, `Start`, `PickNext` | `setupPresent`, `setupAbsent`, `started`, `published`, `fileDue`, `issueDue` |
| (handler) engine file write | `WriteFile` | `written` |
| (check) and engine | `GatherContext`, `DraftTickets`, `CreateIssue` | `revise`, `checkFailed`, `failed` |

## Goals

Root outcome: "Every approved ticket is published to the configured tracker with its blocking edges, or nothing is published because the user cancelled or the tracker setup is missing."

- Every approved ticket is published: `WriteFile` (local files) or `CreateIssue` (real tracker), counted by `PickNext`; holds at `published`.
- With its blocking edges: `DraftTickets` drafts them, `QuizUser` has the user approve them, `WriteFile` or `CreateIssue` records them; holds at `published`.
- Nothing is published because the user cancelled: `AskSource`, `QuizUser`; holds at `cancelled`.
- Nothing is published because the setup is missing: `CheckSetup`, `GatherContext` (`labelsAbsent`), `TellSetup`; holds at `setupMissing`.
- Not covered by the outcome sentence: at `checkFailed` and `failed` the publication may be partial (from `CreateIssue`) or absent (from `GatherContext`, `DraftTickets`).
