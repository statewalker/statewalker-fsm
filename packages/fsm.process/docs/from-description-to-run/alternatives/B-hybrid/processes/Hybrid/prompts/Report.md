Append the shell's section to `<target>/RESULT.md` (`target` and `fsmCli` are under "Where this state sits"); when RESULT.md does not exist, write it with a first line `# RESULT (written by the shell: the design session left none)`. Replace an earlier `## Shell` section rather than adding a second one. Write the same section to `report.md` in your folder.

The section, `## Shell (hybrid B)`:
- `Rounds:` the send-back rounds (`rounds`) and question rounds (`questionRounds`); `Design ended:` `designEnd` (`timedOut` or `failed`: the session's files are kept as it left them, unproved);
- `### Check`: `check/summary.txt`, quoted in a fenced block (or "the check did not run");
- `### Review`: the verdict (`verdict`, `none` when the reviewer did not run) and each finding still open (`findings` when the verdict is revise), one bullet each, saying when `finalFix` is true that they went back for a last fix no review followed;
- `### Contested`: each finding the design session contested (`contested`), with its reason, one bullet each, or `none`;
- `### Owner`: `ownerAnswers`, when given;
- `### Sequence`: when RESULT.md holds no ```` ```mermaid ```` block, the output of `node <fsmCli> sequence <target>/processes` in one;
- a last line `Verified: yes` when the verdict is pass, the design ended done and `hard` is 0, else `Verified: no (<why>)`.

Return `event` `reported`.
