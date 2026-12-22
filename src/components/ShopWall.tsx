import { useCatalog } from "../context/CatalogContext.tsx";
import { wallName } from "../utils/rooms.ts";
import { getShopWall } from "../utils/shopWall.ts";
import { ProductImage } from "./ProductImage.tsx";

// the shop's heading as a wall that repaints for the chosen department.
// it is always the same height, so the filters under it never move
export function ShopWall({ selected }: { selected: string[] }) {
  const { products } = useCatalog();
  const wall = getShopWall(selected, products);

  return (
    <header className="shop-wall" style={{ "--room": wall.room, "--wide": wallName(wall.title).wide }}>
      <div className="container shop-wall-inner">
        <div className="shop-wall-copy" key={wall.title}>
          <h1 className="shop-wall-title" id="shopTitle">
            {wall.title}
          </h1>
          <p className="shop-wall-text">{wall.text}</p>
        </div>
        <div className="shop-wall-shelf" aria-hidden="true">
          {wall.shelf.map((product) => (
            <span className="shop-wall-item" key={product.id}>
              <ProductImage src={product.image} alt="" sizes="(max-width: 768px) 36vw, 250px" eager />
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}
