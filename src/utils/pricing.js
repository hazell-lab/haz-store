// prices are whole ringgit in the catalog; a discount (none in the current catalog) is a percentage

function applyDiscount(price, discount) {
  return Math.round(price * (100 - discount)) / 100;
}

// the configuration a label points at, or undefined
export function findOption(product, label) {
  return product.options?.find((option) => option.label === label);
}

// price of one unit of a configuration (the "from" price when none is chosen)
export function getUnitPrice(product, optionLabel = null) {
  const option = findOption(product, optionLabel);
  return applyDiscount(option ? option.price : product.price, product.discount);
}

// lowest price after discount
export function getSalePrice(product) {
  return getUnitPrice(product);
}

// "from" only when the configurations cost different amounts
export function hasPriceRange(product) {
  return new Set((product.options || []).map((option) => option.price)).size > 1;
}

// stock message and its style (stock levels are demo data)
export function getStockInfo(product) {
  if (product.stock === 0) {
    return { text: "Out of stock", tone: "out" };
  }
  if (product.stock <= 5) {
    return { text: "Only " + product.stock + " left", tone: "low" };
  }
  return { text: "In stock", tone: "ok" };
}
