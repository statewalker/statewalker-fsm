# Prevention (fake)

Tests first: every fix starts with a test that fails on `main` and passes with the fix. The test goes through the production path (the real transport, the shipped dependencies), never a direct call to a handler.
