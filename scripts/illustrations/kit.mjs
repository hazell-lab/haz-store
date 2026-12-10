// small helpers for the product drawings: gradients, shadows and the svg wrapper
// every drawing is an orthographic studio view on a transparent 1200 x 1200 canvas

export const INK = "#1B2130";

// a linear gradient, angle in degrees (0 = left to right, 90 = top to bottom)
export function lin(id, angle, stops) {
  const rad = (angle * Math.PI) / 180;
  const x = Math.cos(rad) / 2;
  const y = Math.sin(rad) / 2;
  const coords = `x1="${0.5 - x}" y1="${0.5 - y}" x2="${0.5 + x}" y2="${0.5 + y}"`;
  const body = stops
    .map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`)
    .join("");
  return `<linearGradient id="${id}" ${coords}>${body}</linearGradient>`;
}

export function rad(id, stops, cx = 0.5, cy = 0.5, r = 0.5) {
  const body = stops
    .map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`)
    .join("");
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${body}</radialGradient>`;
}

// two shadows under an object: a wide soft one from the room light and a tight dark one where it
// touches the surface. both are marked so the framing step can leave them out of the object's size
export function shadow(cx, cy, rx, ry, opacity = 0.2) {
  return (
    `<ellipse data-shadow="1" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}" opacity="${opacity}" filter="url(#blur)"/>` +
    `<ellipse data-shadow="1" cx="${cx}" cy="${cy - ry * 0.3}" rx="${rx * 0.78}" ry="${ry * 0.42}" fill="${INK}" opacity="${Math.min(opacity * 1.5, 0.4)}" filter="url(#blur-s)"/>`
  );
}

export const BASE_DEFS = `<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16"/></filter><filter id="blur-s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>`;

export function rect(x, y, w, h, r, fill, extra = "") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
}

// wrap a drawing; viewBox can crop it for a detail view
export function svg({ defs = "", body, viewBox = "0 0 1200 1200", size = [1200, 1200] }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size[0]}" height="${size[1]}"><defs>${BASE_DEFS}${defs}</defs>${body}</svg>\n`;
}

// keyboard rows in key units: each row is a list of widths (negative = gap)
// returns key rectangles placed from (x, y) with a given unit size
export function keyGrid(rows, x, y, unit, gap) {
  const keys = [];
  rows.forEach((row, rowIndex) => {
    let cx = x;
    row.forEach((width) => {
      const w = Math.abs(width) * unit;
      if (width > 0) {
        keys.push({ x: cx + gap / 2, y: y + rowIndex * unit + gap / 2, w: w - gap, h: unit - gap });
      }
      cx += w;
    });
  });
  return keys;
}

// one keycap seen from above: a skirt and a lighter dished top
export function keycap(key, skirt, top, inset = 0.16) {
  const i = Math.min(key.w, key.h) * inset;
  const r = Math.min(key.w, key.h) * 0.14;
  return `${rect(key.x, key.y, key.w, key.h, r, skirt)}${rect(key.x + i * 0.8, key.y + i * 0.5, key.w - i * 1.6, key.h - i * 1.5, r * 0.8, top)}`;
}
