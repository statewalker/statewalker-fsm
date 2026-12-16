## Probable cause

A recent configuration change to search-service (e.g. a lowered connection-pool or thread limit, a changed timeout, or a disabled cache), not a deploy, is the probable cause of the p99 latency rising to 4s. This replaces the previous diagnosis, which blamed a deploy; the engineer confirmed that no deploy happened today.

## Affected services

- search-service

## Severity

SEV2
