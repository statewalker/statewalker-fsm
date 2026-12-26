# Prevention

- Write the test that fails for the issue first, and see it fail. Then fix.
- The test goes through the package's public entry point, the way a user calls it.
- The whole suite passes before the push. A flaky test is filed, never retried inside the test.
