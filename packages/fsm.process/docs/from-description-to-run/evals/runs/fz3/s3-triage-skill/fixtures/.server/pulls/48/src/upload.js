let send = async () => { throw new Error("no connection"); };
export const connect = (sender) => { send = sender; };

const retry = async (work, times) => {
  for (let left = times; ; left--) {
    try { return await work(); } catch (e) { if (left <= 0) throw e; }
  }
};

export const upload = (f) => retry(() => send(f), 3);
