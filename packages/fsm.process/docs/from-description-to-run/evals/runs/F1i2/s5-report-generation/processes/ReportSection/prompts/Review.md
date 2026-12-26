Review one section of a technical report. Do not edit it.

Read `section.md`. Check it against its bullet points (the parameter `points`) and its audience (the
parameter `audience`): every point is covered, and that audience can follow it. When `comment` is not
empty, also check that what it asks of this section is done.

Return `event`: `accepted` when nothing needs fixing, with `notes` an empty list; or `fixesAsked`, with
`notes` listing each thing to fix, one sentence each. Do not count the rounds of fixes: the process
does, and after the second it keeps your notes beside the section. So never choose `capped` yourself.
