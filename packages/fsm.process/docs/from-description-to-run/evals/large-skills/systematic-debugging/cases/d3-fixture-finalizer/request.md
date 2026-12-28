`repo/` is a checkout of pytest (its development branch). A user reports:

> The output of a parametrized fixture's finalizer is captured with the wrong test. The finalizer of parameter `A` runs only when the next test sets up parameter `B`, so what it prints (and an error it raises) is reported with `test_me[B]`, not with `test_me[A]`:
>
> ```python
> import pytest
>
> @pytest.fixture(scope="module", params=["A", "B", "C"])
> def ola(request):
>     param = request.param
>     print(f"{param} setup")
>     request.addfinalizer(lambda: print(f"{param} finalizer"))
>     return param
>
> def test_me(ola):
>     print(f"{ola} test")
> ```
>
> I expected the finalizer of `A` to run in the teardown of `test_me[A]`, with its output and its errors reported there.

Find the cause and fix it in `repo/`. Everything that works today must go on working. Leave the fix and its tests in the working tree, not committed. To run the checkout's own pytest: `PYTHONPATH=<repo>/src python -m pytest …` from `repo/`. Write `report.md` next to `repo/`: the root cause, the fix, and how it was verified.
