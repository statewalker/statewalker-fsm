// Stand-ins for Lane's agent states: the release follows the release mechanics the lane was given.
type Call = { prompt: string };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function VersionPr(call: Call) {
  const merged = (input(call.prompt, "mergedIssues") as string[] | undefined) ?? [];
  const repo = input(call.prompt, "repo") as string;
  if (!merged.length) return { outputs: { releaseState: "none" }, summary: "nothing to release" };
  const release = input(call.prompt, "release") ?? {};
  return {
    outputs: { releaseState: "opened", versionPr: `${repo}#90`, headSha: "ver-sha-1", newPackages: release.newPackages ?? [] },
    summary: "version PR green",
  };
}

export async function Publish(call: Call) {
  const release = input(call.prompt, "release") ?? {};
  const repo = input(call.prompt, "repo") as string;
  const pkg = `@${repo.replace("/", "/")}`;
  if (release.trustedPublisher === false)
    return { outputs: { publish: "trust404", failedPackages: [pkg, `${pkg}-ui`] }, summary: "publish 404" };
  return { outputs: { publish: "released", versions: [`${pkg}@1.1.0`] }, summary: "released" };
}

export async function HoldRelease(call: Call) {
  const reason = input(call.prompt, "holdReason") as string | undefined;
  const repo = input(call.prompt, "repo") as string;
  const pkgs = (input(call.prompt, "newPackages") as string[] | undefined) ?? [];
  const failed = (input(call.prompt, "failedPackages") as string[] | undefined) ?? [];
  const comment =
    reason === "firstPublish"
      ? pkgs.map((p) => `Waiting on human: first publish of ${p}: run npm publish --access public once, then add the npm trusted publisher for ${repo}.`).join("\n")
      : reason === "trust404"
        ? `Waiting on human: ${failed.map((p) => `npm trust github ${p} --repo ${repo} --file release.yml`).join("; ")}; then re-run the failed publish job.`
        : reason === "gate"
          ? `Waiting on human: the gate held the version pull request of ${repo}; see the gate record.`
          : `Waiting on human: a release step of ${repo} failed; check the version pull request and the publish job.`;
  return { outputs: { holdComment: comment }, summary: "held" };
}
