## Probable cause

A recent configuration change to search-service (or its search index/backend) is the likely cause of the p99 latency rising to 4s, for example a changed timeout, connection-pool, cache or query setting. The earlier diagnosis blamed a deploy. The engineer confirmed that no deploy happened today, so the suspected cause has moved from a code deploy to a config change.

## Affected services

- search-service

## Severity

SEV2
