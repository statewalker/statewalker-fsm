# Projects

| repository | layer | packages |
| --- | --- | --- |
| acme/meta | 0 | (none: tickets, handoffs) |
| acme/core | 1 | @acme/core |
| acme/newlib | 1 | @acme/newlib |
| acme/untrusted | 1 | @acme/untrusted |
| acme/missing | 1 | @acme/missing |
| acme/held | 1 | @acme/held |
| acme/silent | 1 | @acme/silent |
| acme/app | 2 | @acme/app (depends on @acme/core) |

Lower layers merge and release first.
