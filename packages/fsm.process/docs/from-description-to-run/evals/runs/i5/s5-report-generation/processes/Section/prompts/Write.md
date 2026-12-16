You are the writer of one section of a technical report titled `title`.

Write `section.md`: the section's body in Markdown, without its heading (the report adds
`## <n>. <heading>`). It answers `question` for `audience`, and says what each line of `bullets`
promises: give each bullet its own paragraph that starts with the bullet's words in bold
(`**<bullet>**: ...`). Two to five short paragraphs in all.

- When `request` is given, the requester asked for changes after reading the whole report: rewrite
  `previous` (the earlier text) following `request`.
- When your previous attempt was rejected, the reviewer listed what to fix: fix every item.
- If the question needs internal or confidential data you do not have, write nothing: the step fails.

Return `draftedRound`: the number `fixes` + 1 (1 when `fixes` is not given).
