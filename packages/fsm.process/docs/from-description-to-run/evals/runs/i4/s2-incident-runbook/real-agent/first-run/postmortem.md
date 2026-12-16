# Postmortem: search-service latency degraded (p99 at 4s)

_Blameless postmortem draft. Times and people are not recorded in the inputs and are left out._

## Summary

An alert fired for search-service: "search-service latency degraded: p99 at 4s". The diagnosis
points to a recent configuration change to search-service (or its search index/backend) as the
probable cause. The incident was mitigated by reverting a search config flag.

## Severity

SEV2

## Cause

Probable cause: a recent configuration change to search-service (or its search index/backend),
for example a changed timeout, connection-pool, cache or query setting, raised p99 latency to 4s.

An earlier diagnosis suspected a code deploy. The engineer confirmed that no deploy happened that
day, so the suspected cause moved from a code deploy to a config change. The mitigation (reverting
a search config flag) is consistent with this.

## Impact

- Affected service: search-service.
- p99 latency for search-service rose to 4s.
- Duration and number of affected users or requests are not recorded in the inputs.

## Mitigation

1. Reverted search config flag.

## Follow-ups

- [ ] Confirm the root cause: identify which config flag was reverted, what it changed, and verify
      that p99 latency returned to normal after the revert.
- [ ] Add review and staged rollout (or canary) for search-service config flag changes, so that
      config changes get the same safeguards as code deploys.
- [ ] Make config changes visible in the incident timeline and dashboards (e.g. change events
      annotated on search-service latency graphs) so responders can rule deploys in or out quickly.
- [ ] Record incident timestamps (detection, mitigation, resolution) for future postmortems.
