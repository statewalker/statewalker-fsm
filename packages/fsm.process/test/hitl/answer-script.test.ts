// The scripted answer file: its codec, and which step answers which open request.
import { describe, expect, it } from "vitest";
import {
  AnswerScriptError,
  answerScriptPlayer,
  decodeAnswerScript,
  encodeAnswerScript,
} from "../../src/hitl/index.ts";

const open = (instance: string, state: string, key: string, visit = 1) => ({
  instance,
  state,
  key,
  surface: `${instance}/${state}/${visit}/${key}`,
});

describe("the answer script codec", () => {
  it("reads answers and declines, and writes them back", () => {
    const text = JSON.stringify({
      answers: [
        { request: "details", value: { title: "Taxi", amount: 12 } },
        { request: "root/Review/ok", decline: "not mine" },
      ],
    });
    const script = decodeAnswerScript(text);
    expect(script.answers).toEqual([
      { request: "details", value: { title: "Taxi", amount: 12 } },
      { request: "root/Review/ok", decline: "not mine" },
    ]);
    expect(decodeAnswerScript(encodeAnswerScript(script))).toEqual(script);
  });

  it("keeps a step's note, which is for the reader only", () => {
    const script = decodeAnswerScript(
      '{"answers":[{"request":"ok","value":{"decision":"approve"},"note":"the reviewer approves"}]}',
    );
    expect(script.answers[0]).toMatchObject({ note: "the reviewer approves" });
  });

  it.each([
    ["not JSON", "{", /not JSON/],
    ["not an object", "[]", /must be an object/],
    ["no answers", "{}", /"answers" must be a list/],
    ["a step without its request", '{"answers":[{"value":{}}]}', /answers\[0\].*"request"/],
    ["a step with neither value nor decline", '{"answers":[{"request":"a"}]}', /answers\[0\]/],
    [
      "a step with both value and decline",
      '{"answers":[{"request":"a","value":{},"decline":"x"}]}',
      /answers\[0\]/,
    ],
    ["a value that is not an object", '{"answers":[{"request":"a","value":3}]}', /answers\[0\]/],
  ])("refuses %s", (_, text, message) => {
    expect(() => decodeAnswerScript(text)).toThrow(AnswerScriptError);
    expect(() => decodeAnswerScript(text)).toThrow(message);
  });
});

describe("playing an answer script", () => {
  it("answers an open request with the first unused step naming its key", () => {
    const player = answerScriptPlayer(
      decodeAnswerScript(
        JSON.stringify({
          answers: [
            { request: "details", value: { title: "Taxi" } },
            { request: "ok", value: { decision: "reject" } },
            { request: "details", value: { title: "Bus" } },
            { request: "ok", value: { decision: "approve" } },
          ],
        }),
      ),
    );
    const first = player.next([open("root", "Collect", "details")]);
    expect(first).toMatchObject({
      request: { key: "details" },
      write: { action: "accept", value: { title: "Taxi" } },
      step: 0,
    });
    // the same request is not answered twice while it stays open
    expect(player.next([open("root", "Collect", "details")])).toBeUndefined();
    expect(player.next([open("root", "Review", "ok")])).toMatchObject({
      write: { action: "accept", value: { decision: "reject" } },
      step: 1,
    });
    // a rework loop opens `details` again, in a later visit: the next step for it
    expect(player.next([open("root", "Collect", "details", 2)])).toMatchObject({
      write: { action: "accept", value: { title: "Bus" } },
      step: 2,
    });
    expect(player.next([open("root", "Review", "ok", 2)])).toMatchObject({ step: 3 });
    expect(player.remaining()).toEqual([]);
  });

  it("names a request by its address or its surface id, and plays declines", () => {
    const player = answerScriptPlayer({
      answers: [
        { request: "root.2/Review/ok", decline: "not mine" },
        { request: "root.1/Review/1/ok", value: { decision: "approve" } },
      ],
    });
    const requests = [open("root.1", "Review", "ok"), open("root.2", "Review", "ok")];
    const a = player.next(requests);
    expect(a).toMatchObject({ request: { instance: "root.1" }, step: 1 });
    const b = player.next(requests);
    expect(b).toMatchObject({
      request: { instance: "root.2" },
      write: { action: "decline", reason: "not mine" },
      step: 0,
    });
  });

  it("answers concurrent requests of one key in whatever order they open", () => {
    const player = answerScriptPlayer({
      answers: [
        { request: "ok", value: { decision: "approve" } },
        { request: "ok", value: { decision: "reject" } },
      ],
    });
    const requests = [open("root.2", "Review", "ok"), open("root.1", "Review", "ok")];
    expect(player.next(requests)).toMatchObject({ request: { instance: "root.2" }, step: 0 });
    expect(player.next(requests)).toMatchObject({ request: { instance: "root.1" }, step: 1 });
    expect(player.next(requests)).toBeUndefined();
  });

  it("leaves a request no step names to someone else, and tells what is left", () => {
    const player = answerScriptPlayer({ answers: [{ request: "ok", value: {} }] });
    expect(player.next([open("root", "Collect", "details")])).toBeUndefined();
    expect(player.remaining()).toEqual([{ request: "ok", value: {} }]);
  });
});
