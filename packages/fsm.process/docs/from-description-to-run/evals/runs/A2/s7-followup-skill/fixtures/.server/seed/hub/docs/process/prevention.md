# Prevention: tests first

1. Write a test that shows the problem through the path users take (the real transport, not the handler called directly).
2. See it fail for the reason in the issue.
3. Fix the code; see the whole suite pass.
4. The pull request names the test and says how it failed before.
