# Running a mutation

The scripts as one session used them: `S` (a scratch folder) and the checkout's path are written at their top. Set both first.

- `freeze.sh <tag>`: the committed repository, without `evals/`, in `$S/frozen/<tag>`. A frozen version in use is never rebuilt.
- `bs.mjs`: bundles `../screen.ts`; `$S/screen.mjs` is one line that imports the bundle. Run it again after editing a variant.
- `scr.sh <rep> <variant:scenario>…`: writes and checks one model for each, at most two at once; `rep` starting with `all` uses the version `v15`, any other `v14`. A row for each goes to `$S/screen/rows.jsonl`, the model to `$S/screen/<rep>/<variant>/<scenario>/out/`. `FORKS` is how many sessions of one run work side by side.
- `judge.sh`: rates every finished model with the blind judge (`../quality.mjs`) and, where an owner's vision exists, `../fit.mjs`.
- `rows.py`: the rows as short lines.
