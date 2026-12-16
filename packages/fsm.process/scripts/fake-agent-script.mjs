// The fake agent's script file (an example's `examples/agent.json`, FSM_FAKE_AGENT_SCRIPT for
// scripts/fake-agent.mjs), read and written only here:
//
//   { "calls": [ { "match": "<text the prompt contains>", "steps": [ <fake-agent steps> ] } ] }
//
// A call is played when the prompt contains its `match`; the first such call wins.

/**
 * @typedef {{ match: string, steps: Record<string, unknown>[] }} FakeCall
 * @typedef {{ calls: FakeCall[] }} FakeAgentScript
 */

/**
 * Reads a script; throws saying what is wrong.
 * @param {string} text
 * @returns {FakeAgentScript}
 */
export function decodeFakeAgentScript(text) {
  const value = JSON.parse(text);
  if (!value || typeof value !== "object" || !Array.isArray(value.calls)) {
    throw new Error('a fake agent script is {"calls": [{"match", "steps"}]}');
  }
  for (const [i, call] of value.calls.entries()) {
    if (typeof call?.match !== "string" || !Array.isArray(call.steps)) {
      throw new Error(`calls[${i}] needs "match" (text) and "steps" (a list)`);
    }
  }
  return value;
}

/**
 * Writes a script.
 * @param {FakeAgentScript} script
 * @returns {string}
 */
export function encodeFakeAgentScript(script) {
  return `${JSON.stringify(decodeFakeAgentScript(JSON.stringify(script)), null, 2)}\n`;
}

/**
 * The call a prompt plays: the first whose `match` it contains.
 * @param {FakeAgentScript} script
 * @param {string} prompt
 * @returns {FakeCall | undefined}
 */
export const callFor = (script, prompt) => script.calls.find((c) => prompt.includes(c.match));
