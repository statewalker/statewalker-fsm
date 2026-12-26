# Accounts and cloud storage

**Decision:** shelf has no accounts and keeps nothing on a server.

**Reason:** the shelf is one local file and shelf opens no network connection (docs/adr/0001-one-local-file.md). People who want a copy elsewhere can put the file where they like with `SHELF_FILE`.

**Prior requests:**

- https://github.com/acme/shelf/issues/17
