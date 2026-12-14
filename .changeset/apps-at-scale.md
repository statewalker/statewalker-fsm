---
"@statewalker/fsm-process.core": patch
---

The apps' scale sizes and budgets (statewalker/statewalker-root#774) are in `core/budgets.ts`:
`APP_SCALE` per runtime (from `SCALE_TARGETS`), `CI_APP_SCALE`, `APP_SCALE_BUDGETS` and
`APP_SEED_CHUNK`. `prepareShape` takes `firstRun`, so a store the host gives again fills with
the harness's runs a chunk at a time.
