# The small guide, tested

What is tested: [../../small-guide](../../small-guide), after the design in [SMALL-GUIDE.md](../../SMALL-GUIDE.md). The results are written here as they come.

**Fixed before the fair test** (step 4), with this commit: the program, the instructions of all agents, `make-plan.ts`, `play.ts`, `prepare.ts`. The rule is the one in SMALL-GUIDE.md. The plan of the security release process is made by a fresh agent from the text and a fresh expert's answers; nobody changes it by hand. If the program breaks off on a fault of its own, that play is reported as such.

**Fixed a second time**, after the first pair of plays (`security/c1`, see its `plays/NOTE.md`) showed a fault of the program. Case `c1` helped to mend it, so it can no longer count as a fair test of the guide; `c2` was not used for it.
