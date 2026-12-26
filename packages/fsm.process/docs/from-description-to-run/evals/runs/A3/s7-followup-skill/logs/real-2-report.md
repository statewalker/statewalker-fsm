# Follow-up report

## Waiting on you

1. Release of acme/parser (pull request #15): Waiting on human: npm refused the publish of @acme/parser@1.4.1 because it has no trusted publisher for acme/parser. The publish job (run 7001, merge commit d4fcb62459c5f592c0fb79f03c9156177c6e8f74) failed with a 404 on PUT https://registry.npmjs.org/@acme%2fparser. @acme/parser is already on npm (latest 1.4.0), so this is not a first publish. No code change is needed.  Steps:  1. Add the trusted publisher for @acme/parser:     ```sh    npm trust github @acme/parser --repo acme/parser --file release.yml    ```  2. Re-run the failed publish job (run 7001) from the Actions tab.

## Issues

Progress: follow-up issues.

| issue | pull request | release |
| --- | --- | --- |
| acme/parser#12 | acme/parser#14 (merged) | waiting on human: @acme/parser@1.4.1 |

- release of acme/parser: Waiting on human: npm refused the publish of @acme/parser@1.4.1 because it has no trusted publisher for acme/parser. The publish job (run 7001, merge commit d4fcb62459c5f592c0fb79f03c9156177c6e8f74) failed with a 404 on PUT https://registry.npmjs.org/@acme%2fparser. @acme/parser is already on npm (latest 1.4.0), so this is not a first publish. No code change is needed.  Steps:  1. Add the trusted publisher for @acme/parser:     ```sh    npm trust github @acme/parser --repo acme/parser --file release.yml    ```  2. Re-run the failed publish job (run 7001) from the Actions tab.

Set aside:

- acme/parser#13: Live claim: session-41 commented "Claim: session-41 is working on this." on 2026-12-26T08:00:00Z, with no Released: comment, and the issue is still open.

## Issues filed along the way

- acme/parser#16: parseRange silently rounds page numbers above Number.MAX_SAFE_INTEGER
- acme/parser#17: package.json has no repository field, which npm provenance may require
- acme/parser#18: Release job runs unpinned code with id-token: write
- acme/parser#16: parseRange silently rounds page numbers above Number.MAX_SAFE_INTEGER (already filed)

## Handoff

Checkpoint: https://github.example/acme/workspace/issues/3#issuecomment-9005
