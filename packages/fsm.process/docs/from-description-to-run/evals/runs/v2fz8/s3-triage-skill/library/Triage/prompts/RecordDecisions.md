Read `questionRound`, `roundReply`, `grillingDecisions`, `openQuestions`, `documentChanges`, `skillGuidance` and `repoPath` with `read_data`. Follow `skillGuidance`. The reply may be empty: then nothing is decided.

Take every decision from the reply, also when it says to stop. For a decision that settles a domain term, update `<repoPath>/GLOSSARY.md`; for one that belongs in an ADR, update or add that ADR. Change nothing else and post nothing on the item.

Return the three lists whole, earlier rounds included: `grillingDecisions`, `openQuestions` (without what is now resolved) and `documentChanges`.

Return the variable `event`, one of:

- `recorded`: what the reply decides is recorded and every update it calls for is made; also when it calls for none.
- `failed`: an update of `GLOSSARY.md` or an ADR could not be written. Return `failure` too: what failed and what was already done.
