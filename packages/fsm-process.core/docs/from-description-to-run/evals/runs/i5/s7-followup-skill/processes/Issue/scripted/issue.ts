// Stand-ins for Issue's agent states; they decide from the issue as the lane reads it.
type Call = { prompt: string };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
type Issue = { ref: string; number: number; title: string; body: string; risk: string; locked?: boolean };

export async function Work(call: Call) {
  const issue = input(call.prompt, "issue") as Issue;
  if (/production credentials/i.test(issue.body)) throw new Error(`${issue.ref}: reproducing needs production credentials`);
  const repo = issue.ref.split("#")[0];
  return {
    outputs: { pr: `${repo}#${100 + issue.number}`, headSha: `sha-${issue.number}-1`, risk: issue.risk || "none", filedIssues: [] },
    summary: "pull request green",
  };
}

export async function Merge(call: Call) {
  const sha = input(call.prompt, "mergeSha") as string;
  return { outputs: { mergeCommit: `merge-of-${sha}` }, summary: "merged" };
}

export async function Waiting(call: Call) {
  const issue = input(call.prompt, "issue") as Issue;
  if (issue.locked) throw new Error(`${issue.ref} is locked: cannot comment`);
  const record = input(call.prompt, "gateRecord") as { decision?: string; reason?: string; passes?: number } | undefined;
  const steps = record
    ? `Waiting on human: 1. Review the open critical finding on the pull request (${record.reason ?? record.decision}, after ${record.passes} passes). 2. Decide to fix or accept the risk.`
    : `Waiting on human: 1. Reproduce ${issue.ref} with the credentials only a human has. 2. Attach the trace to the issue.`;
  return { outputs: { waitingSteps: steps }, summary: "waiting on human" };
}
