import { describe, expect, it } from "vitest";
import catalogJson from "../../public/data/products.json";
import { COLLECTIONS, DEPARTMENTS } from "../config.js";
import { contrast, DEFAULT_ROOM, isRoom, roomInk, roomStyle, wallName } from "./rooms.js";

const GRAPHITE = "#161616";
const colours = catalogJson.products.flatMap((product) => product.colours.map((colour) => ({ product, colour })));

describe("rooms", () => {
  it("gives every colourway a room that graphite text can be read on", () => {
    for (const { product, colour } of colours) {
      const label = product.name + " " + colour.name;
      expect(isRoom(colour.room), label).toBe(true);
      expect(contrast(colour.room, GRAPHITE), label).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps the large name readable on every room", () => {
    for (const { product, colour } of colours) {
      const word = roomStyle(colour)["--room-word"];
      expect(contrast(colour.room, word), product.name + " " + colour.name).toBeGreaterThanOrEqual(3);
    }
  });

  it("keeps department and collection walls readable too", () => {
    for (const { room } of [...DEPARTMENTS, ...COLLECTIONS]) {
      expect(contrast(room, GRAPHITE), room).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("sets the name in the opposite tone of the product", () => {
    expect(roomInk({ swatch: "#1f1f21" })).toBe("light");
    expect(roomInk({ swatch: "#f2f2f0" })).toBe("dark");
  });

  it("falls back to a neutral room", () => {
    expect(roomStyle(undefined)["--room"]).toBe(DEFAULT_ROOM);
    expect(isRoom("red")).toBe(false);
  });
});

describe("wallName", () => {
  it("splits a name into two balanced lines", () => {
    expect(wallName("AirPods Max 2").lines).toEqual(["AirPods", "Max 2"]);
    expect(wallName("WH-1000XM6").lines).toEqual(["WH-1000XM6"]);
  });

  it("sets the size, chip or year apart, but not a number that is part of the name", () => {
    expect(wallName("MacBook Air 13-inch (M5)")).toMatchObject({ lines: ["MacBook", "Air"], note: "13-inch (M5)" });
    expect(wallName("ROG Zephyrus G16 (2026)").note).toBe("(2026)");
    expect(wallName("Headphone (1)").note).toBe("");
  });
});
