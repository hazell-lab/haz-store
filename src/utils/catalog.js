export function getProductById(products, id) {
  return products.find((product) => product.id === id);
}

export function getProductsInCategory(products, categoryName) {
  return products.filter((product) => product.category === categoryName);
}

export function getFeatured(products, limit) {
  return products.filter((product) => product.featured).slice(0, limit);
}

// biggest discounts first
export function getDeals(products, limit) {
  return products
    .filter((product) => product.discount > 0)
    .sort((a, b) => b.discount - a.discount)
    .slice(0, limit);
}

// featured products from different categories, for the hero
export function pickSpotlight(products, limit) {
  const used = [];
  return products
    .filter((product) => {
      if (!product.featured || used.includes(product.category)) {
        return false;
      }
      used.push(product.category);
      return true;
    })
    .slice(0, limit);
}

// "more like this": same category, or featured products when there are too few
// the same category first, then the rest of its department, then featured products, so the row is always full.
// the title names the widest group the row actually comes from
export function getRelated(products, product, limit, departments = []) {
  const department = departments.find((item) => item.categories.includes(product.category));
  const inDepartment = (item) => Boolean(department) && department.categories.includes(item.category);
  const others = products.filter((item) => item.id !== product.id);
  const picked = [];
  const take = (list) => list.forEach((item) => picked.length < limit && !picked.includes(item) && picked.push(item));
  take(others.filter((item) => item.category === product.category));
  take(others.filter(inDepartment));
  take(others.filter((item) => item.featured));
  take(others);

  let title = "You might also like";
  if (picked.every((item) => item.category === product.category)) {
    title = "More in " + product.category;
  } else if (department && picked.every(inDepartment)) {
    title = "More in " + department.name;
  }
  return { title, items: picked };
}

// products picked by id, in the given order (ids that no longer exist are skipped)
export function getProductsByIds(products, ids) {
  return ids.map((id) => getProductById(products, id)).filter(Boolean);
}
