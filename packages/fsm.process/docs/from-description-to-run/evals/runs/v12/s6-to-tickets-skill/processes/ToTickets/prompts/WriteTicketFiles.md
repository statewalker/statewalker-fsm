Write the approved tickets as local files, one ticket per file, never a single combined file.

`Read` `breakdown.json` and `context.md`; read `tickets`, `codebase`, `triageLabel` and `request`
with `read_data`. The tickets are approved: keep their titles, numbers and blocking edges.

Derive the feature slug, a short kebab-case name, from `featureTitle` in `breakdown.json`. In the
repository at `codebase`, write `.scratch/<feature-slug>/issues/<NN>-<slug>.md` for each ticket,
`<NN>` being its number in two digits from `01` (blockers first) and `<slug>` its title in
lower-case kebab-case:

```markdown
# <NN>: <Ticket title>

**What to build:** the end-to-end behaviour this ticket makes work, from the user's perspective, not a layer-by-layer implementation list.

**Blocked by:** the numbers/titles of the tickets that gate this one, or "None (can start immediately)".

**Status:** ready-for-agent

- [ ] Acceptance criterion 1
- [ ] Acceptance criterion 2
```

The status is `triageLabel`, unless the request instructs otherwise. Avoid specific file paths and
code snippets; a prototype snippet that encodes a decision more precisely than prose can is inlined,
trimmed to its decision-rich parts, with a note that it came from a prototype. Do not close or
modify any parent issue.

Then write `published.json`, one entry per ticket, `ref` being the path relative to `codebase`:

```json
{ "tickets": [ { "number": 1, "ref": ".scratch/<feature-slug>/issues/01-<slug>.md" } ] }
```

After a send-back, keep the files already written and change only what the reason names.

Return `event`: `published`, and `ticketFiles`: the entries of `published.json`.

Done when the repository holds one ticket file per approved ticket and `published.json` lists each.
