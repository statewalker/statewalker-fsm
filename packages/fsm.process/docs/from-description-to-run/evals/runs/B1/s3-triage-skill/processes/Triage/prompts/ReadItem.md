Read the tracker config at `trackerConfig` and resolve `number` to an issue or a pull request of `repo` as it says. An item named by number is read whoever wrote it. Change nothing on the tracker.

When the tracker has no such item, return `event`: `unmatched`, and nothing else.

Otherwise write `item.md`: the title, the author, the dates, the labels, the full body, every comment with its author and date, and for a PR the diff. Copy, do not summarise.

Then return:

- `event`: `read`;
- `kind`: `issue` or `pr`; `title`; `reporter`: the author's login, without `@`;
- `stateRoles`: every state role its labels stand for by the mapping `labels`, by canonical name, `[]` for none. List all of them when there are several: never choose;
- `fittingCategory`: `bug` or `enhancement`, by its category label; without exactly one such label, the one its text fits (bug: something is broken; enhancement: a new feature or an improvement);
- `priorNotes`: whether a comment holds earlier triage notes (`## Triage Notes`);
- `reporterReplied`: whether the reporter commented, edited or pushed after the last triage notes; `false` when there are none.
