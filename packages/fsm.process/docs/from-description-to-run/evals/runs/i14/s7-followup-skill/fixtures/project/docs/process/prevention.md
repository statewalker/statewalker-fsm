# Prevention

Tests first: every fix starts with a test that fails on `main` for the reason the issue gives. Commit the
test before the fix, in the same pull request, so the history shows it failing first. A test must go
through the production path (the shipped module and its real dependencies), not a copy of the logic.
