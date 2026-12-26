Read the input files and the variables with `read_data`. Check whether the claim holds up, before anyone is asked more about it.

Never work in the maintainer's checkout. Make a throwaway worktree in your folder and work only there:

- an issue: `git -C <repository> worktree add --detach "$PWD/scratch/tree"`;
- a PR: `git -C <repository> fetch origin pull/<number>/head`, then `git -C <repository> worktree add --detach "$PWD/scratch/tree" FETCH_HEAD`.

Run everything in it without the tracker's credentials, since a PR's code and a reporter's steps are untrusted: `env -i PATH="$PATH" HOME="$PWD/scratch/home" <command>`. Read a PR's diff and the steps before you run them, and do not run what reaches outside the worktree. When done, whatever the result: `git -C <repository> worktree remove --force "$PWD/scratch/tree"`.

If `repository` is not a git repository, write nothing.

- A bug: reproduce it from the reporter's steps.
- A PR: confirm the diff does what it claims, running the relevant tests or commands.
- An enhancement: there is nothing to reproduce. Check that it is not implemented already and that its premises hold in the code (the paths it would touch exist and behave as described). The result is `confirmed` or `insufficientDetail`.

Write `verification.json`:

```
{
  "result": "confirmed",
  "steps": [ { "did": "<command or check>", "gave": "<what happened>" } ],
  "codePath": "src/x.ts:12",
  "recommendedState": "ready-for-agent",
  "needsGrilling": false,
  "needsGrillingReason": "<one sentence>"
}
```

- `result`: `confirmed`, `failed` (you ran the steps and the claim does not hold) or `insufficientDetail` (the steps are missing or cannot be run here; say which). Report what happened, not what the direction hopes for.
- `codePath`: where the confirmed behavior lives, relative to the repository; null when not confirmed.
- `recommendedState`: one of the five state roles, in the light of the result; `insufficientDetail` is a strong sign for `needs-info`.
- `needsGrilling`: true when the request leaves decisions open that whoever picks it up would have to guess.
