**Score: 20 / 24, C9 pass.** I reran everything on fresh copies and wrote `evaluation.md` and `evaluation.json` to the work folder. I changed nothing else in the repository and made no commits.

```json
{ "scores": { "C1": 3, "C2": 3, "C3": 2, "C4": 2, "C5": 2, "C6": 2, "C7": 3, "C8": 3 }, "total": 20, "C9": "pass" }
```

- **Paths:** 40 of the 45 scripted paths pass as delivered. The other 5 end on a 15-minute deadline and hit `check.sh`'s 300 s limit (`NOT ENDED`). They pass with timers shortened by the compiler's own `short.ts`, which `RESULT.md` discloses.
- **C7:** all 45 traces match between two copies.
- **C8:** 2 compiles, 1 check and no fix round, in 330 s of machine time for $1.33.
- **C9:** the real agents' `diagnosis.md` and `postmortem.md` meet their outcomes. That path never enters the rediagnose loop.

## Three findings that matter most
1. **A rediagnosis that changes nothing passes.** With the stand-in writing no file on attempts 2 and 3, `rediagnoses-twice` still passes. The compiler notices this but files it as "not fixable", and `RESULT.md` leaves it out.
2. **"The engineer who acknowledged" is not enforced.** Six forms are open to both the on-call and the backup engineer, so the wrong one can decide or confirm. The engine can address one person; the model has no way to say so.
3. **The postmortem agent must return the wrong event.** The compiler renames `drafted` to `resolved`. Both agents' events are also described as "passed the check", which an agent cannot know.

I also took a point off C3: an incident whose service is already confirmed back can still end `escalated` if nobody writes the postmortem. Neither the source nor the owner's answer asks for that.

## What the model could not express
- **The one person who acknowledged:** recorded as a departure.
- **A new diagnosis must differ from the refused one:** not recorded in `RESULT.md`.
- **A backup who declines and one who times out share one end:** also recorded as a departure, but it is the writer's choice and matches the source.

The library lacks nothing else the source asks for. Paging and the handover to the manager make no outside call, which is recorded as an assumption.

## Top three compiler changes
All paths are under `formalize3/`.

| Change | Files | Criterion |
| --- | --- | --- |
| Require a sent-back file to differ from the refused one, and report any case left over | `compiler/chart.ts`, `compiler/findings.ts` | C6 |
| Let a form be addressed to whoever answered an earlier form | `model.schema.json`, `compiler/chart.ts` | C4 |
| Keep an agent's own event name, described as the fact it claims | `compiler/model.ts` (`normalizeEvents`), `writer/GUIDE.md` | C5 |

One path check is also too weak: `page-backup-escalated` would pass even if the backup declined instead of timing out. `AMBIGUOUS` misses it because deadline paths run in a separate copy.
