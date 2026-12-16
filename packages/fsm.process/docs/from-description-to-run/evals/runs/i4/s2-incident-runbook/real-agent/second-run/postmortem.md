# Postmortem: search-service latency degradation

_Blameless postmortem draft._

## Summary

search-service latency degraded, with p99 reaching 4s. The probable cause was a recent configuration change to search-service, not a deploy. The incident was mitigated by reverting a search config flag.

## Severity

SEV2

## Timeline

No timestamps were recorded in the inputs. Events in order:

1. Alert fired: "search-service latency degraded: p99 at 4s".
2. Diagnosis: a deploy was first suspected. The engineer confirmed that no deploy happened today, so the diagnosis was revised to a recent configuration change.
3. Mitigation: the search config flag was reverted.

## Cause

The probable cause is a recent configuration change to search-service, not a deploy. Possible examples include a lower connection-pool or thread limit, a changed timeout, or a disabled cache. An earlier diagnosis blamed a deploy and was replaced after the engineer confirmed that no deploy happened today. Reverting the search config flag mitigated the issue, which supports the configuration-change cause. The exact setting that was changed is not identified in the inputs.

## Impact

- Affected service: search-service.
- p99 latency rose to 4s.
- The inputs do not give the duration, the number of affected users or requests, or any error-rate impact.

## Mitigation

1. Reverted search config flag.

## Follow-ups

- [ ] Identify exactly which search-service config flag and setting changed (for example a pool or thread limit, a timeout or the cache), and document why reverting it restored latency.
- [ ] Add review and staged rollout for search-service configuration changes, as there is for deploys, so config changes can be found and rolled back quickly.
- [ ] Add config-change events to the search-service dashboards and alert context, so responders can rule config changes in or out early and don't default to suspecting a deploy.
- [ ] Confirm that search-service p99 latency has returned to its baseline after the revert, and record the incident's duration and user impact in this postmortem.
