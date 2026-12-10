// a second angle for the products where shape or thickness matters: laptops closed, keyboards and mice
// from the side, the vertical mouse from the front and the watch from the side.
// colours match the studio views in products.mjs. each entry returns { defs, body, label, alt }
import { INK, lin, rect, shadow } from "./kit.mjs";

// ---------- laptops: closed, from above and to the side ----------

function laptopClosed({ lid, lidDark, base, width, thickness, vents = false }) {
  const depth = 300;
  const skew = 110;
  const x0 = 600 - (width + skew) / 2;
  const yBack = 600 - (depth + thickness) / 2;
  const yFront = yBack + depth;
  const A = [x0, yFront];
  const B = [x0 + width, yFront];
  const C = [x0 + width + skew, yBack];
  const D = [x0 + skew, yBack];
  const pt = (p, dy = 0) => `${p[0]} ${p[1] + dy}`;
  const lidLine = Math.max(6, thickness * 0.42);
  const defs = [
    lin("ctop", 100, [
      [0, lid],
      [1, lidDark],
    ]),
    lin("cedge", 0, [
      [0, base],
      [1, lidDark],
    ]),
  ].join("");
  const ventSlots = vents
    ? Array.from({ length: 9 }, (_, i) => {
        const t = 0.25 + i * 0.06;
        const x = B[0] + (C[0] - B[0]) * t;
        const y = B[1] + (C[1] - B[1]) * t + thickness * 0.55;
        return `<rect x="${x - 4}" y="${y - 3}" width="9" height="6" rx="2" fill="${INK}" opacity="0.55"/>`;
      }).join("")
    : "";
  const body = `
    ${shadow(600 + skew * 0.1, yFront + thickness + 20, width * 0.6, 34, 0.22)}
    <!-- front and right edges: the lid sits on the base, split by a thin seam -->
    <path d="M${pt(A)} L ${pt(B)} L ${pt(C)} L ${pt(C, thickness)} L ${pt(B, thickness)} L ${pt(A, thickness)} Z" fill="url(#cedge)" stroke="url(#cedge)" stroke-width="16" stroke-linejoin="round"/>
    <path d="M${pt(A, lidLine)} L ${pt(B, lidLine)} L ${pt(C, lidLine)}" fill="none" stroke="${INK}" stroke-width="2" opacity="0.35"/>
    ${ventSlots}
    <!-- lid -->
    <path d="M${pt(A)} L ${pt(B)} L ${pt(C)} L ${pt(D)} Z" fill="url(#ctop)" stroke="url(#ctop)" stroke-width="16" stroke-linejoin="round"/>
    <!-- light across the lid and a notch to lift it open -->
    <path d="M${D[0] + 40} ${yBack + 26} L ${C[0] - 60} ${yBack + 26}" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.28"/>
    <rect x="${(A[0] + B[0]) / 2 - 50}" y="${yFront + 2}" width="100" height="6" rx="3" fill="${INK}" opacity="0.28"/>`;
  return { defs, body };
}

// ---------- keyboards: side profile, front on the left ----------

function keyboardSide({ caseFill, caseEdge, skirt, top, front, back, cap, rows = 6, unit = 96 }) {
  const length = rows * unit + 70;
  const x0 = 600 - length / 2;
  const floor = 640;
  // the top of the case rises from the front edge to the back edge: the typing angle
  const topAt = (x) => floor - front - ((back - front) * (x - x0)) / length;
  const caps = Array.from({ length: rows }, (_, i) => {
    const left = x0 + 35 + i * unit + unit * 0.03;
    const right = left + unit * 0.94;
    const baseL = topAt(left);
    const baseR = topAt(right);
    // sculpted rows: the middle rows sit a little lower, like a real keycap profile
    const height = cap * (1 + Math.abs(i - rows / 2 + 0.5) * 0.05);
    const inset = unit * 0.07;
    return `<path d="M${left} ${baseL} L ${right} ${baseR} L ${right - inset} ${baseR - height} L ${left + inset} ${baseL - height + 4} Z" fill="${skirt}" stroke="${skirt}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M${left + inset} ${baseL - height + 4} L ${right - inset} ${baseR - height}" stroke="${top}" stroke-width="7" stroke-linecap="round"/>`;
  }).join("");
  const body = `
    ${shadow(600, floor + 14, length * 0.52, 18, 0.2)}
    <!-- case, thin at the front and taller at the back -->
    <path d="M${x0} ${floor} L ${x0 + length} ${floor} L ${x0 + length} ${topAt(x0 + length)} L ${x0} ${topAt(x0)} Z" fill="${caseFill}" stroke="${caseFill}" stroke-width="14" stroke-linejoin="round"/>
    <path d="M${x0} ${floor - 4} L ${x0 + length} ${floor - 4}" stroke="${caseEdge}" stroke-width="8" stroke-linecap="round"/>
    ${rect(x0 + 30, floor - 2, 60, 10, 5, INK, 'opacity="0.6"')}
    ${rect(x0 + length - 90, floor - 2, 60, 10, 5, INK, 'opacity="0.6"')}
    ${caps}`;
  return { defs: "", body };
}

// ---------- mice ----------

function mouseSide({ shell, shellDark, wheel, height, hump, thumbButtons = false }) {
  const length = 560;
  const x0 = 600 - length / 2;
  const floor = 680;
  const peak = x0 + length * hump;
  const defs = [
    lin("sshell", 90, [
      [0, shell],
      [1, shellDark],
    ]),
  ].join("");
  // rear on the left, front on the right
  const shape = `M${x0 + 20} ${floor} C ${x0 - 10} ${floor - height * 0.6}, ${peak - 160} ${floor - height}, ${peak} ${floor - height}
    C ${peak + 150} ${floor - height}, ${x0 + length} ${floor - height * 0.55}, ${x0 + length} ${floor - 30} L ${x0 + length - 10} ${floor} Z`;
  const body = `
    ${shadow(600, floor + 10, length * 0.5, 18, 0.22)}
    <!-- the wheel sits inside the shell, only its top shows -->
    <circle cx="${x0 + length * 0.66}" cy="${floor - height * 0.8}" r="24" fill="${wheel}"/>
    <path d="${shape}" fill="url(#sshell)"/>
    <!-- button split, glide feet and side buttons -->
    <path d="M${x0 + length * 0.62} ${floor - height * 0.93} C ${x0 + length * 0.7} ${floor - height * 0.7}, ${x0 + length * 0.8} ${floor - height * 0.5}, ${x0 + length - 6} ${floor - height * 0.42}" fill="none" stroke="${shellDark}" stroke-width="4" opacity="0.8"/>
    ${rect(x0 + 50, floor - 6, length - 110, 10, 5, INK, 'opacity="0.55"')}
    ${
      thumbButtons
        ? `${rect(x0 + length * 0.42, floor - height * 0.56, 70, 22, 11, wheel)}${rect(x0 + length * 0.56, floor - height * 0.56, 70, 22, 11, wheel)}`
        : ""
    }`;
  return { defs, body };
}

function verticalMouseFront() {
  const defs = [
    lin("vfront", 0, [
      [0, "#5B6370"],
      [1, "#2C313A"],
    ]),
  ].join("");
  const body = `
    ${shadow(600, 880, 230, 24, 0.24)}
    <!-- seen from the front: the body leans over, so the palm faces sideways -->
    <path d="M430 870 C 410 760, 470 520, 640 380 C 700 330, 770 350, 780 420 C 800 560, 760 760, 720 870 Z" fill="url(#vfront)"/>
    <path d="M640 380 C 700 330, 770 350, 780 420" fill="none" stroke="#8C95A3" stroke-width="10" stroke-linecap="round"/>
    <!-- thumb rest flares out at the bottom -->
    <path d="M370 870 C 380 830, 430 812, 520 812 L 520 870 Z" fill="#232831"/>
    <rect x="420" y="862" width="320" height="14" rx="7" fill="${INK}" opacity="0.6"/>
    <!-- thumb buttons on the near side -->
    <rect x="520" y="560" width="28" height="70" rx="14" fill="#8C95A3" transform="rotate(-30 534 595)"/>`;
  return { defs, body };
}

// ---------- watch: side view with the crown facing out ----------

function watchSide() {
  const defs = [
    lin("wside", 90, [
      [0, "#DADDE0"],
      [1, "#8F969E"],
    ]),
    lin("wstrap", 90, [
      [0, "#A9B8C6"],
      [1, "#8496A8"],
    ]),
  ].join("");
  const body = `
    ${shadow(600, 880, 220, 20, 0.18)}
    <!-- the strap closes in a loop under the case, as it would around a wrist, with the buckle at the bottom -->
    <ellipse cx="600" cy="700" rx="200" ry="150" fill="none" stroke="url(#wstrap)" stroke-width="40"/>
    <rect x="560" y="832" width="80" height="34" rx="10" fill="none" stroke="#8F969E" stroke-width="7"/>
    <!-- glass, case and the sensor on the back -->
    <rect x="410" y="492" width="380" height="20" rx="10" fill="#2B3240"/>
    <rect x="400" y="508" width="400" height="100" rx="44" fill="url(#wside)"/>
    <rect x="520" y="600" width="160" height="26" rx="13" fill="#5E656F"/>
    <!-- crown and side button -->
    <rect x="560" y="526" width="80" height="28" rx="10" fill="#B9BEC4"/>
    <rect x="575" y="531" width="50" height="18" rx="6" fill="#9EA4AB"/>
    <rect x="680" y="540" width="60" height="18" rx="9" fill="#9EA4AB"/>`;
  return { defs, body };
}

const keyboardAlt = "Side view of the keyboard, showing the key height and the typing angle";

export const ANGLES = {
  4: () => ({
    ...laptopClosed({ lid: "#D5D9DC", lidDark: "#9EA5AC", base: "#C9CED2", width: 820, thickness: 16 }),
    label: "Closed",
    alt: "The laptop closed, seen from above and to the side",
  }),
  5: () => ({
    ...laptopClosed({ lid: "#4A505B", lidDark: "#22262E", base: "#3A404A", width: 900, thickness: 30, vents: true }),
    label: "Closed",
    alt: "The laptop closed, seen from above and to the side, with the vents along its edge",
  }),
  6: () => ({
    ...laptopClosed({ lid: "#93A3B5", lidDark: "#5F6F82", base: "#8696A8", width: 760, thickness: 26 }),
    label: "Closed",
    alt: "The laptop closed, seen from above and to the side",
  }),
  10: () => ({
    ...keyboardSide({ caseFill: "#2A2F38", caseEdge: "#14181E", skirt: "#363C47", top: "#454C58", front: 34, back: 70, cap: 46 }),
    label: "Side view",
    alt: keyboardAlt,
  }),
  11: () => ({
    ...keyboardSide({ caseFill: "#E4E3DC", caseEdge: "#B9BAB2", skirt: "#C9CBC4", top: "#F1F1EC", front: 32, back: 62, cap: 40 }),
    label: "Side view",
    alt: keyboardAlt,
  }),
  12: () => ({
    ...keyboardSide({ caseFill: "#CDD1D4", caseEdge: "#9CA3A9", skirt: "#F4F4F0", top: "#FBFBF8", front: 16, back: 26, cap: 14 }),
    label: "Side view",
    alt: "Side view of the keyboard, showing the low keys and the slight typing angle",
  }),
  13: () => ({
    ...mouseSide({ shell: "#E7E1D4", shellDark: "#C8C0AE", wheel: "#3A404B", height: 190, hump: 0.42 }),
    label: "Side view",
    alt: "Side view of the mouse, showing its height and the curve under the palm",
  }),
  14: () => ({
    ...mouseSide({ shell: "#3A404B", shellDark: "#1C2028", wheel: "#6A7280", height: 160, hump: 0.48, thumbButtons: true }),
    label: "Side view",
    alt: "Side view of the mouse, with its two thumb buttons",
  }),
  15: () => ({
    ...verticalMouseFront(),
    label: "Front view",
    alt: "The mouse from the front, showing how the grip turns the hand on its side",
  }),
  16: () => ({
    ...watchSide(),
    label: "Side view",
    alt: "Side view of the watch, with the crown and the side button",
  }),
};
