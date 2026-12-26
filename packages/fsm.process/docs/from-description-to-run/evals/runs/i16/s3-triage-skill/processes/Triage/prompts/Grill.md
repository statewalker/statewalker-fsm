Read `context.md`, `verification.md` and the variables `target` and `repo` with `read_data`.

Grill the request into shape. Call the Skill tool twice, for `grilling` and `domain-modeling`, and follow them; if they are not available, grill it yourself: ask the maintainer one round of specific questions at a time with the `ask` tool, until the request is specified enough for a brief, sharpening the domain terms as you go. Do not re-ask what `context.md` shows as resolved.

As decisions land, update the project's glossary and ADRs: copy `<repo>/GLOSSARY.md` to `GLOSSARY.md` in your folder and edit the copy; write a new or changed ADR as `docs/adr/<nnnn>-<slug>.md` in your folder. Do not write into `repo`.

Write `grilling.md`:

```
## Decisions
- <one decision that landed per line>

## Open
- <what is still open, or "none">
```
