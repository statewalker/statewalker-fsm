# Questions on the incident runbook

## third-rediagnosis

The engineer may ask for a new diagnosis "at most twice". When the diagnosis is still wrong after the second
new one, what happens?

- A: they can only choose *mitigate* or *false alarm*; asking for another diagnosis is refused, and the form is asked again.
- B: the incident is escalated to the engineering manager.

Default: A (the source names no route for a third request; the engineer may still mitigate with their own reading).

## diagnosis-impossible

What happens when the assistant cannot produce a usable diagnosis (it fails, or its diagnosis still lacks the
cause, the services or the severity after three attempts)?

- A: the run ends as a technical failure, which whoever started it handles.
- B: the incident is escalated to the engineering manager.

Default: B (the source says an incident ends as resolved, false alarm or escalated, and somebody must take it over).
