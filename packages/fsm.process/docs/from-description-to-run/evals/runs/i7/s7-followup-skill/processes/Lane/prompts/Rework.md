Read `LANE-BRIEF.md` in the `docs` folder and the `tracker` folder's `README.md`. In the clone `checkout`, on the session branch, fix every critical finding `verdict.md` names (test first), push, and run CI on the new head (`sh ci.sh`); re-run only a failed job on a flake.

Return `handback` with the new `headSha` and `ci` (`"green"` or `"red"`), the other fields unchanged, and `reworkedHead`: the new head SHA.
