const open = new Set();
export const signIn = (user) => open.add(user);
export const signOut = (user) => user;
export const signedIn = (user) => open.has(user);
