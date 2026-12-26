# Projects

| layer | repository | builds on | checkout | what it is |
| --- | --- | --- | --- | --- |
| 1 | `acme/core` | – | `../repos/core` (from this workspace's root) | sessions over HTTP, published as `@acme/core` |
| 2 | `acme/web` | `acme/core` | – | the web client |

The checkouts are clones whose `origin` can be pushed to; use them, make no other.
