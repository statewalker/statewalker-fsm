// Finds a product by scanning the whole list; the product page asks the API for one.
export const findProduct = (products, id) => products.find((p) => p.id === id);
export const row = (p) => `<li>${p.name}: ${p.cost}</li>`;
