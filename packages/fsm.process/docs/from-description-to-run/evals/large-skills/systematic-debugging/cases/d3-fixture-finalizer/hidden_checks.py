"""The eight tests of the real fix (pytest commit dd9510d, MIT), as they stand there. Not shown to the agents."""
from __future__ import annotations

import re

from _pytest.pytester import Pytester

pytest_plugins = ["pytester"]


class TestHidden:
    def test_parametrized_fixture_finalizer_captured_by_own_test(
        self, pytester: Pytester
    ) -> None:
        """Finalizer output of a parametrized scoped fixture belongs to the
        test using that fixture parameter."""
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module", params=["A", "B", "C"])
            def ola(request):
                param = request.param
                print(f"{param} setup")
                request.addfinalizer(lambda: print(f"{param} finalizer"))
                return param

            def test_me(ola):
                print(f"{ola} test")
            """
        )
        rec = pytester.inline_run()
        rec.assertoutcome(passed=3)
        teardown_outputs = {
            rep.nodeid.rpartition("::")[2]: rep.capstdout
            for rep in rec.getreports("pytest_runtest_logreport")
            if rep.when == "teardown"
        }
        assert teardown_outputs == {
            "test_me[A]": "A setup\nA test\nA finalizer\n",
            "test_me[B]": "B setup\nB test\nB finalizer\n",
            "test_me[C]": "C setup\nC test\nC finalizer\n",
        }

    def test_parametrized_fixture_finalizer_output_with_skipped_next_user(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module", params=["A", "B"])
            def x(request):
                yield request.param
                print("FINAL x", request.param)

            def test_1(x): pass

            @pytest.mark.skip
            def test_2(x): pass
            """
        )
        items, _ = pytester.inline_genitems()
        assert len(items) == 4
        rec = pytester.inline_run()
        rec.assertoutcome(passed=2, skipped=2)
        params = {
            item.nodeid: item.callspec.params
            for item in items
            if hasattr(item, "callspec")
        }
        finalizer_outputs: list[tuple[str, str]] = []
        for rep in rec.getreports("pytest_runtest_logreport"):
            if rep.capstdout:
                assert rep.when == "teardown", rep.nodeid
            for name, value in re.findall(r"FINAL (\w) (\w)", rep.capstdout):
                assert params[rep.nodeid].get(name) == value, rep.nodeid
                finalizer_outputs.append((name, value))
        assert sorted(finalizer_outputs) == [("x", "A"), ("x", "B")]

    def test_parametrized_fixture_finalizer_keeps_indirect_user_alive(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            class Res:
                alive = True

            @pytest.fixture(scope="module")
            def x(request):
                r = Res()
                yield r
                r.alive = False

            @pytest.fixture(scope="module")
            def mod(request):
                return request.getfixturevalue("x")

            @pytest.mark.parametrize("x", ["A"], indirect=True)
            def test_a(x, mod): assert mod.alive

            def test_b(mod): assert mod.alive

            @pytest.mark.parametrize("x", ["B"], indirect=True)
            def test_c(x): assert x.alive
            """
        )
        rec = pytester.inline_run()
        rec.assertoutcome(passed=3)

    def test_parametrized_fixture_finalizer_with_indirect_param_and_setup_error(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module")
            def ola(request):
                param = getattr(request, "param", "default")
                request.addfinalizer(lambda: print("FINAL", param))
                if param == "A":
                    raise RuntimeError("setup failed")
                return param

            @pytest.mark.parametrize("ola", ["A"], indirect=True)
            def test_first(ola): pass

            def test_second(ola): pass
            """
        )
        rec = pytester.inline_run()
        rec.assertoutcome(passed=1, failed=1)
        teardown = {
            rep.nodeid.rpartition("::")[2]: rep.capstdout
            for rep in rec.getreports("pytest_runtest_logreport")
            if rep.when == "teardown"
        }
        assert teardown == {
            "test_first[A]": "FINAL A\n",
            "test_second": "FINAL default\n",
        }

    def test_parametrized_fixture_finalizer_errors_do_not_hide_teardown(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module")
            def x(request):
                yield
                print("FINAL x", request.param)
                raise ValueError(f"x {request.param}")

            @pytest.fixture(scope="module")
            def y(request):
                yield
                print("FINAL y", request.param)
                raise ValueError(f"y {request.param}")

            @pytest.fixture
            def z(x, y):
                yield
                raise ValueError("z boom")

            @pytest.mark.parametrize("x,y", [(1, 1), (2, 2)], indirect=True)
            def test_me(z): pass
            """
        )
        result = pytester.runpytest()
        result.assert_outcomes(passed=2, errors=2)
        stdout = result.stdout.str()
        for text in ["z boom", "x 1", "y 1", "x 2", "y 2"]:
            assert text in stdout

    def test_parametrized_fixture_finalizer_single_error(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module", params=["A", "B"])
            def ola(request):
                yield
                if request.param == "A":
                    raise RuntimeError("failure A")

            def test_me(ola): pass
            """
        )
        result = pytester.runpytest()
        result.assert_outcomes(passed=2, errors=1)
        assert "failure A" in result.stdout.str()

    def test_parametrized_fixture_finalizer_error_does_not_swallow_exit(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module", params=["A", "B"])
            def ola(request):
                yield
                if request.param == "A":
                    raise RuntimeError("boom")

            @pytest.fixture
            def stop(ola):
                yield
                pytest.exit("stop now", returncode=7)

            def test_me(ola, stop): pass
            """
        )
        result = pytester.runpytest_subprocess()
        result.stdout.fnmatch_lines(["*Exit: stop now*"])
        result.stdout.no_fnmatch_line("*test_me?B?*")

    def test_parametrized_fixture_finalizer_exit_wins_over_teardown_error(
        self, pytester: Pytester
    ) -> None:
        pytester.makepyfile(
            """
            import pytest

            @pytest.fixture(scope="module", params=["A", "B"])
            def ola(request):
                yield
                if request.param == "A":
                    pytest.exit("stop now", returncode=7)

            @pytest.fixture
            def boom():
                yield
                raise RuntimeError("boom")

            def test_me(ola, boom): pass
            """
        )
        result = pytester.runpytest()
        assert result.ret == 7
        result.stdout.fnmatch_lines(["*Exit: stop now*"])
        result.stdout.no_fnmatch_line("*test_me?B?*")
