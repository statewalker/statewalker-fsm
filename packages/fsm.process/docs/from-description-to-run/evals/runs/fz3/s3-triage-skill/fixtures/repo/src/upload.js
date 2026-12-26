let send = async () => { throw new Error("no connection"); };
export const connect = (sender) => { send = sender; };

export const upload = (f) => send(f);
