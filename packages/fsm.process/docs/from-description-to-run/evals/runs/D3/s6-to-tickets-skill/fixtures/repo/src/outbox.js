const messages = [];
export const outbox = { add: (m) => messages.push(m), all: () => messages };
