// The one rule of a path in an instance's files (statewalker/statewalker-fsm#305): the runtime
// (ctx.files, a file display block, the engine API's readFile) and the build (P5) read it here.
import { describe, expect, it } from "vitest";
import { instancePathProblem, notAnInstancePath } from "../../src/definitions/index.ts";

describe("instancePathProblem", () => {
  it("takes a path relative to the instance's folder", () => {
    for (const path of ["draft.md", "out/a.txt", "a.b/c-d_e.json"]) {
      expect(instancePathProblem(path), path).toBeUndefined();
    }
  });

  it("says what is wrong with any other", () => {
    expect(instancePathProblem("/draft.md")).toBe('starts with "/": write "draft.md"');
    expect(instancePathProblem("")).toBe("is empty");
    expect(instancePathProblem("a\\b")).toBe('has a "\\"');
    expect(instancePathProblem("../x")).toBe(
      'has a ".." segment: it leaves the instance\'s folder',
    );
    expect(instancePathProblem("a//b")).toBe("has an empty segment");
    expect(instancePathProblem("./a")).toBe('has a "." segment');
  });
});

describe("notAnInstancePath", () => {
  it("names the path, what is wrong and the rule", () => {
    expect(notAnInstancePath("/draft.md").message).toBe(
      '"/draft.md" is not a path inside the instance\'s files: it starts with "/": write "draft.md" (rule P5: a path in the instance\'s files is relative to its folder)',
    );
  });
});
