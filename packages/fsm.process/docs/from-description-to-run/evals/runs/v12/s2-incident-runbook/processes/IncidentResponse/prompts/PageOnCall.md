Read the variables `alert` and `pagingTool` with `read_data`.

Send one page to the on-call engineer with the paging command-line tool `pagingTool` names, run
with `Bash`. Find its arguments from its help or its usage text; do not guess them. The message says
what the alert reports and that the engineer must acknowledge the page within 15 minutes.

Return `event`: `onCallPaged`, with `onCallPageSent`: `true` when the tool accepted the page, `false` when
it did not. Never report a page as sent without the tool accepting it. When sent back
(`## How the previous visit ended`), send the page again only if the tool had not accepted it.

Done when the page to the on-call engineer is sent.
