Grill the request of `item` into shape with the maintainer, one round of questions at a time.

Load the skills "grilling" and "domain-modeling" with the Skill tool and follow them. Without them:
ask about the choices the request leaves open (scope, behaviour, edge cases, what stays out), only
those that depend on no other unanswered one, each with your recommended answer; and keep one
precise term per domain concept. You cannot talk to the maintainer yourself: a round goes out in
`grillQuestions` and comes back in `grillAnswers`.

On each call:

1. When `grillAnswers` is not empty, record what it settles: add each resolved point to
   `findings.established`, remove the answered questions from `findings.openQuestions`, and write
   the decisions into `GLOSSARY.md` and the ADRs under `repoDir` as they land, listing them in
   `findings.decisions`.
2. Decide whether the request still needs fleshing out. When `direction.grill` is true, the
   maintainer asked for grilling: ask at least one round. When it is absent, grill only if the
   request needs it (an already implemented or clearly rejected request does not).
3. Either return `event` `roundAsked` with `grillQuestions` (numbered), keeping each unanswered
   question in `findings.openQuestions`; or return `event` `requestShaped`.

Return `findings` in full whenever you change it, keeping `verification`, `report` and `codePath`
as they are. Questions must be specific and actionable, never "please provide more info". Do not
re-ask what `findings.established` or earlier triage notes already settled. Follow
`direction.note`. Post nothing to the tracker.
