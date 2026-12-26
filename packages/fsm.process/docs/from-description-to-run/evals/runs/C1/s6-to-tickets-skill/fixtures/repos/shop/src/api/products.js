export const listProducts = (db) => db.all("SELECT id, name, cost FROM product");
export const productById = (db, id) => db.get("SELECT id, name, cost FROM product WHERE id = ?", id);
