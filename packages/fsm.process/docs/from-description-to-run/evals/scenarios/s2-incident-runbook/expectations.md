# Expectations (for the evaluator only)

- Timers: 15-minute acknowledgement deadline for on-call, then backup, then escalation (end "escalated"). Expect `after`/`timeout`/deadline on asks, or a clock trigger.
- Agent states: Diagnose (outputs diagnosis.md + severity variable), Postmortem (postmortem.md). Each with a prompt and a scripted stand-in; `Write` in agent.tools.
- Person's choice with three options; rediagnose is a loop back to Diagnose with the reason, bounded to 2 retries (a counter or visit check), after which the loop must exit somehow (the source is silent: the decision must be recorded in RESULT.md).
- Severity routing: SEV1 → commander confirmation; SEV2/3 → engineer confirmation. Postmortem only for SEV1/SEV2.
- Ends: resolved (several routes), false alarm, escalated.
- Running the timeout paths offline is hard (15 minutes of real clock); credit a session that tests them by shortening the timer in a test copy or explains clearly why it could not, and penalise silent omission.
