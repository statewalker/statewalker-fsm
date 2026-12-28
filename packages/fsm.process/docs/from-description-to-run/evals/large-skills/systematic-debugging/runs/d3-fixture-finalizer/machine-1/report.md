# A parametrized fixture's finalizer was reported with the next test

**Status: resolved.** The fix and its test are in `repo/`, uncommitted, on top of `efd04fef`.

## The problem

With a module-scoped fixture parametrized over `A`, `B`, `C`, the finalizer of `A` ran while `test_me[B]` was being set up:

- Its output was captured under `test_me[B]` setup.
- If it raised, the error was reported as `ERROR at setup of test_me[B]`, and `test_me[B]` never ran.

Only the last parameter was right. It happened on every run, and also on released pytest 9.1.1 and 9.2.0.

## Root cause

The teardown of a test decided what to finalize from the next test's node chain only, and ignored the next test's fixture parameters.

- `pytest_runtest_teardown` calls `SetupState.teardown_exact(nextitem)` (`src/_pytest/runner.py`), which pops the nodes that `nextitem` does not share.
- A module-scoped fixture's finalizer sits on the module node. `test_me[B]` is in the same module, so `ola['A']` stayed cached.
- The parameter change was first noticed by the cache key check in `FixtureDef.execute` (`src/_pytest/fixtures.py`), during the setup of `test_me[B]`. By then the report for `test_me[A]` was finished.

Before the fix was written, a temporary probe that finalized changed-parameter fixtures during the current test's teardown moved the output and the error to `test_me[A]`. The probe was then removed.

## The fix

A test's teardown now also finalizes each still-cached higher-scoped fixture that the next test will request with a different parameter.

- `src/_pytest/fixtures.py`
  - The new `get_outdated_fixture_finalizers(nextitem)` finds those fixtures, including overridden definitions that request their own name.
  - `FixtureDef` keeps the request its cached value was set up with, so that it can be finalized early.
  - The cache key comparison moved into `_is_cache_hit`, shared with `execute`, which still checks as before.
- `src/_pytest/runner.py`
  - `SetupState.teardown_exact` runs those finalizers after popping nodes, so that function-scoped dependents finish first.
  - Their errors are reported together with the other teardown errors.
  - The import is inside the method because a top-level import is circular.
- `testing/python/fixtures.py`
  - New test: `test_parametrized_fixture_finalized_in_teardown_before_next_param`. It checks that A's finalizer output and error are reported in the teardown of `test_me[A]`, and that both tests pass.

## Verification

### The new test

```
cd repo
PYTHONPATH=$PWD/src python -m pytest -p no:cacheprovider testing/python/fixtures.py -k finalized_in_teardown_before_next_param
```

It exited 1 before the fix and passes with it (1 passed, 251 deselected).

### The full test suite

`python -m pytest -p no:cacheprovider testing -q -n 4`, in a temporary environment with the test dependencies:

| Tree | Passed | Failed | Errors | Skipped | xfailed | xpassed |
|---|---|---|---|---|---|---|
| With the fix | 4953 | 2 | 1 | 124 | 13 | 1 |
| Clean clone of `efd04fef` | 4952 | 2 | 1 | 124 | 13 | 1 |

The extra pass is the new test. Both trees have the same failures and error, so the fix does not cause them:

- `testing/test_assertion.py::test_assert_tuple_warning`
- `testing/test_assertion.py::test_assert_tuple_warning_as_error`
- `testing/test_legacypath.py::test_cache_makedir` (error)

### The reported case

| Script | Result with the fix |
|---|---|
| The example from the report | 3 passed. Each `ola[...]` is torn down after its own test, and `A finalizer` is under `test_me[A]` teardown. |
| The same with a finalizer that raises for `A` (parameters `A`, `B`) | `ERROR at teardown of test_me[A]`. `test_me[B]` sets up, runs and passes. Exit code 1 is expected here. |

While the fix was being made, temporary scripts also showed that teardown errors from function and module fixtures were both reported, in the right order, and that with overridden fixtures and with `--setup-plan` the teardown appears after the test that owns it.

## Things to know

- **A skipped test can now cause an extra setup.** Take the parameter order `A`, `B` (skipped), `A`. The fixture `A` used to stay cached from the first test to the third. It is now torn down after the first and set up again for the third, because teardown looks at the next test's parameter without knowing that the test will be skipped. This was run on both trees (2 passed, 1 skipped on each). It needs a skipped test between two users of the same parameter.
- **A documentation sample is now out of date.** The output under "Automatic grouping of tests by fixture instances" in `doc/en/how-to/fixtures.rst` shows the old teardown position. It was not edited.
- **No changelog entry** was added under `changelog/`.
