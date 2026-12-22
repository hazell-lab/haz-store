-- what is left of each product. a product without a row still has its catalog stock.
-- the check is what stops two people buying the last one: the second order fails as a whole
CREATE TABLE stock (
  product_id INTEGER PRIMARY KEY,
  quantity INTEGER NOT NULL CHECK (quantity >= 0)
);

-- demo orders, money in cents. no name, email or address: they are never sent here
CREATE TABLE orders (
  number TEXT PRIMARY KEY,
  -- made by the browser, so sending the same order twice cannot place it twice
  request_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  payment TEXT NOT NULL,
  promo_code TEXT,
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL,
  shipping INTEGER NOT NULL,
  total INTEGER NOT NULL
);

CREATE INDEX orders_created_at ON orders (created_at);

CREATE TABLE order_items (
  order_number TEXT NOT NULL REFERENCES orders (number) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  colour TEXT,
  option TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL,
  PRIMARY KEY (order_number, position)
);
