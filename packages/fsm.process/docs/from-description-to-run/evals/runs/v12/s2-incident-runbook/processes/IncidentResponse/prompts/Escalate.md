Read the variables `alert`, `pagingTool`, and, where set, `declinedBy`, `severity` and
`mitigationNotes` with `read_data`; `Read` `diagnosis.md` when it exists.

Send one message to the engineering manager with the paging command-line tool `pagingTool` names,
run with `Bash`. Find its arguments from its help or its usage text; do not guess them. The message
says:

- that the incident is escalated to them, and what the alert reports;
- why: when `declinedBy` is set, who declined and at which step; when it is not set, that neither the
  on-call engineer nor the backup engineer acknowledged the page;
- what is known so far: the severity, the probable cause and the mitigation notes, each only when
  present.

Ask nothing of the manager: no reply is awaited.

Return `event`: `escalated`, with `escalationSent`: `true` when the tool accepted the message, `false`
when it did not. When sent back (`## How the previous visit ended`), send the message again only if
the tool had not accepted it.

Done when the incident is escalated to the engineering manager.
