CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_ref TEXT NOT NULL, total_cents INTEGER NOT NULL, status TEXT NOT NULL, delivered_at TEXT);
CREATE TABLE ledger (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), amount_cents INTEGER NOT NULL, kind TEXT NOT NULL);
