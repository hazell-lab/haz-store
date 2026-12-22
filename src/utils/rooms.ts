import type { CSSProperties } from "react";
import type { Colour } from "../types.ts";

// the room: every colourway names the wall colour it is shown against (products.json, "room").
// this file decides what can be written on that wall and how large the name behind the product can be

const HEX = /^#[0-9a-f]{6}$/i;
export const DEFAULT_ROOM = "#a9aba6";

export const isRoom = (value: unknown): value is string => typeof value === "string" && HEX.test(value);

// wcag relative luminance of a #rrggbb colour
export function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

// the big name takes the opposite tone of the product in front of it: white behind dark products, graphite behind pale ones
export function roomInk(colour: Partial<Colour> | null | undefined): "dark" | "light" {
  const swatch = colour?.swatch;
  return swatch && HEX.test(swatch) && luminance(swatch) > 0.4 ? "dark" : "light";
}

// css custom properties for an element that stands in this colour's room
export function roomStyle(colour: Partial<Colour> | null | undefined): CSSProperties & Record<"--room" | "--room-word", string> {
  return {
    "--room": colour?.room ?? DEFAULT_ROOM,
    "--room-word": roomInk(colour) === "light" ? "#ffffff" : "#161616",
  };
}

// rough width of a word in em, by letter shape, so a name can be set to fill the wall without measuring it first
const letterWidth = (letter: string) => {
  if (/[MW]/.test(letter)) return 0.84;
  if (/[mw]/.test(letter)) return 0.8;
  if (/[iIjl.,'()\-1]/.test(letter)) return 0.33;
  if (/[frt ]/.test(letter)) return 0.31;
  if (/[A-Z]/.test(letter)) return 0.65;
  if (/\d/.test(letter)) return 0.6;
  return 0.55;
};
export const wordWidth = (text: string) => [...text].reduce((sum, letter) => sum + letterWidth(letter), 0);

// a product name as it is hung on the wall: at most two lines of words, and the size or chip note set small beside them
// "MacBook Air 13-inch (M5)" gives lines ["MacBook", "Air"] and note "13-inch (M5)"
export function wallName(name: string) {
  const parts = name.match(/^(.*?)(?:\s+(\d[\w.]*-inch.*|\([A-Z]\w*\d*\)|\(\d{4}\)))?$/);
  const main = parts?.[1] ?? name;
  const note = parts?.[2] ?? "";
  const words = main.split(" ");
  let lines = [main];
  for (let cut = 1; cut < words.length; cut += 1) {
    const split = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
    if (lines.length === 1 || widest(split) < widest(lines)) lines = split;
  }
  return { lines, note, wide: wordWidth(main), narrow: widest(lines) };
}

function widest(lines: string[]) {
  return Math.max(...lines.map(wordWidth));
}
