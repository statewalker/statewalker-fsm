# Prevention: tests first

1. Write the test that shows the defect, through the real transport (start the server on port 0, send a request).
2. Run it, see it fail for the reason the issue gives.
3. Fix, run every test.

The pull request names the test and how it failed.
