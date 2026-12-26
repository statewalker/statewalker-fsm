// The filter of the order list. It lives in the page: a reload starts without one.
let current = {};

export const setFilter = (conditions) => { current = { ...conditions }; };
export const applyFilter = (orders) => orders.filter((o) => Object.entries(current).every(([field, value]) => o[field] === value));
