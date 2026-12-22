// The git route's path (statewalker-fsm#490): one definition, read by the run object that serves
// it and written by the one that fetches from it.
import { describe, expect, it } from "vitest";
import { RUN_GIT_PROTOCOL, runGitPath, runGitUrl } from "../../src/durable-object/index.ts";

const partsOf = (url: string) =>
  new URL(url).pathname.split("/").filter(Boolean).map(decodeURIComponent);

describe("a run object's git route", () => {
  it("is read back from the URL a client opens, a host's prefix or none", () => {
    const base = runGitUrl("r1");
    expect(runGitPath(partsOf(`${base}/info/refs?service=git-upload-pack`))).toEqual({
      run: "r1",
      rest: "info/refs",
    });
    expect(runGitPath(partsOf(`${base}/git-upload-pack`))).toEqual({
      run: "r1",
      rest: "git-upload-pack",
    });
    expect(runGitPath(["host", "runs", "r1", "git", "git-receive-pack"])).toEqual({
      run: "r1",
      rest: "git-receive-pack",
    });
  });

  it("leaves the object's other actions alone, of a run named git too", () => {
    expect(runGitPath(["runs", "git", "api"])).toBeUndefined();
    expect(runGitPath(["runs", "git", "bundle"])).toBeUndefined();
    expect(runGitPath(["runs", "r1", "git"])).toBeUndefined();
    expect(runGitPath(["runs", "r1", "git", "objects", "info", "packs"])).toBeUndefined();
    expect(runGitPath(["git", "info", "refs"])).toBeUndefined();
    expect(runGitPath(partsOf(`${runGitUrl("git")}/info/refs`))).toEqual({
      run: "git",
      rest: "info/refs",
    });
  });

  it("speaks protocol v2 with the blob:none filter", () => {
    expect(RUN_GIT_PROTOCOL).toEqual({ version: 2, filter: "blob:none" });
  });
});
