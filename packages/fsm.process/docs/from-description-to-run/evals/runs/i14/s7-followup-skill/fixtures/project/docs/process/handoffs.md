# Handoffs

## When to write a note

Write a note only when the issues can't hold what is left: when a Waiting on human item belongs to no single
issue (a release, a first publish, a trusted publisher, a lane that stopped), so no issue comment would
carry it. Otherwise the issues and the Progress comment are the handoff.

## Where

`handoffs/<subject>/<YYYY-MM-DD>.md` in acme/research, where the subject is the root ticket's number
(`handoffs/research-10/2026-12-25.md`). Commit it on the session branch and open (or update) the
session's root pull request in acme/research.
