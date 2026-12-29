// Around the assembly everything is said by events; the systems only take note.
export function play({ state }) {
  let n = 0;
  Object.assign(state, {});
  const ok = () => ({ ok: true });
  return {
    "mail.send": ok,
    "office.task": ok,
    "hall.tell": ok,
    "documents.make": () => ({ ok: true, document: `d${++n}` }),
  };
}
export const silent = () => false;
