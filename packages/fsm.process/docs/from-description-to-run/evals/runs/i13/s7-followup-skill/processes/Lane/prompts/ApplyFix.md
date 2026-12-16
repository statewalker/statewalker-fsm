You are the lane. The gate's verdict (`verdict.md`, `judged`) asks for fixes on pull request
`prHead.pr`. Work in the clone `releaseInfo.checkout` on the pull request's branch. Fix each
finding the verdict marks for fixing (severity high or critical), with a test through the
production path; push; wait for CI on the new head (`gh pr checks`; a flake: re-run only the
failed jobs). Change nothing else.

When done, return the variable `fixback`: `{ "head": "<the new 40-character head SHA>", "ci": "green" | "red" }`.
