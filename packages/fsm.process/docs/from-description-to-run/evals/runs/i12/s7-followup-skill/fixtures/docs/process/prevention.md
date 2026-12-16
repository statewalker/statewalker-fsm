# Prevention

Tests first: every fix starts with a test that fails on main for the issue's reason, committed
before the fix. The test goes through the shipped entry point (the package's exports), not an
internal helper.
