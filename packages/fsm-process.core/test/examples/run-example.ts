// Runs an example process of `examples/processes` to its end on any runtime's scenario host: the
// library built with the host's bundler, the run started as the scenario user, and each open
// request answered from the example's scripted answers (`examples/answers.json`) through the
// A2UI profile, as a person's client would. Node, the browser and workerd call it alike.

import { type ExampleSpec, exampleFile } from "../../examples/catalog.ts";
import { type ScenarioHost, setup, user } from "../../src/conformance/index.ts";
import type { InstanceEnd } from "../../src/core/index.ts";
import {
  answerScriptPlayer,
  decodeAnswerScript,
  REQUEST_PATHS,
  surfaceIdOf,
} from "../../src/hitl/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

export type ExampleOutcome = {
  end: InstanceEnd;
  /** The steps of the script, by index, in the order they answered. */
  answered: number[];
  /** The steps the run never asked for. */
  unused: number;
  /** The root instance's variables at its end. */
  variables: Record<string, unknown>;
};

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

/** Runs `spec`'s process from `files` (a library, with the example's own files) to its end. */
export async function runExample(
  host: ScenarioHost,
  files: Record<string, string>,
  spec: ExampleSpec,
  { timeoutMs = 30_000 } = {},
): Promise<ExampleOutcome> {
  const script = decodeAnswerScript(files[exampleFile(spec.name, "answers")]);
  const s = await setup(host, files, { views: true });
  const views = s.views;
  if (!views) throw new Error("the example's setup has no state views");
  const hash = s.hashes.get(spec.name);
  if (!hash) throw new Error(`no process ${spec.name} in the library`);
  const run = await s.engine.start({
    process: hash,
    actor: user,
    runId: "r1",
    ...(spec.parameters ? { parameters: spec.parameters } : {}),
  });
  let end: InstanceEnd | undefined;
  run.finished.then((e) => {
    end = e;
  });

  const { port1, port2 } = new MessageChannel();
  const client = new ClientStub(`${user.id}-client`);
  const stop = await views.connect(run.id, user, port1);
  client.connect(port2);
  const player = answerScriptPlayer(script);
  const answered: number[] = [];
  const deadline = Date.now() + timeoutMs;
  try {
    while (!end) {
      if (Date.now() > deadline) {
        throw new Error(`${spec.name} did not end within ${timeoutMs} ms; answered ${answered}`);
      }
      const open = (s.engine.data(run.id)?.list() ?? []).flatMap(({ instance, record }) =>
        record.type === "request" && record.request.status === "open"
          ? [
              {
                instance,
                state: record.state,
                key: record.key,
                surface: surfaceIdOf(instance, record),
              },
            ]
          : [],
      );
      const next = player.next(open);
      if (!next) {
        await tick();
        continue;
      }
      // A write needs the surface's version as its base: wait until the client has it.
      while (client.version(next.request.surface) === undefined) await tick();
      const outcome = await client.write(next.request.surface, REQUEST_PATHS.answer, next.write);
      if (!outcome.accepted) {
        throw new Error(`${spec.name}: answers[${next.step}] refused: ${JSON.stringify(outcome)}`);
      }
      answered.push(next.step);
    }
  } finally {
    stop();
    client.close();
    port1.close();
    port2.close();
  }
  const state = await s.history.restore(run.id);
  return {
    end,
    answered,
    unused: player.remaining().length,
    variables: state.instances.find((i) => i.instance === "root")?.variables ?? {},
  };
}
