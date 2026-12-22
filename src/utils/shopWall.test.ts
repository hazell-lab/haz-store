import { describe, expect, it } from "vitest";
import { DEPARTMENTS } from "../config.ts";
import { catalog } from "../test/renderApp.tsx";
import { DEFAULT_ROOM } from "./rooms.ts";
import { getShopWall } from "./shopWall.ts";

const { products } = catalog;
const audio = DEPARTMENTS[0];

describe("shop wall", () => {
  it("shows the whole shop with one product from each department", () => {
    const wall = getShopWall([], products);
    expect(wall).toMatchObject({ title: "The shop", room: DEFAULT_ROOM });
    expect(wall.shelf.map((product) => product.id)).toEqual([3, 9, 11, 20]);
  });

  it("becomes the department's wall when only its categories are chosen", () => {
    const wall = getShopWall(audio.categories, products);
    expect(wall).toMatchObject({ title: "Audio", room: audio.room });
    expect(wall.text).toBe("6 products from Apple, Sony, Nothing, Samsung and JBL.");
  });

  it("names a single category and only stands its own products there", () => {
    const wall = getShopWall(["Speakers"], products);
    expect(wall).toMatchObject({ title: "Speakers", room: audio.room, text: "1 product from JBL." });
    expect(wall.shelf.every((product) => product.category === "Speakers")).toBe(true);
    // its photo has a solid backdrop, so it is left off the wall
    expect(getShopWall(["Smartphones"], products).shelf.map((product) => product.id)).not.toContain(12);
  });

  it("goes back to the whole shop when the choice spans departments", () => {
    expect(getShopWall(["Mice", "Laptops"], products).title).toBe("The shop");
  });

  it("knows its name and colour before the catalog has loaded", () => {
    expect(getShopWall(audio.categories, [])).toEqual({ title: "Audio", room: audio.room, text: "", shelf: [] });
  });
});
