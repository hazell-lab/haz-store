// one drawing per product, matched to its name, description and specs in products.json
// each entry returns { defs, body, detail } where detail is the viewBox of a close-up
import { INK, keyGrid, keycap, lin, rad, rect, shadow } from "./kit.mjs";

// ---------- audio ----------

// over-ear, closed back, no microphone
function overEar({ shell, shellDark, cushion, band, slider, accent }) {
  const defs = [
    lin("shell", 120, [
      [0, shell],
      [1, shellDark],
    ]),
    lin("band", 90, [
      [0, band],
      [1, shellDark],
    ]),
    rad("plate", [
      [0, shell],
      [0.7, shellDark],
      [1, shellDark],
    ]),
  ].join("");
  const body = `
    ${shadow(640, 985, 330, 34, 0.22)}
    <!-- far cup -->
    <ellipse cx="770" cy="700" rx="150" ry="196" fill="${cushion}"/>
    <ellipse cx="785" cy="700" rx="128" ry="176" fill="${shellDark}"/>
    <!-- headband with padding -->
    <path d="M500 520 C 470 170, 860 120, 800 515" fill="none" stroke="url(#band)" stroke-width="58" stroke-linecap="round"/>
    <path d="M520 470 C 505 230, 820 190, 785 470" fill="none" stroke="${cushion}" stroke-width="26" stroke-linecap="round" opacity="0.85"/>
    <!-- sliders -->
    <rect x="482" y="470" width="40" height="120" rx="14" fill="${slider}"/>
    <rect x="780" y="468" width="36" height="110" rx="14" fill="${slider}" opacity="0.8"/>
    <!-- near cup: cushion, shell, outer plate -->
    <ellipse cx="545" cy="725" rx="182" ry="222" fill="${cushion}"/>
    <ellipse cx="520" cy="725" rx="165" ry="205" fill="url(#shell)"/>
    <ellipse cx="514" cy="722" rx="122" ry="160" fill="url(#plate)"/>
    <ellipse cx="514" cy="722" rx="122" ry="160" fill="none" stroke="${shell}" stroke-width="3" opacity="0.6"/>
    <path d="M430 610 C 470 575, 560 575, 600 615" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.18"/>
    <!-- yoke -->
    <path d="M500 585 C 430 600, 400 650, 392 700" fill="none" stroke="${slider}" stroke-width="16" stroke-linecap="round"/>
    <path d="M504 585 C 590 600, 640 650, 650 700" fill="none" stroke="${slider}" stroke-width="16" stroke-linecap="round"/>
    <!-- controls on the lower edge: anc switch, power button and usb-c -->
    <rect x="455" y="918" width="28" height="12" rx="6" fill="${accent}"/>
    <circle cx="512" cy="928" r="7" fill="${shellDark}" stroke="${slider}" stroke-width="3"/>
    <rect x="535" y="921" width="30" height="12" rx="6" fill="${INK}" opacity="0.7"/>`;
  return { defs, body, detail: "300 500 470 460" };
}

function earbuds() {
  const white = "#EEEEEA";
  const shade = "#C9CCC8";
  const defs = [
    lin("case", 90, [
      [0, "#F7F7F3"],
      [1, shade],
    ]),
    lin("lid", 90, [
      [0, "#DADCD7"],
      [1, "#F4F4F0"],
    ]),
    rad(
      "bud",
      [
        [0, "#FFFFFF"],
        [0.6, white],
        [1, "#BFC3BF"],
      ],
      0.4,
      0.35,
      0.65,
    ),
  ].join("");
  const bud = (cx) => `
    <circle cx="${cx}" cy="660" r="82" fill="#3B4250"/>
    <circle cx="${cx}" cy="650" r="74" fill="url(#bud)"/>
    <ellipse cx="${cx - 6}" cy="634" rx="34" ry="26" fill="#A9AEB4"/>
    <ellipse cx="${cx - 6}" cy="630" rx="20" ry="14" fill="#5C6470"/>
    <circle cx="${cx + 38}" cy="690" r="6" fill="#8E949C"/>`;
  const body = `
    ${shadow(600, 930, 300, 30, 0.22)}
    <!-- open lid behind -->
    <rect x="350" y="300" width="500" height="250" rx="125" fill="url(#lid)"/>
    <rect x="378" y="326" width="444" height="196" rx="98" fill="#D3D6D1"/>
    <rect x="590" y="520" width="20" height="40" rx="6" fill="${shade}"/>
    <!-- base -->
    <rect x="330" y="560" width="540" height="360" rx="150" fill="url(#case)"/>
    <rect x="370" y="580" width="460" height="170" rx="85" fill="#D7DAD5"/>
    ${bud(505)}
    ${bud(695)}
    <!-- pairing light and usb-c -->
    <circle cx="600" cy="830" r="8" fill="#6FBF8B"/>
    <rect x="575" y="905" width="50" height="12" rx="6" fill="#9DA19D"/>`;
  return { defs, body, detail: "400 540 400 230" };
}

function gamingHeadset() {
  const body1 = "#2E333D";
  const edge = "#4A5160";
  const defs = [
    lin("gcup", 120, [
      [0, "#454C5A"],
      [1, "#1F232B"],
    ]),
  ].join("");
  const body = `
    ${shadow(620, 990, 340, 34, 0.22)}
    <!-- steel band and suspension strap -->
    <path d="M470 560 C 430 160, 860 120, 820 560" fill="none" stroke="#7D8592" stroke-width="22" stroke-linecap="round"/>
    <path d="M500 520 C 480 270, 810 240, 790 520" fill="none" stroke="#C3C9D1" stroke-width="40" stroke-linecap="round"/>
    <!-- far cup -->
    <path d="M760 520 L 900 560 L 930 760 L 860 880 L 730 860 L 690 640 Z" fill="${body1}"/>
    <!-- near cup: angular shell over a fabric cushion -->
    <path d="M330 560 L 560 520 L 650 700 L 600 910 L 380 930 L 300 760 Z" fill="#3A404B"/>
    <path d="M345 580 L 540 545 L 620 705 L 575 885 L 395 905 L 325 760 Z" fill="url(#gcup)"/>
    <path d="M400 640 L 520 620 L 570 720 L 540 830 L 420 840 L 380 740 Z" fill="none" stroke="${edge}" stroke-width="4"/>
    <circle cx="475" cy="730" r="34" fill="none" stroke="${edge}" stroke-width="4"/>
    <!-- detachable microphone -->
    <path d="M390 870 C 330 960, 420 1010, 560 1000" fill="none" stroke="#2A2F38" stroke-width="20" stroke-linecap="round"/>
    <rect x="550" y="980" width="70" height="40" rx="20" fill="#1C2028"/>
    <circle cx="400" cy="868" r="20" fill="#565E6C"/>
    <!-- volume wheel and 3.5mm socket -->
    <rect x="590" y="770" width="16" height="56" rx="8" fill="#6A7280"/>`;
  return { defs, body, detail: "330 820 340 220" };
}

// ---------- computing ----------

function laptop({ lid, lidDark, deck, screenTop, screenBottom, accentBlob, width = 760, vents = false, thickBezel = false }) {
  const cx = 600;
  const screenH = width * 0.64;
  const x = cx - width / 2;
  const y = 330;
  const bezel = thickBezel ? 34 : 18;
  const defs = [
    lin("lid", 90, [
      [0, lid],
      [1, lidDark],
    ]),
    lin("screen", 120, [
      [0, screenTop],
      [1, screenBottom],
    ]),
    lin("deck", 90, [
      [0, deck],
      [1, lidDark],
    ]),
  ].join("");
  const baseY = y + screenH + 6;
  const keyRows = [0, 1, 2, 3]
    .map((row) => {
      const ry = baseY + 14 + row * 11;
      const inset = 70 + row * 6;
      return `<rect x="${x + inset}" y="${ry}" width="${width - inset * 2}" height="7" rx="3" fill="${INK}" opacity="${0.55 - row * 0.06}"/>`;
    })
    .join("");
  const body = `
    ${shadow(cx, baseY + 110, width * 0.62, 30, 0.22)}
    <!-- lid and display -->
    <rect x="${x}" y="${y}" width="${width}" height="${screenH}" rx="20" fill="url(#lid)"/>
    <rect x="${x + bezel}" y="${y + bezel}" width="${width - bezel * 2}" height="${screenH - bezel * 2 + 4}" rx="8" fill="#0E1118"/>
    <rect x="${x + bezel + 6}" y="${y + bezel + 6}" width="${width - bezel * 2 - 12}" height="${screenH - bezel * 2 - 8}" rx="4" fill="url(#screen)"/>
    ${accentBlob}
    <circle cx="${cx}" cy="${y + bezel / 2 + 2}" r="4" fill="#2A303B"/>
    <!-- base seen from the front, slightly from above -->
    <path d="M${x - 10} ${baseY} L ${x + width + 10} ${baseY} L ${x + width + 60} ${baseY + 72} L ${x - 60} ${baseY + 72} Z" fill="url(#deck)"/>
    ${keyRows}
    <rect x="${cx - 70}" y="${baseY + 58}" width="140" height="10" rx="4" fill="${INK}" opacity="0.25"/>
    <rect x="${x - 60}" y="${baseY + 72}" width="${width + 120}" height="16" rx="8" fill="${lidDark}"/>
    <rect x="${cx - 60}" y="${baseY + 72}" width="120" height="7" rx="3" fill="${INK}" opacity="0.25"/>
    ${vents ? [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${x + 10 + i * 18}" y="${baseY + 76}" width="10" height="8" rx="2" fill="${INK}" opacity="0.5"/>`).join("") : ""}`;
  return { defs, body, detail: `${x + 30} ${baseY - 150} 480 280` };
}

// ---------- phones ----------

function phonePair({ back, backDark, frame, camera, lenses = 2, scale = 1, wallTop, wallBottom }) {
  const w = 300 * scale;
  const h = 620 * scale;
  const r = 52 * scale;
  const backX = 360;
  const frontX = 600;
  const y = 600 - h / 2;
  const defs = [
    lin("back", 120, [
      [0, back],
      [1, backDark],
    ]),
    lin("wall", 110, [
      [0, wallTop],
      [1, wallBottom],
    ]),
  ].join("");
  const lens = (cx, cy, size) =>
    `<circle cx="${cx}" cy="${cy}" r="${size}" fill="#11151E"/><circle cx="${cx}" cy="${cy}" r="${size * 0.62}" fill="#1E2A3E"/><circle cx="${cx - size * 0.25}" cy="${cy - size * 0.25}" r="${size * 0.18}" fill="#ffffff" opacity="0.5"/>`;
  const cam = (() => {
    const cx = backX + 40 * scale;
    const cy = y + 40 * scale;
    const s = 26 * scale;
    if (lenses === 2) {
      return `${rect(cx, cy, 110 * scale, 180 * scale, 30 * scale, camera)}${lens(cx + 55 * scale, cy + 48 * scale, s)}${lens(cx + 55 * scale, cy + 120 * scale, s)}<circle cx="${cx + 90 * scale}" cy="${cy + 160 * scale}" r="${7 * scale}" fill="#F4E9C8"/>`;
    }
    return `${rect(cx, cy, 70 * scale, 110 * scale, 30 * scale, camera)}${lens(cx + 35 * scale, cy + 38 * scale, s * 0.9)}<circle cx="${cx + 35 * scale}" cy="${cy + 86 * scale}" r="${7 * scale}" fill="#F4E9C8"/>`;
  })();
  const body = `
    ${shadow(600, y + h + 30, 360 * scale, 26, 0.2)}
    <!-- back -->
    <rect x="${backX - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="${r + 6}" fill="${frame}"/>
    <rect x="${backX}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#back)"/>
    ${cam}
    <!-- front -->
    <rect x="${frontX - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="${r + 6}" fill="${frame}"/>
    <rect x="${frontX}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#0E1118"/>
    <rect x="${frontX + 12 * scale}" y="${y + 12 * scale}" width="${w - 24 * scale}" height="${h - 24 * scale}" rx="${r - 12 * scale}" fill="url(#wall)"/>
    <circle cx="${frontX + w / 2}" cy="${y + 38 * scale}" r="${11 * scale}" fill="#0E1118"/>
    <rect x="${frontX + w / 2 - 50 * scale}" y="${y + h - 34 * scale}" width="${100 * scale}" height="${6 * scale}" rx="3" fill="#ffffff" opacity="0.7"/>
    <!-- side buttons -->
    <rect x="${frontX + w + 6}" y="${y + 150 * scale}" width="6" height="${70 * scale}" rx="3" fill="${frame}"/>
    <rect x="${frontX + w + 6}" y="${y + 240 * scale}" width="6" height="${110 * scale}" rx="3" fill="${frame}"/>`;
  return { defs, body, detail: `${backX + 10} ${y + 10} 300 190` };
}

// ---------- keyboards (seen from above) ----------

const FULL_SIZE = [
  [1, -1, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.25, 1, 1, 1, -0.25, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, -0.25, 1, 1, 1, -0.25, 1, 1, 1, 1],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, -0.25, 1, 1, 1, -0.25, 1, 1, 1, 1],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25, -3.5, 1, 1, 1, 1],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75, -1.25, 1, -1.25, 1, 1, 1, 1],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25, -0.25, 1, 1, 1, -0.25, 2, 1, 1],
];

const SEVENTY_FIVE = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25, 1],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75, 1, 1],
  [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1],
];

const TENKEYLESS = [
  [1, -1, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.5, 1, 1, 1, 1, -0.25, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, -0.25, 1, 1, 1],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, -0.25, 1, 1, 1],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75, -1.25, 1],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25, -0.25, 1, 1, 1],
];

function rowUnits(rows) {
  return Math.max(...rows.map((row) => row.reduce((sum, width) => sum + Math.abs(width), 0)));
}

function keyboard({ rows, caseFill, caseEdge, skirt, top, accentKeys = [], accent, glow, unit, pad, rotate = -8, profile = 0.16 }) {
  const cols = rowUnits(rows);
  const w = cols * unit + pad * 2;
  const h = rows.length * unit + pad * 2;
  const x = 600 - w / 2;
  const y = 600 - h / 2;
  const keys = keyGrid(rows, x + pad, y + pad, unit, unit * 0.1);
  const caps = keys
    .map((key, index) => {
      const isAccent = accentKeys.includes(index);
      return keycap(key, isAccent ? accent : skirt, isAccent ? accent : top, profile);
    })
    .join("");
  const glowLayer = glow
    ? `<g opacity="0.55" filter="url(#blur-s)">${keys.map((key) => rect(key.x - 2, key.y - 2, key.w + 4, key.h + 4, 6, glow)).join("")}</g>`
    : "";
  const body = `
    <g transform="rotate(${rotate} 600 600)">
      ${shadow(600, y + h + 18, w * 0.52, 30, 0.22)}
      ${rect(x - 4, y + 6, w + 8, h + 4, 26, caseEdge)}
      ${rect(x, y, w, h, 24, caseFill)}
      ${glowLayer}
      ${caps}
    </g>`;
  return { defs: "", body, detail: `${600 - w * 0.23} ${600 - h * 0.32} ${w * 0.46} ${h * 0.64}` };
}

// ---------- mice ----------

function mouseTop({ shell, shellDark, buttons, wheel, gaming = false }) {
  const defs = [
    lin("mshell", 0, [
      [0, shellDark],
      [0.45, shell],
      [1, shellDark],
    ]),
  ].join("");
  const shape = gaming
    ? "M600 300 C 700 300, 760 380, 760 520 L 765 760 C 765 880, 690 930, 600 930 C 510 930, 435 880, 435 760 L 440 520 C 440 380, 500 300, 600 300 Z"
    : "M600 290 C 720 290, 780 400, 780 560 C 780 780, 710 930, 600 930 C 490 930, 420 780, 420 560 C 420 400, 480 290, 600 290 Z";
  const holes = gaming
    ? Array.from({ length: 24 }, (_, i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        return `<circle cx="${510 + col * 36 + (row % 2) * 18}" cy="${700 + row * 34}" r="11" fill="${INK}" opacity="0.65"/>`;
      }).join("")
    : "";
  const body = `
    ${shadow(605, 930, 200, 30, 0.24)}
    <path d="${shape}" fill="url(#mshell)"/>
    <!-- button split and wheel -->
    <path d="M600 300 L 600 520" stroke="${buttons}" stroke-width="5"/>
    <path d="M${gaming ? 445 : 428} 520 C 520 545, 680 545, ${gaming ? 755 : 772} 520" fill="none" stroke="${buttons}" stroke-width="4" opacity="0.7"/>
    <rect x="584" y="360" width="32" height="74" rx="16" fill="${wheel}"/>
    <rect x="590" y="372" width="20" height="50" rx="10" fill="${buttons}" opacity="0.5"/>
    ${holes}
    ${
      gaming
        ? `<rect x="426" y="560" width="22" height="70" rx="10" fill="${buttons}"/><rect x="426" y="640" width="22" height="70" rx="10" fill="${buttons}"/><rect x="590" y="455" width="20" height="30" rx="6" fill="${buttons}"/>`
        : `<circle cx="600" cy="470" r="6" fill="${buttons}" opacity="0.6"/>`
    }`;
  return { defs, body, detail: "470 300 260 260" };
}

function verticalMouse() {
  const defs = [
    lin("vshell", 100, [
      [0, "#5B6370"],
      [1, "#2C313A"],
    ]),
  ].join("");
  const body = `
    ${shadow(600, 905, 290, 30, 0.24)}
    <!-- side view, thumb side facing the viewer, 57 degree grip -->
    <path d="M330 880 C 320 700, 400 420, 560 330 C 660 280, 790 330, 840 470 C 880 590, 880 760, 860 880 Z" fill="url(#vshell)"/>
    <path d="M560 330 C 660 280, 790 330, 840 470" fill="none" stroke="#8C95A3" stroke-width="10" stroke-linecap="round"/>
    <!-- thumb rest -->
    <path d="M310 880 C 330 840, 420 820, 560 822 L 560 880 Z" fill="#232831"/>
    <!-- thumb buttons -->
    <rect x="455" y="600" width="90" height="34" rx="17" fill="#8C95A3"/>
    <rect x="565" y="600" width="90" height="34" rx="17" fill="#8C95A3"/>
    <!-- wheel and dpi button -->
    <rect x="690" y="330" width="36" height="80" rx="18" transform="rotate(35 708 370)" fill="#1C2028"/>
    <circle cx="640" cy="470" r="9" fill="#C9CED6"/>
    <rect x="845" y="820" width="12" height="40" rx="6" fill="#1C2028"/>`;
  return { defs, body, detail: "360 520 540 380" };
}

// ---------- watches ----------

function watch() {
  const defs = [
    lin("wcase", 120, [
      [0, "#DADDE0"],
      [1, "#8F969E"],
    ]),
    lin("strap", 90, [
      [0, "#A9B8C6"],
      [1, "#8496A8"],
    ]),
  ].join("");
  const body = `
    ${shadow(600, 1040, 160, 22, 0.18)}
    <!-- straps -->
    <rect x="490" y="120" width="220" height="360" rx="40" fill="url(#strap)"/>
    <rect x="490" y="720" width="220" height="330" rx="40" fill="url(#strap)"/>
    ${[0, 1, 2, 3, 4].map((i) => `<circle cx="600" cy="${780 + i * 50}" r="9" fill="#6E8094"/>`).join("")}
    <!-- case and always-on display -->
    <rect x="420" y="390" width="360" height="420" rx="96" fill="url(#wcase)"/>
    <rect x="442" y="412" width="316" height="376" rx="78" fill="#0B0E14"/>
    <text x="600" y="590" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="118" font-weight="600" fill="#F4F4F0">10:08</text>
    <text x="600" y="645" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="30" fill="#9FB0C2">Thu 12</text>
    <circle cx="540" cy="705" r="26" fill="none" stroke="#E25D5D" stroke-width="7"/>
    <circle cx="600" cy="705" r="26" fill="none" stroke="#7CC58B" stroke-width="7"/>
    <circle cx="660" cy="705" r="26" fill="none" stroke="#8EA2FF" stroke-width="7"/>
    <!-- crown and button -->
    <rect x="776" y="520" width="24" height="70" rx="10" fill="#B9BEC4"/>
    <rect x="778" y="620" width="18" height="50" rx="8" fill="#9EA4AB"/>`;
  return { defs, body, detail: "430 420 340 300" };
}

function band() {
  const defs = [
    lin("bstrap", 90, [
      [0, "#2E333B"],
      [1, "#1D2027"],
    ]),
  ].join("");
  const body = `
    ${shadow(600, 1040, 140, 20, 0.18)}
    <rect x="530" y="110" width="140" height="930" rx="62" fill="url(#bstrap)"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="600" cy="${770 + i * 42}" r="7" fill="#4A515E"/>`).join("")}
    <!-- capsule with display -->
    <rect x="510" y="400" width="180" height="380" rx="90" fill="#3A404B"/>
    <rect x="530" y="425" width="140" height="330" rx="70" fill="#090B10"/>
    <text x="600" y="560" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="64" font-weight="600" fill="#F4F4F0">8.4k</text>
    <text x="600" y="600" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="24" fill="#9FB0C2">steps</text>
    <rect x="560" y="640" width="80" height="8" rx="4" fill="#7CC58B"/>`;
  return { defs, body, detail: "470 380 260 300" };
}

// ---------- accessories ----------

function charger() {
  const body = `
    ${shadow(600, 900, 260, 30, 0.22)}
    <!-- type g plug pins (malaysia) on the back, seen over the top -->
    <rect x="640" y="300" width="30" height="120" rx="4" fill="#AEB4BA"/>
    <rect x="560" y="360" width="20" height="90" rx="4" fill="#AEB4BA"/>
    <rect x="720" y="360" width="20" height="90" rx="4" fill="#AEB4BA"/>
    <!-- cube: top, right side, front -->
    <path d="M400 470 L 470 410 L 870 410 L 800 470 Z" fill="#FBFBF8"/>
    <path d="M800 470 L 870 410 L 870 800 L 800 860 Z" fill="#CDD0CC"/>
    <rect x="400" y="470" width="400" height="390" rx="18" fill="#F0F0EC"/>
    <path d="M418 470 L 782 470" stroke="#ffffff" stroke-width="4"/>
    <!-- ports: two usb-c and one usb-a -->
    <rect x="530" y="560" width="140" height="34" rx="17" fill="${INK}"/>
    <rect x="556" y="572" width="88" height="10" rx="5" fill="#59616E"/>
    <rect x="530" y="630" width="140" height="34" rx="17" fill="${INK}"/>
    <rect x="556" y="642" width="88" height="10" rx="5" fill="#59616E"/>
    <rect x="520" y="700" width="160" height="44" rx="4" fill="${INK}"/>
    <rect x="534" y="710" width="132" height="12" rx="2" fill="#7D8592"/>
    <circle cx="600" cy="800" r="6" fill="#7CC58B"/>`;
  return { defs: "", body, detail: "460 520 280 260" };
}

function powerBank() {
  const body = `
    ${shadow(600, 860, 330, 30, 0.22)}
    <!-- slab: top face, side and front face -->
    <path d="M250 540 L 340 470 L 950 470 L 860 540 Z" fill="#4A515E"/>
    <path d="M860 540 L 950 470 L 950 630 L 860 700 Z" fill="#232831"/>
    <rect x="250" y="530" width="610" height="170" rx="22" fill="#2E333D"/>
    <path d="M272 531 L 838 531" stroke="#7D8592" stroke-width="4"/>
    <!-- ports on the front edge: two usb-c, one usb-a -->
    <rect x="300" y="600" width="60" height="22" rx="11" fill="#0E1118"/>
    <rect x="380" y="600" width="60" height="22" rx="11" fill="#0E1118"/>
    <rect x="460" y="596" width="80" height="30" rx="3" fill="#0E1118"/>
    <rect x="470" y="603" width="60" height="8" rx="2" fill="#59616E"/>
    <!-- charge level lights -->
    ${[0, 1, 2, 3].map((i) => `<circle cx="${700 + i * 30}" cy="611" r="7" fill="${i < 3 ? "#7CC58B" : "#59616E"}"/>`).join("")}`;
  return { defs: "", body, detail: "270 530 320 170" };
}

function sleeve() {
  const defs = [
    lin("fabric", 90, [
      [0, "#69715C"],
      [1, "#4E5545"],
    ]),
  ].join("");
  const weave = Array.from(
    { length: 30 },
    (_, i) => `<path d="M${200 + i * 30} 300 l -120 600" stroke="#ffffff" stroke-width="2" opacity="0.05"/>`,
  ).join("");
  const body = `
    ${shadow(600, 930, 400, 30, 0.22)}
    <clipPath id="sleeveClip"><rect x="200" y="300" width="800" height="600" rx="56"/></clipPath>
    <rect x="200" y="300" width="800" height="600" rx="56" fill="url(#fabric)"/>
    <g clip-path="url(#sleeveClip)">${weave}</g>
    <!-- padded edge stitching -->
    <rect x="222" y="322" width="756" height="556" rx="42" fill="none" stroke="#8C9478" stroke-width="3" stroke-dasharray="10 8"/>
    <!-- front zip pocket -->
    <rect x="300" y="520" width="600" height="300" rx="30" fill="#5A6150"/>
    <path d="M320 548 L 880 548" stroke="#2E3229" stroke-width="10" stroke-linecap="round"/>
    <path d="M320 548 L 880 548" stroke="#9AA185" stroke-width="2" stroke-dasharray="4 4"/>
    <rect x="820" y="540" width="26" height="60" rx="8" fill="#C9CCBA"/>
    <rect x="826" y="580" width="14" height="40" rx="6" fill="#AEB29D"/>
    <!-- main zip along the top -->
    <path d="M240 330 L 960 330" stroke="#2E3229" stroke-width="8" stroke-linecap="round"/>
    <rect x="900" y="320" width="22" height="50" rx="8" fill="#C9CCBA"/>`;
  return { defs, body, detail: "720 500 240 160" };
}

// ---------- the catalog ----------

const wallBlue = { wallTop: "#2340D9", wallBottom: "#8EA2FF" };

export const DRAWINGS = {
  1: () => overEar({ shell: "#4B5260", shellDark: "#262B33", cushion: "#1A1E25", band: "#3A404B", slider: "#B8BEC6", accent: "#C9CED6" }),
  2: earbuds,
  3: gamingHeadset,
  4: () =>
    laptop({
      lid: "#D5D9DC",
      lidDark: "#9EA5AC",
      deck: "#C9CED2",
      screenTop: "#DDE4F0",
      screenBottom: "#9AB0D8",
      accentBlob: "",
    }),
  5: () =>
    laptop({
      lid: "#4A505B",
      lidDark: "#22262E",
      deck: "#3A404A",
      screenTop: "#1B2130",
      screenBottom: "#2340D9",
      width: 860,
      vents: true,
      accentBlob:
        '<circle cx="480" cy="420" r="120" fill="#F2DE4B" opacity="0.85" filter="url(#blur)"/><circle cx="720" cy="520" r="150" fill="#E26D5A" opacity="0.6" filter="url(#blur)"/>',
    }),
  6: () =>
    laptop({
      lid: "#93A3B5",
      lidDark: "#5F6F82",
      deck: "#8696A8",
      screenTop: "#CFE3D4",
      screenBottom: "#7FA38A",
      width: 680,
      thickBezel: true,
      accentBlob: "",
    }),
  7: () => phonePair({ back: "#3B414C", backDark: "#1F232A", frame: "#9EA5AE", camera: "#2A2F37", lenses: 2, ...wallBlue }),
  8: () =>
    phonePair({
      back: "#AFC3B3",
      backDark: "#7F9886",
      frame: "#C9D3CC",
      camera: "#93AA98",
      lenses: 1,
      wallTop: "#7F9886",
      wallBottom: "#E8EFE9",
    }),
  9: () =>
    phonePair({
      back: "#F1F1EC",
      backDark: "#CFD1CC",
      frame: "#D9DBD6",
      camera: "#E0E2DD",
      lenses: 1,
      scale: 0.86,
      wallTop: "#F2DE4B",
      wallBottom: "#F4F4F0",
    }),
  10: () => keyboard({ rows: FULL_SIZE, caseFill: "#2A2F38", caseEdge: "#14181E", skirt: "#363C47", top: "#454C58", unit: 41, pad: 18 }),
  11: () =>
    keyboard({
      rows: SEVENTY_FIVE,
      caseFill: "#E4E3DC",
      caseEdge: "#B9BAB2",
      skirt: "#C9CBC4",
      top: "#F1F1EC",
      accentKeys: [0],
      accent: "#2340D9",
      unit: 52,
      pad: 22,
    }),
  12: () =>
    keyboard({
      rows: TENKEYLESS,
      caseFill: "#CDD1D4",
      caseEdge: "#9CA3A9",
      skirt: "#F4F4F0",
      top: "#FBFBF8",
      unit: 47,
      pad: 14,
      profile: 0.06,
      rotate: -6,
    }),
  13: () => mouseTop({ shell: "#E7E1D4", shellDark: "#C8C0AE", buttons: "#A99F8A", wheel: "#3A404B" }),
  14: () => mouseTop({ shell: "#3A404B", shellDark: "#1C2028", buttons: "#6A7280", wheel: "#0E1118", gaming: true }),
  15: verticalMouse,
  16: watch,
  17: band,
  18: charger,
  19: powerBank,
  20: sleeve,
};
