import { bundleCli } from "/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs";

console.log(
  await bundleCli(
    "/home/user/statewalker-fsm/packages/fsm.process/tmp/cli/screen.mjs",
    "/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/evals/mutations/screen.ts",
  ),
);
