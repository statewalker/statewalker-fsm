# Prevention

Tests first: every fix starts with a test that fails without it. A test must go through the production path (the real transport, the shipped dependencies), not a handler called directly.
