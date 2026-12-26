Reach the tracker at `tracker`, the way `trackerConfig.access` says. Labels there are the strings of `trackerConfig.labels`; translate them to the canonical role names. This only reads: change nothing.

Return `readyItems`: every open item labelled `ready-for-agent`, PRs only when
`trackerConfig.prsInScope` is true. Each entry: `ref` (`#42`), `kind` (`issue` or `pr`) and
`summary`, one line. An empty list is a fine answer. Return `event`: `readyFound`. If the tracker cannot be reached, submit nothing.
