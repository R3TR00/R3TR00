import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const cardsDir = path.join(__dirname, "cards");
const readmePath = path.join(rootDir, "README.md");

const FONT_REGULAR_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-400-normal.woff2"
);
const FONT_BOLD_PATH = path.join(
  rootDir,
  "node_modules",
  "@fontsource",
  "jetbrains-mono",
  "files",
  "jetbrains-mono-latin-700-normal.woff2"
);

const fontRegularBuf = fs.readFileSync(FONT_REGULAR_PATH);
const fontBoldBuf = fs.readFileSync(FONT_BOLD_PATH);
const fontSubsetCache = new Map();

// ---------------------------------------------------------------------------
// 5x7 Pixel Font (supports A-Z, 0-9, -, _, ., space)
// ---------------------------------------------------------------------------
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

// ---------------------------------------------------------------------------
// Custom line / vector icons for brands not in simple-icons
// ---------------------------------------------------------------------------
const CUSTOM_ICONS = {
  csharp: {
    hex: "9B4F96",
    render: (color) =>
      `<g fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">` +
      `<path d="M11.5 6.8a5.6 5.6 0 1 0 0 10.4"/>` +
      `<path d="M15.8 8.2l-1.2 7.6M19.6 8.2l-1.2 7.6M13.5 10.6h7.4M13 13.8h7.4"/>` +
      `</g>`,
  },
  sql: {
    hex: "CC2927",
    render: (color) =>
      `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">` +
      `<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/>` +
      `<path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13"/>` +
      `<path d="M4.5 10c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>` +
      `<path d="M4.5 14.5c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>` +
      `</g>`,
  },
  oracle: {
    hex: "F80000",
    render: (color) =>
      `<g fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">` +
      `<rect x="2.8" y="7.2" width="18.4" height="9.6" rx="4.8"/>` +
      `</g>`,
  },
  linkedin: {
    hex: "0A66C2",
    render: (color) =>
      `<g fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">` +
      `<rect x="3" y="3" width="18" height="18" rx="3.5"/>` +
      `<path d="M7.5 10.5v6M7.5 7.5v.1M11.5 16.5v-6M11.5 12.6a2.4 2.4 0 0 1 4.8 0v3.9"/>` +
      `</g>`,
  },
};

// ---------------------------------------------------------------------------
// Utility helpers
// ---------------------------------------------------------------------------
function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function shortHash(text) {
  return crypto.createHash("sha256").update(text).digest("hex").slice(0, 7);
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexLuminance(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function adaptIconColor(hex, theme, palette) {
  const lum = hexLuminance(hex);
  if (theme === "dark" && lum < 0.18) {
    return palette.text;
  }
  if (theme === "light" && lum > 0.85) {
    return palette.text;
  }
  return `#${hex.replace("#", "")}`;
}

function renderIcon(iconId, x, y, size, theme, palette) {
  const scale = size / 24;
  if (iconId.startsWith("custom:")) {
    const key = iconId.slice("custom:".length);
    const custom = CUSTOM_ICONS[key];
    if (custom) {
      const color = adaptIconColor(custom.hex, theme, palette);
      return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(4)})">${custom.render(color)}</g>`;
    }
  } else {
    const si = simpleIcons[iconId];
    if (si) {
      const color = adaptIconColor(si.hex, theme, palette);
      return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${color}"/></g>`;
    }
  }
  // Fallback simple line icon
  return (
    `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(4)})" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">` +
    `<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12h6M12 9v6"/></g>`
  );
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function formatShortDate(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[(m || 1) - 1]} ${d}`;
}

function formatMonthYear(isoDate) {
  if (!isoDate) return "";
  const [y, m] = isoDate.split("-").map(Number);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[(m || 1) - 1]} ${y}`;
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const candidate = cur ? `${cur} ${w}` : w;
    if (candidate.length <= maxChars) {
      cur = candidate;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) {
        // pack remaining into last line with ellipsis if needed
        const rest = [cur, ...words.slice(words.indexOf(w) + 1)].join(" ");
        cur =
          rest.length > maxChars
            ? rest.slice(0, maxChars - 1).trimEnd() + "…"
            : rest;
        break;
      }
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

async function getSubsetFontCss(regularChars, boldChars) {
  const rules = [];
  const subsetOne = async (buf, weight, chars) => {
    const unique = [...new Set([...chars, " "])].sort().join("");
    if (!unique.trim()) return;
    const key = `${weight}:${unique}`;
    let b64 = fontSubsetCache.get(key);
    if (!b64) {
      const sub = await subsetFont(buf, unique, { targetFormat: "woff2" });
      b64 = Buffer.from(sub).toString("base64");
      fontSubsetCache.set(key, b64);
    }
    rules.push(
      `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`
    );
  };
  await subsetOne(fontRegularBuf, 400, regularChars);
  await subsetOne(fontBoldBuf, 700, boldChars);
  return rules.join("\n");
}

function wrapSvg({ width, height, title, css, body }) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">\n` +
    `<title>${esc(title)}</title>\n` +
    `<style>\n` +
    `${css}\n` +
    `text{font-family:'JetBrains Mono',monospace;}\n` +
    `@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation:none !important;transition:none !important;}}\n` +
    `</style>\n` +
    `${body}\n` +
    `</svg>\n`
  );
}

function cardFrame(w, h, p) {
  return `<rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" rx="14" fill="${p.card}" stroke="${p.border}" stroke-width="1.5"/>`;
}

function cardHeader(title, cmd, p, { width, sampleBadge = false } = {}) {
  const titleEnd = 50 + title.length * 9 + 14;
  let out =
    `<rect x="28" y="24" width="10" height="10" rx="2.5" fill="${p.accent}"/>` +
    `<text x="48" y="34" font-size="14" font-weight="700" fill="${p.text}">${esc(title)}</text>` +
    `<text x="${titleEnd}" y="34" font-size="12.5" font-weight="400" fill="${p.secondary}">${esc(cmd)}</text>`;

  if (sampleBadge && width) {
    const bx = width - 122;
    out +=
      `<rect x="${bx}" y="18" width="94" height="22" rx="6" fill="${p.tileBg}" stroke="${p.tileBorder}" stroke-width="1"/>` +
      `<text x="${bx + 47}" y="32.5" text-anchor="middle" font-size="10.5" font-weight="400" fill="${p.secondary}">Sample data</text>`;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Avatar -> 40x40 clean foreground-matted 7-shade grid
// Computes the background mask at 160x160 (4x oversampled) and averages only
// foreground subpixels per 4x4 cell so bright studio backdrops never bleed
// white anti-aliasing dots onto dark hair, ears, or shoulders.
// ---------------------------------------------------------------------------
async function loadAvatarGrid(config) {
  const avatarPath = path.join(rootDir, config.avatar.file);
  const meta = await sharp(avatarPath).metadata();
  const crop = config.avatar.crop || { left: 0.1, top: 0.05, width: 0.8, height: 0.8 };
  const maxChroma = config.avatar.backgroundMaxChroma ?? 36;
  const minBgLum = config.avatar.backgroundMinLum ?? 155;
  const haloMaxChroma = config.avatar.haloMaxChroma ?? 72;
  const haloMinLum = config.avatar.haloMinLum ?? 175;

  const left = Math.max(0, Math.round(meta.width * crop.left));
  const top = Math.max(0, Math.round(meta.height * crop.top));
  const width = Math.min(meta.width - left, Math.round(meta.width * crop.width));
  const height = Math.min(meta.height - top, Math.round(meta.height * crop.height));

  const S = 160; // 4x oversampling of 40x40
  const { data } = await sharp(avatarPath)
    .extract({ left, top, width, height })
    .resize(S, S, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const totalHi = S * S;
  const lumsHi = new Float32Array(totalHi);
  const chromaHi = new Float32Array(totalHi);

  for (let i = 0; i < totalHi; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    lumsHi[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    chromaHi[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  const isBgCandidate = (idx) => {
    const lum = lumsHi[idx];
    const chr = chromaHi[idx];
    // Plain neutral/pastel backdrop OR bright sunlit backdrop halo
    return (chr < maxChroma && lum > minBgLum) || (chr < haloMaxChroma && lum > haloMinLum);
  };

  // Flood-fill background from top, left, and right edges at 160x160
  const bgHi = new Uint8Array(totalHi);
  const queue = new Int32Array(totalHi);
  let qHead = 0;
  let qTail = 0;

  const enqueue = (idx) => {
    if (!bgHi[idx] && isBgCandidate(idx)) {
      bgHi[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < S; x++) enqueue(x);
  for (let y = 0; y < S - 8; y++) {
    enqueue(y * S);
    enqueue(y * S + (S - 1));
  }

  while (qHead < qTail) {
    const cur = queue[qHead++];
    const cx = cur % S;
    const cy = (cur - cx) / S;
    if (cx + 1 < S) enqueue(cur + 1);
    if (cx - 1 >= 0) enqueue(cur - 1);
    if (cy + 1 < S) enqueue(cur + S);
    if (cy - 1 >= 0) enqueue(cur - S);
  }

  // Peel 1px outer anti-aliasing fringe at 160x160 where bright halo touches bg
  const bgDilated = new Uint8Array(bgHi);
  for (let y = 1; y < S - 1; y++) {
    for (let x = 1; x < S - 1; x++) {
      const i = y * S + x;
      if (bgHi[i]) continue;
      if (bgHi[i - 1] || bgHi[i + 1] || bgHi[i - S] || bgHi[i + S]) {
        if (lumsHi[i] > 145 && chromaHi[i] < 85) {
          bgDilated[i] = 1;
        }
      }
    }
  }

  // Downsample to 40x40 using ONLY foreground subpixels in each 4x4 block
  const bg = new Uint8Array(1600);
  const lums = new Float32Array(1600);
  for (let by = 0; by < 40; by++) {
    for (let bx = 0; bx < 40; bx++) {
      let fgCount = 0;
      let lumSum = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const hiIdx = (by * 4 + dy) * S + (bx * 4 + dx);
          if (!bgDilated[hiIdx]) {
            fgCount++;
            lumSum += lumsHi[hiIdx];
          }
        }
      }
      const idx = by * 40 + bx;
      if (fgCount < 9) {
        bg[idx] = 1;
      } else {
        lums[idx] = lumSum / fgCount;
      }
    }
  }

  // Remove isolated 1-pixel outlier dots sticking out into background (>=3 bg 4-neighbors)
  for (let pass = 0; pass < 2; pass++) {
    const drop = [];
    for (let y = 0; y < 40; y++) {
      for (let x = 0; x < 40; x++) {
        const i = y * 40 + x;
        if (bg[i]) continue;
        let bgN = 0;
        if (x === 0 || bg[i - 1]) bgN++;
        if (x === 39 || bg[i + 1]) bgN++;
        if (y === 0 || bg[i - 40]) bgN++;
        if (y < 39 && bg[i + 40]) bgN++;
        if (bgN >= 3) drop.push(i);
      }
    }
    for (const i of drop) bg[i] = 1;
  }

  // De-halo outer rim pixels adjacent to dark hair/shoulders so stray bright
  // fringe dots never pop out on dark borders, while preserving continuously lit skin
  const lumsClean = new Float32Array(lums);
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const i = y * 40 + x;
      if (bg[i]) continue;
      let touchesBg = false;
      const fgNeighbors = [];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= 40 || ny < 0 || ny >= 40) continue;
        const ni = ny * 40 + nx;
        if (bg[ni]) touchesBg = true;
        else fgNeighbors.push(lums[ni]);
      }
      if (touchesBg && fgNeighbors.length > 0) {
        fgNeighbors.sort((a, b) => a - b);
        const minNeighbor = fgNeighbors[0];
        // If this rim pixel sits next to dark hair/collar, clamp stray bright spikes
        if (minNeighbor < 85 && lums[i] > minNeighbor + 28) {
          lumsClean[i] = minNeighbor + 18;
        }
      }
    }
  }
  lums.set(lumsClean);

  // Compute balanced thresholds across foreground pixels (blending quantile + linear range)
  const fg = [];
  for (let i = 0; i < 1600; i++) {
    if (!bg[i]) fg.push(lums[i]);
  }
  fg.sort((a, b) => a - b);
  const quantile = (q) =>
    fg.length ? fg[Math.min(fg.length - 1, Math.floor(fg.length * q))] : 0;

  const fgMin = quantile(0.03);
  const fgMax = quantile(0.97);
  const blend = (q) => 0.55 * quantile(q) + 0.45 * (fgMin + q * (fgMax - fgMin));

  // 6 foreground darkness bands (1 = brightest lit skin/teeth, 6 = darkest hair/shirt)
  const thresholds = [
    blend(0.16),
    blend(0.32),
    blend(0.50),
    blend(0.68),
    blend(0.84),
  ];

  const grid = [];
  for (let y = 0; y < 40; y++) {
    const row = [];
    for (let x = 0; x < 40; x++) {
      const idx = y * 40 + x;
      if (bg[idx]) {
        row.push(0);
      } else {
        const v = lums[idx];
        if (v <= thresholds[0]) row.push(6);
        else if (v <= thresholds[1]) row.push(5);
        else if (v <= thresholds[2]) row.push(4);
        else if (v <= thresholds[3]) row.push(3);
        else if (v <= thresholds[4]) row.push(2);
        else row.push(1);
      }
    }
    grid.push(row);
  }
  return grid;
}

// ---------------------------------------------------------------------------
// Sample Data Generator (used ONLY when profile/data/github.json is absent)
// ---------------------------------------------------------------------------
function buildSampleData(username) {
  const rand = seededRandom(20261222);
  const today = new Date("2026-12-22T00:00:00Z");
  // Align to 52 full weeks ending at today's week
  const endDay = new Date(today);
  const startDay = new Date(today);
  startDay.setUTCDate(startDay.getUTCDate() - 364);
  // rewind to Sunday
  startDay.setUTCDate(startDay.getUTCDate() - startDay.getUTCDay());

  const weeks = [];
  let cur = new Date(startDay);
  let totalContributions = 0;

  // Pick a deterministic 18-day longest streak around Oct and a 5-day current streak
  const streakStart = new Date(today);
  streakStart.setUTCDate(streakStart.getUTCDate() - 78);
  const streakEnd = new Date(streakStart);
  streakEnd.setUTCDate(streakEnd.getUTCDate() + 17);

  const curStreakStart = new Date(today);
  curStreakStart.setUTCDate(curStreakStart.getUTCDate() - 4);

  while (cur <= endDay) {
    const week = [];
    for (let d = 0; d < 7 && cur <= endDay; d++) {
      const iso = cur.toISOString().slice(0, 10);
      let count = 0;
      if (cur >= streakStart && cur <= streakEnd) {
        count = 3 + Math.floor(rand() * 7);
      } else if (cur >= curStreakStart && cur <= endDay) {
        count = 2 + Math.floor(rand() * 5);
      } else {
        const r = rand();
        if (r > 0.56) count = 1 + Math.floor(rand() * 2);
        if (r > 0.78) count = 3 + Math.floor(rand() * 4);
        if (r > 0.92) count = 7 + Math.floor(rand() * 6);
      }
      const level =
        count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
      totalContributions += count;
      week.push({ date: iso, count, level });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    if (week.length) weeks.push(week);
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 642,
      prs: 28,
      issues: 19,
      stars: 47,
      repos: 14,
      followers: 17,
    },
    languages: [
      { name: "Python", size: 420000 },
      { name: "C#", size: 210000 },
      { name: "Jupyter Notebook", size: 150000 },
      { name: "TypeScript", size: 110000 },
      { name: "Java", size: 70000 },
      { name: "SQL", size: 40000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

function loadGithubData(config) {
  if (fs.existsSync(dataPath)) {
    const raw = JSON.parse(fs.readFileSync(dataPath, "utf8"));
    return { ...raw, isSample: false };
  }
  return buildSampleData(config.username);
}

// ---------------------------------------------------------------------------
// Streak computation from calendar weeks
// ---------------------------------------------------------------------------
function computeStreaks(weeks) {
  const days = weeks.flat();
  if (!days.length) {
    return {
      longestLen: 0,
      longestStart: "",
      longestEnd: "",
      longestDates: new Set(),
      longestOrder: new Map(),
      currentLen: 0,
      currentStart: "",
      currentEnd: "",
      firstDate: "",
      lastDate: "",
    };
  }

  let bestLen = 0;
  let bestStartIdx = -1;
  let bestEndIdx = -1;
  let runLen = 0;
  let runStartIdx = 0;

  for (let i = 0; i < days.length; i++) {
    if (days[i].count > 0) {
      if (runLen === 0) runStartIdx = i;
      runLen++;
      if (runLen >= bestLen) {
        bestLen = runLen;
        bestStartIdx = runStartIdx;
        bestEndIdx = i;
      }
    } else {
      runLen = 0;
    }
  }

  // Current streak: allow today (last day) to be 0 if yesterday had contributions
  let curIdx = days.length - 1;
  if (curIdx > 0 && days[curIdx].count === 0 && days[curIdx - 1].count > 0) {
    curIdx--;
  }
  let currentLen = 0;
  let curEndIdx = curIdx;
  let curStartIdx = curIdx;
  while (curIdx >= 0 && days[curIdx].count > 0) {
    currentLen++;
    curStartIdx = curIdx;
    curIdx--;
  }

  const longestDates = new Set();
  const longestOrder = new Map();
  if (bestLen > 0) {
    for (let i = bestStartIdx; i <= bestEndIdx; i++) {
      longestDates.add(days[i].date);
      longestOrder.set(days[i].date, i - bestStartIdx);
    }
  }

  return {
    longestLen: bestLen,
    longestStart: bestStartIdx >= 0 ? days[bestStartIdx].date : "",
    longestEnd: bestEndIdx >= 0 ? days[bestEndIdx].date : "",
    longestDates,
    longestOrder,
    currentLen,
    currentStart: currentLen > 0 ? days[curStartIdx].date : "",
    currentEnd: currentLen > 0 ? days[curEndIdx].date : "",
    firstDate: days[0].date,
    lastDate: days[days.length - 1].date,
  };
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, avatarGrid, theme) {
  const W = 1280;
  const H = 420;
  const p = config.palette[theme];
  const dur = 13;

  const roleText = config.role;
  const locText = config.location;
  const handleText = `@${config.username} · ${config.fullName}`;

  const fontCss = await getSubsetFontCss(locText + handleText, roleText);

  // Portrait: 40x40 grid on the left
  const pPitch = 8.75;
  const pSize = 7.4;
  const pX0 = 36;
  const pY0 = 35.5;
  const portraitBuckets = 20;

  let css = fontCss + "\n";
  for (let b = 0; b < portraitBuckets; b++) {
    const t0 = (1.5 + (b / portraitBuckets) * 16).toFixed(2);
    const t1 = (parseFloat(t0) + 2.8).toFixed(2);
    css +=
      `@keyframes pf${b}{0%,${t0}%{opacity:0;transform:scale(0.35);}` +
      `${t1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0;transform:scale(0.35);}}\n` +
      `.pf${b}{transform-box:fill-box;transform-origin:center;animation:pf${b} ${dur}s ease-in-out infinite;}\n`;
  }

  // Name pixel-font grid on the right
  const nameStr = (config.headerName || config.username).toUpperCase().slice(0, 8);
  const nameCols = nameStr.length * 6 - 1; // 5 cols per char + 1 gap
  const padX = Math.max(2, Math.floor((41 - nameCols) / 2));
  const totalCols = Math.max(41, nameCols + padX * 2);
  const totalRows = 11;
  const padY = 2;

  const isNameCell = Array.from({ length: totalRows }, () =>
    Array(totalCols).fill(false)
  );
  for (let ci = 0; ci < nameStr.length; ci++) {
    const glyph = PIXEL_FONT[nameStr[ci]] || PIXEL_FONT[" "];
    const colStart = padX + ci * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === "1") {
          isNameCell[padY + r][colStart + c] = true;
        }
      }
    }
  }

  const gridAreaW = 804;
  const gPitch = gridAreaW / totalCols;
  const gSize = Math.max(10, gPitch - 3.4);
  const gX0 = 434;
  const gY0 = 56;
  const rand = seededRandom(9001);

  const letterFill = theme === "dark" ? p.squares[3] : p.squares[3];
  const sweepFill = theme === "dark" ? "#A5F3FC" : "#035388";
  const emptyFill = p.squares[0];

  // Keyframes for non-letter noise cells (levels 1..3 -> fade to empty -> return at 94%)
  for (let lvl = 1; lvl <= 3; lvl++) {
    const startColor = p.squares[lvl];
    css +=
      `@keyframes bgFade${lvl}{0%,10%{fill:${startColor};}` +
      `20%,88%{fill:${emptyFill};}` +
      `95%,100%{fill:${startColor};}}\n` +
      `.bgf${lvl}{animation:bgFade${lvl} ${dur}s ease-in-out infinite;}\n`;
  }

  // Keyframes per letter column group (light up left-to-right + soft light sweep twice)
  const colGroups = 16;
  for (let g = 0; g < colGroups; g++) {
    const frac = g / (colGroups - 1);
    const tLit0 = (11 + frac * 15).toFixed(2);
    const tLit1 = (parseFloat(tLit0) + 2.5).toFixed(2);
    const tSw1a = (38 + frac * 10).toFixed(2);
    const tSw1b = (parseFloat(tSw1a) + 2.4).toFixed(2);
    const tSw1c = (parseFloat(tSw1a) + 5.2).toFixed(2);
    const tSw2a = (66 + frac * 10).toFixed(2);
    const tSw2b = (parseFloat(tSw2a) + 2.4).toFixed(2);
    const tSw2c = (parseFloat(tSw2a) + 5.2).toFixed(2);
    const noiseCol = p.squares[(g % 3) + 1];

    css +=
      `@keyframes nm${g}{` +
      `0%,${tLit0}%{fill:${noiseCol};opacity:0.65;}` +
      `${tLit1}%,${tSw1a}%{fill:${letterFill};opacity:1;}` +
      `${tSw1b}%{fill:${sweepFill};opacity:1;}` +
      `${tSw1c}%,${tSw2a}%{fill:${letterFill};opacity:1;}` +
      `${tSw2b}%{fill:${sweepFill};opacity:1;}` +
      `${tSw2c}%,88%{fill:${letterFill};opacity:1;}` +
      `94%,100%{fill:${noiseCol};opacity:0.65;}}\n` +
      `.nm${g}{animation:nm${g} ${dur}s ease-in-out infinite;}\n`;
  }

  css +=
    `@keyframes subIn{0%,18%{opacity:0;transform:translateY(6px);}` +
    `26%,88%{opacity:1;transform:translateY(0);}` +
    `94%,100%{opacity:0;transform:translateY(6px);}}\n` +
    `.subIn{animation:subIn ${dur}s ease-out infinite;}\n`;

  // Build SVG body
  let body = cardFrame(W, H, p);

  // Subtle backdrop frame behind 40x40 portrait
  body += `<rect x="${(pX0 - 8).toFixed(1)}" y="${(pY0 - 8).toFixed(1)}" width="${(40 * pPitch + 15).toFixed(1)}" height="${(40 * pPitch + 15).toFixed(1)}" rx="10" fill="${p.tileBg}" stroke="${p.tileBorder}" stroke-width="1"/>`;

  // Static base empty grid for portrait (40x40)
  let baseRects = "";
  let fgRects = "";
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const rx = (pX0 + x * pPitch).toFixed(1);
      const ry = (pY0 + y * pPitch).toFixed(1);
      const darkness = avatarGrid[y][x];
      if (darkness === 0) {
        baseRects += `<rect x="${rx}" y="${ry}" width="${pSize}" height="${pSize}" rx="1.8" fill="${p.portrait[0]}"/>`;
      } else {
        baseRects += `<rect x="${rx}" y="${ry}" width="${pSize}" height="${pSize}" rx="1.8" fill="${p.portrait[0]}"/>`;
        const shadeIdx = theme === "light" ? darkness : 7 - darkness;
        const fill = p.portrait[shadeIdx];
        const bucket = Math.min(
          portraitBuckets - 1,
          Math.floor(((x + y) / 78) * portraitBuckets)
        );
        fgRects += `<rect class="pf${bucket}" x="${rx}" y="${ry}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}"/>`;
      }
    }
  }
  body += `<g>${baseRects}</g><g>${fgRects}</g>`;

  // Name contribution-square grid on right
  let gridSvg = "";
  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const x = (gX0 + c * gPitch).toFixed(1);
      const y = (gY0 + r * gPitch).toFixed(1);
      const w = gSize.toFixed(1);
      if (isNameCell[r][c]) {
        const gIdx = Math.min(
          colGroups - 1,
          Math.floor(((c - padX) / Math.max(1, nameCols)) * colGroups)
        );
        const clampedG = Math.max(0, gIdx);
        gridSvg += `<rect class="nm${clampedG}" x="${x}" y="${y}" width="${w}" height="${w}" rx="3.2" fill="${letterFill}"/>`;
      } else {
        const roll = rand();
        if (roll < 0.48) {
          gridSvg += `<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="3.2" fill="${emptyFill}"/>`;
        } else {
          const lvl = roll < 0.76 ? 1 : roll < 0.92 ? 2 : 3;
          gridSvg += `<rect class="bgf${lvl}" x="${x}" y="${y}" width="${w}" height="${w}" rx="3.2" fill="${emptyFill}"/>`;
        }
      }
    }
  }
  body += `<g>${gridSvg}</g>`;

  // Role & location below grid
  const textY = Math.round(gY0 + totalRows * gPitch + 44);
  body +=
    `<g class="subIn">` +
    `<text x="${gX0}" y="${textY}" font-size="18.5" font-weight="700" fill="${p.text}">${esc(roleText)}</text>` +
    `<rect x="${gX0}" y="${textY + 23}" width="8" height="8" rx="2" fill="${p.accent}"/>` +
    `<text x="${gX0 + 16}" y="${textY + 31}" font-size="14" font-weight="400" fill="${p.secondary}">${esc(locText)}</text>` +
    `<text x="${(gX0 + gridAreaW - 3).toFixed(1)}" y="${textY + 31}" text-anchor="end" font-size="13" font-weight="400" fill="${p.secondary}">${esc(handleText)}</text>` +
    `</g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.fullName} (${config.username}) — ${config.role}`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD (1280 x dynamic)
// ---------------------------------------------------------------------------
async function renderAboutCard(config, theme) {
  const W = 1280;
  const rows = config.about;
  const rowGap = 44;
  const startY = 88;
  const H = startY + (rows.length - 1) * rowGap + 48;
  const p = config.palette[theme];
  const dur = 12;

  const hashes = rows.map((r) => shortHash(r.message));
  const regChars =
    "git log --graph" +
    hashes.join("") +
    rows.map((r) => r.message + r.date).join("");
  const boldChars = "about(HEAD -> main)";
  const fontCss = await getSubsetFontCss(regChars, boldChars);

  const lineX = 44;
  const lineTop = startY - 4;
  const lineBot = startY + (rows.length - 1) * rowGap - 4;
  const lineLen = Math.max(1, lineBot - lineTop);

  let css = fontCss + "\n";
  css +=
    `@keyframes branchDraw{0%,3%{stroke-dashoffset:${lineLen};opacity:0.4;}` +
    `26%,88%{stroke-dashoffset:0;opacity:1;}` +
    `94%,100%{stroke-dashoffset:${lineLen};opacity:0.4;}}\n` +
    `.branchLine{stroke-dasharray:${lineLen};stroke-dashoffset:0;animation:branchDraw ${dur}s ease-in-out infinite;}\n`;

  rows.forEach((_, i) => {
    const t0 = (3 + i * 4.4).toFixed(2);
    const t1 = (parseFloat(t0) + 3.2).toFixed(2);
    css +=
      `@keyframes rowIn${i}{0%,${t0}%{opacity:0;transform:translateX(-8px);}` +
      `${t1}%,88%{opacity:1;transform:translateX(0);}` +
      `94%,100%{opacity:0;transform:translateX(-8px);}}\n` +
      `.row${i}{animation:rowIn${i} ${dur}s ease-out infinite;}\n`;
  });

  let body = cardFrame(W, H, p);
  body += cardHeader("about", "git log --graph", p);

  // Subtle divider
  body += `<line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${p.border}" stroke-width="1"/>`;

  // Vertical branch line
  body += `<line class="branchLine" x1="${lineX}" y1="${lineTop}" x2="${lineX}" y2="${lineBot}" stroke="${p.squares[2]}" stroke-width="2.2" stroke-linecap="round"/>`;

  rows.forEach((entry, i) => {
    const cy = startY + i * rowGap;
    const hash = hashes[i];
    const isHead = i === 0;
    let nodeSvg;
    if (isHead) {
      nodeSvg =
        `<circle cx="${lineX}" cy="${cy - 4}" r="6.5" fill="${p.card}" stroke="${p.accent}" stroke-width="2.2"/>` +
        `<circle cx="${lineX}" cy="${cy - 4}" r="2.6" fill="${p.accent}"/>`;
    } else {
      nodeSvg = `<circle cx="${lineX}" cy="${cy - 4}" r="4.5" fill="${p.squares[3]}"/>`;
    }

    const headTag = isHead
      ? `<text x="140" y="${cy}" font-size="13.5" font-weight="700" fill="${p.accent}">(HEAD -&gt; main)</text>`
      : "";
    const msgX = isHead ? 274 : 140;

    body +=
      `<g class="row${i}">` +
      nodeSvg +
      `<text x="68" y="${cy}" font-size="13.5" font-weight="400" fill="${p.secondary}">${esc(hash)}</text>` +
      headTag +
      `<text x="${msgX}" y="${cy}" font-size="14" font-weight="400" fill="${p.text}">${esc(entry.message)}</text>` +
      `<text x="${W - 34}" y="${cy}" text-anchor="end" font-size="13" font-weight="400" fill="${p.secondary}">${esc(entry.date)}</text>` +
      `</g>`;
  });

  return wrapSvg({
    width: W,
    height: H,
    title: "About Huzayfah Nasef as a git log",
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 3. STACK CARD (1280 x 324, 8 square tiles per row)
// ---------------------------------------------------------------------------
async function renderStackCard(config, theme) {
  const W = 1280;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const rowCount = Math.ceil(tools.length / cols);
  const padX = 28;
  const gapX = 16;
  const gapY = 16;
  const tileW = (W - padX * 2 - gapX * (cols - 1)) / cols; // 139px
  const tileH = 106;
  const startY = 70;
  const H = startY + rowCount * tileH + (rowCount - 1) * gapY + 28;
  const p = config.palette[theme];
  const dur = 12;

  const cmd = `ls ~/stack | wc -l  ${tools.length}`;
  const regChars = cmd + tools.map((t) => t.name).join("");
  const fontCss = await getSubsetFontCss(regChars, "stack");

  let css = fontCss + "\n";
  tools.forEach((_, i) => {
    const t0 = (2 + i * 1.45).toFixed(2);
    const tMid = (parseFloat(t0) + 1.5).toFixed(2);
    const t1 = (parseFloat(t0) + 3.0).toFixed(2);
    css +=
      `@keyframes flip${i}{` +
      `0%,${t0}%{opacity:0;transform:scaleX(0.05) scaleY(0.88);}` +
      `${tMid}%{opacity:0.7;transform:scaleX(0.55) scaleY(0.96);}` +
      `${t1}%,88%{opacity:1;transform:scaleX(1) scaleY(1);}` +
      `94%,100%{opacity:0;transform:scaleX(0.05) scaleY(0.88);}}\n` +
      `.tile${i}{transform-box:fill-box;transform-origin:center;animation:flip${i} ${dur}s ease-out infinite;}\n`;
  });

  let body = cardFrame(W, H, p);
  body += cardHeader("stack", cmd, p);
  body += `<line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${p.border}" stroke-width="1"/>`;

  tools.forEach((tool, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = padX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const cx = x + tileW / 2;
    const iconSize = 34;

    body +=
      `<g class="tile${i}">` +
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${tileW.toFixed(1)}" height="${tileH}" rx="10" fill="${p.tileBg}" stroke="${p.tileBorder}" stroke-width="1.2"/>` +
      `<rect x="${(x + tileW - 14).toFixed(1)}" y="${(y + 9).toFixed(1)}" width="5" height="5" rx="1.2" fill="${p.squares[2]}"/>` +
      renderIcon(tool.icon, cx - iconSize / 2, y + 22, iconSize, theme, p) +
      `<text x="${cx.toFixed(1)}" y="${(y + 84).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="400" fill="${p.text}">${esc(tool.name)}</text>` +
      `</g>`;
  });

  return wrapSvg({
    width: W,
    height: H,
    title: `Tech stack: ${tools.map((t) => t.name).join(", ")}`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 4. STATS CARD (630 x 370, half width)
// ---------------------------------------------------------------------------
async function renderStatsCard(config, ghData, theme) {
  const W = 630;
  const H = 370;
  const p = config.palette[theme];
  const dur = 12;

  const items = [
    { label: "Commits", value: ghData.stats.commits },
    { label: "PRs", value: ghData.stats.prs },
    { label: "Issues", value: ghData.stats.issues },
    { label: "Stars", value: ghData.stats.stars },
    { label: "Repos", value: ghData.stats.repos },
  ];

  const regChars =
    "github --all-timeSample data" + items.map((i) => i.label).join("");
  const boldChars =
    "stats" + items.map((i) => formatNumber(i.value)).join("");
  const fontCss = await getSubsetFontCss(regChars, boldChars);

  const maxBlocks = 10;
  const blockW = 68;
  const blockH = 14;
  const blockGap = 4;
  const pitch = blockH + blockGap;
  const baseY = 310;
  const colPositions = [82, 198, 315, 432, 548];

  let css = fontCss + "\n";
  let body = cardFrame(W, H, p);
  body += cardHeader("stats", "github --all-time", p, {
    width: W,
    sampleBadge: ghData.isSample,
  });
  body += `<line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${p.border}" stroke-width="1"/>`;

  // Subtle horizontal guide lines
  for (let g = 0; g < 4; g++) {
    const gy = baseY - g * 54;
    body += `<line x1="34" y1="${gy}" x2="${W - 34}" y2="${gy}" stroke="${p.border}" stroke-width="1" stroke-dasharray="3 4" opacity="0.55"/>`;
  }

  let animIdx = 0;
  items.forEach((item, ci) => {
    const cx = colPositions[ci];
    const x = cx - blockW / 2;
    const count =
      item.value <= 0
        ? 0
        : Math.max(
            1,
            Math.min(
              maxBlocks,
              Math.round(1 + Math.log10(item.value + 1) * 2.75)
            )
          );

    // Draw faint background slots for visual grid consistency
    for (let s = 0; s < maxBlocks; s++) {
      const sy = baseY - (s + 1) * pitch + blockGap;
      body += `<rect x="${x}" y="${sy}" width="${blockW}" height="${blockH}" rx="3.2" fill="${p.squares[0]}" opacity="0.35"/>`;
    }

    const colBaseTime = 2.5 + ci * 3.2;

    if (count === 0) {
      const sy = baseY - pitch + blockGap;
      body += `<rect x="${x}" y="${sy}" width="${blockW}" height="${blockH}" rx="3.2" fill="${p.squares[0]}"/>`;
    } else {
      for (let b = 0; b < count; b++) {
        const sy = baseY - (b + 1) * pitch + blockGap;
        const shadeIdx = Math.min(
          4,
          1 + Math.floor((b / Math.max(1, count - 1)) * 3)
        );
        const fill = p.squares[shadeIdx];
        const t0 = (colBaseTime + b * 0.95).toFixed(2);
        const t1 = (parseFloat(t0) + 2.4).toFixed(2);
        const cls = `sb${animIdx++}`;
        css +=
          `@keyframes ${cls}{0%,${t0}%{opacity:0;transform:translateY(-24px);}` +
          `${t1}%,88%{opacity:1;transform:translateY(0);}` +
          `94%,100%{opacity:0;transform:translateY(-24px);}}\n` +
          `.${cls}{animation:${cls} ${dur}s cubic-bezier(0.22,1,0.36,1) infinite;}\n`;
        body += `<rect class="${cls}" x="${x}" y="${sy}" width="${blockW}" height="${blockH}" rx="3.2" fill="${fill}"/>`;
      }
    }

    // Number on top of tower
    const topY = baseY - Math.max(1, count) * pitch - 10;
    const tNum0 = (colBaseTime + count * 0.95 + 1.0).toFixed(2);
    const tNum1 = (parseFloat(tNum0) + 2.4).toFixed(2);
    css +=
      `@keyframes sn${ci}{0%,${tNum0}%{opacity:0;transform:translateY(6px);}` +
      `${tNum1}%,88%{opacity:1;transform:translateY(0);}` +
      `94%,100%{opacity:0;transform:translateY(6px);}}\n` +
      `.sn${ci}{animation:sn${ci} ${dur}s ease-out infinite;}\n`;

    body += `<text class="sn${ci}" x="${cx}" y="${topY}" text-anchor="middle" font-size="16.5" font-weight="700" fill="${p.text}">${esc(formatNumber(item.value))}</text>`;
    body += `<text x="${cx}" y="${baseY + 28}" text-anchor="middle" font-size="12.5" font-weight="400" fill="${p.secondary}">${esc(item.label)}</text>`;
  });

  return wrapSvg({
    width: W,
    height: H,
    title: `GitHub stats: ${items.map((i) => `${i.label} ${i.value}`).join(", ")}`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 5. LANGUAGES CARD (630 x 370, half width, 10x10 grid = 100 squares)
// ---------------------------------------------------------------------------
function allocate100Squares(rawLangs) {
  const positive = (rawLangs || []).filter((l) => l.size > 0);
  if (!positive.length) {
    return [{ name: "No code data", pct: 100 }];
  }
  const sorted = [...positive].sort((a, b) => b.size - a.size);
  const top = sorted.slice(0, 6);
  const restSize = sorted.slice(6).reduce((s, l) => s + l.size, 0);
  if (restSize > 0) {
    top.push({ name: "Other", size: restSize });
  }

  const total = top.reduce((s, l) => s + l.size, 0);
  const exact = top.map((l) => ({
    name: l.name,
    raw: (l.size / total) * 100,
  }));
  const floored = exact.map((e) => ({
    name: e.name,
    pct: Math.floor(e.raw),
    rem: e.raw - Math.floor(e.raw),
  }));
  let missing = 100 - floored.reduce((s, e) => s + e.pct, 0);
  const byRem = [...floored].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < missing; i++) {
    byRem[i % byRem.length].pct++;
  }
  return floored.filter((e) => e.pct > 0);
}

async function renderLanguagesCard(config, ghData, theme) {
  const W = 630;
  const H = 370;
  const p = config.palette[theme];
  const dur = 12;

  const slices = allocate100Squares(ghData.languages);
  const langColors =
    theme === "dark"
      ? ["#38E8FF", "#0EA5E9", "#818CF8", "#2DD4BF", "#F59E0B", "#FB7185", "#64748B"]
      : ["#0284C7", "#0EA5E9", "#4F46E5", "#0D9488", "#D97706", "#E11D48", "#64748B"];

  const regChars =
    "100 squares · 1% eachSample data1 square = 1% of public code" +
    slices.map((s) => s.name + `${s.pct}%`).join("");
  const boldChars = "languages" + slices.map((s) => `${s.pct}%`).join("");
  const fontCss = await getSubsetFontCss(regChars, boldChars);

  const buckets = 25;
  let css = fontCss + "\n";
  for (let b = 0; b < buckets; b++) {
    const t0 = (2 + (b / buckets) * 22).toFixed(2);
    const t1 = (parseFloat(t0) + 2.4).toFixed(2);
    css +=
      `@keyframes lq${b}{0%,${t0}%{opacity:0;transform:scale(0.3);}` +
      `${t1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0;transform:scale(0.3);}}\n` +
      `.lq${b}{transform-box:fill-box;transform-origin:center;animation:lq${b} ${dur}s ease-out infinite;}\n`;
  }

  let body = cardFrame(W, H, p);
  body += cardHeader("languages", "100 squares · 1% each", p, {
    width: W,
    sampleBadge: ghData.isSample,
  });
  body += `<line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${p.border}" stroke-width="1"/>`;

  // Flatten 100 cells
  const cellColors = [];
  slices.forEach((s, idx) => {
    const c = langColors[idx % langColors.length];
    for (let k = 0; k < s.pct; k++) cellColors.push(c);
  });

  const gx0 = 34;
  const gy0 = 80;
  const pitch = 25.5;
  const size = 21.5;

  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = (gx0 + c * pitch).toFixed(1);
    const y = (gy0 + r * pitch).toFixed(1);
    const bucket = Math.min(buckets - 1, Math.floor((i / 100) * buckets));
    body += `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="4" fill="${p.squares[0]}" opacity="0.45"/>`;
    body += `<rect class="lq${bucket}" x="${x}" y="${y}" width="${size}" height="${size}" rx="4" fill="${cellColors[i] || p.squares[0]}"/>`;
  }

  // Legend on right side
  const lx = 320;
  const ly0 = 96;
  const lGap = 34;
  slices.forEach((s, idx) => {
    const y = ly0 + idx * lGap;
    const col = langColors[idx % langColors.length];
    const displayName = s.name.length > 18 ? s.name.slice(0, 17) + "…" : s.name;
    const bucket = Math.min(buckets - 1, Math.floor(((idx + 1) / (slices.length + 1)) * buckets));
    body +=
      `<g class="lq${bucket}">` +
      `<rect x="${lx}" y="${y - 11}" width="13" height="13" rx="3" fill="${col}"/>` +
      `<text x="${lx + 22}" y="${y}" font-size="13.5" font-weight="400" fill="${p.text}">${esc(displayName)}</text>` +
      `<text x="${W - 34}" y="${y}" text-anchor="end" font-size="13.5" font-weight="700" fill="${p.secondary}">${s.pct}%</text>` +
      `</g>`;
  });

  body += `<text x="${lx}" y="${H - 34}" font-size="11.5" font-weight="400" fill="${p.secondary}">1 square = 1% of public code</text>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Languages: ${slices.map((s) => `${s.name} ${s.pct}%`).join(", ")}`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 6. STREAK CARD (1280 x 320)
// ---------------------------------------------------------------------------
async function renderStreakCard(config, ghData, theme) {
  const W = 1280;
  const H = 320;
  const p = config.palette[theme];
  const dur = 14;

  const weeks = ghData.calendar.weeks || [];
  const totalContrib = ghData.calendar.totalContributions || 0;
  const st = computeStreaks(weeks);

  const yearRange =
    st.firstDate && st.lastDate
      ? `${formatMonthYear(st.firstDate)} – ${formatMonthYear(st.lastDate)}`
      : "Past 52 weeks";
  const curRange =
    st.currentLen > 0
      ? `${formatShortDate(st.currentStart)} – ${formatShortDate(st.currentEnd)}`
      : "No active streak";
  const longRange =
    st.longestLen > 0
      ? `${formatShortDate(st.longestStart)} – ${formatShortDate(st.longestEnd)}`
      : "No contributions yet";

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  // Collect month labels at week transitions (skip partial opening month if next month starts within 2 weeks)
  const monthLabels = [];
  let lastMonth = -1;
  weeks.forEach((w, wi) => {
    const first = w[0];
    if (!first?.date) return;
    const m = parseInt(first.date.split("-")[1], 10) - 1;
    if (m !== lastMonth) {
      if (monthLabels.length === 1 && wi - monthLabels[0].wi < 3) {
        monthLabels[0] = { wi, label: months[m] };
      } else if (monthLabels.length === 0 || wi - monthLabels[monthLabels.length - 1].wi >= 3) {
        monthLabels.push({ wi, label: months[m] });
      }
      lastMonth = m;
    }
  });

  const regChars =
    "52 weeksSample dataLessMoreLongest streakTotal contributionsCurrent streak" +
    yearRange +
    curRange +
    longRange +
    monthLabels.map((m) => m.label).join("");
  const boldChars =
    "streakdays" +
    formatNumber(totalContrib) +
    `${st.currentLen} days` +
    `${st.longestLen} days`;
  const fontCss = await getSubsetFontCss(regChars, boldChars);

  const gx0 = 34;
  const gy0 = 104;
  const weekCount = Math.max(1, weeks.length);
  const availW = 838;
  const pitch = Math.min(16, availW / weekCount);
  const sqSize = Math.max(9.5, pitch - 3.2);

  // Longest streak highlight color (vivid luminous cyan/amber contrast)
  const streakGlow = theme === "dark" ? "#FDE047" : "#F59E0B";
  const streakGlowStroke = theme === "dark" ? "#FEF08A" : "#B45309";

  const weekBuckets = 26;
  let css = fontCss + "\n";

  for (let b = 0; b < weekBuckets; b++) {
    const t0 = (1.5 + (b / weekBuckets) * 16).toFixed(2);
    const t1 = (parseFloat(t0) + 2.2).toFixed(2);
    css +=
      `@keyframes wk${b}{0%,${t0}%{opacity:0;transform:scale(0.35);}` +
      `${t1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0;transform:scale(0.35);}}\n` +
      `.wk${b}{transform-box:fill-box;transform-origin:center;animation:wk${b} ${dur}s ease-out infinite;}\n`;
  }

  // Longest streak day-by-day light-up keyframes (22% -> 46%)
  const streakSteps = Math.max(1, Math.min(st.longestLen, 35));
  for (let s = 0; s < streakSteps; s++) {
    const t0 = (22 + (s / streakSteps) * 24).toFixed(2);
    const tPeak = (parseFloat(t0) + 1.8).toFixed(2);
    const tSettle = (parseFloat(t0) + 3.4).toFixed(2);
    css +=
      `@keyframes stDay${s}{` +
      `0%,${t0}%{opacity:0;transform:scale(0.6);}` +
      `${tPeak}%{opacity:1;transform:scale(1.22);}` +
      `${tSettle}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0;transform:scale(0.6);}}\n` +
      `.std${s}{transform-box:fill-box;transform-origin:center;animation:stDay${s} ${dur}s ease-out infinite;}\n`;
  }

  let body = cardFrame(W, H, p);
  body += cardHeader("streak", "52 weeks", p, {
    width: W,
    sampleBadge: ghData.isSample,
  });
  body += `<line x1="28" y1="54" x2="${W - 28}" y2="54" stroke="${p.border}" stroke-width="1"/>`;

  // Month labels
  for (const ml of monthLabels) {
    const mx = (gx0 + ml.wi * pitch).toFixed(1);
    body += `<text x="${mx}" y="${gy0 - 12}" font-size="11" font-weight="400" fill="${p.secondary}">${esc(ml.label)}</text>`;
  }

  // Contribution squares + longest streak overlay squares
  let calSvg = "";
  let streakSvg = "";
  weeks.forEach((week, wi) => {
    const bucket = Math.min(
      weekBuckets - 1,
      Math.floor((wi / weekCount) * weekBuckets)
    );
    week.forEach((day, di) => {
      const x = (gx0 + wi * pitch).toFixed(1);
      const y = (gy0 + di * pitch).toFixed(1);
      const fill = p.squares[Math.max(0, Math.min(4, day.level || 0))];

      if (day.level === 0) {
        calSvg += `<rect x="${x}" y="${y}" width="${sqSize.toFixed(1)}" height="${sqSize.toFixed(1)}" rx="2.5" fill="${fill}"/>`;
      } else {
        calSvg += `<rect x="${x}" y="${y}" width="${sqSize.toFixed(1)}" height="${sqSize.toFixed(1)}" rx="2.5" fill="${p.squares[0]}"/>`;
        calSvg += `<rect class="wk${bucket}" x="${x}" y="${y}" width="${sqSize.toFixed(1)}" height="${sqSize.toFixed(1)}" rx="2.5" fill="${fill}"/>`;
      }

      if (st.longestDates.has(day.date)) {
        const ord = st.longestOrder.get(day.date) || 0;
        const stepIdx = Math.min(
          streakSteps - 1,
          Math.floor((ord / Math.max(1, st.longestLen)) * streakSteps)
        );
        streakSvg += `<rect class="std${stepIdx}" x="${x}" y="${y}" width="${sqSize.toFixed(1)}" height="${sqSize.toFixed(1)}" rx="2.5" fill="${streakGlow}" stroke="${streakGlowStroke}" stroke-width="0.9"/>`;
      }
    });
  });

  body += `<g>${calSvg}</g><g>${streakSvg}</g>`;

  // Legend below graph
  const legY = gy0 + 7 * pitch + 26;
  body += `<rect x="${gx0}" y="${legY - 10}" width="11" height="11" rx="2.2" fill="${streakGlow}" stroke="${streakGlowStroke}" stroke-width="0.8"/>`;
  body += `<text x="${gx0 + 18}" y="${legY}" font-size="11.5" font-weight="400" fill="${p.secondary}">Longest streak</text>`;

  const scaleX = gx0 + weekCount * pitch - 132;
  body += `<text x="${scaleX}" y="${legY}" font-size="11" font-weight="400" fill="${p.secondary}">Less</text>`;
  for (let l = 0; l < 5; l++) {
    body += `<rect x="${(scaleX + 34 + l * 14).toFixed(1)}" y="${legY - 9.5}" width="11" height="11" rx="2.2" fill="${p.squares[l]}"/>`;
  }
  body += `<text x="${(scaleX + 108).toFixed(1)}" y="${legY}" font-size="11" font-weight="400" fill="${p.secondary}">More</text>`;

  // Right stats panel
  const divX = 898;
  body += `<line x1="${divX}" y1="74" x2="${divX}" y2="${H - 28}" stroke="${p.border}" stroke-width="1"/>`;

  const statX = divX + 32;
  const statsBlocks = [
    {
      y: 102,
      val: formatNumber(totalContrib),
      label: "Total contributions",
      sub: yearRange,
      color: p.text,
      cls: "wk10",
    },
    {
      y: 184,
      val: `${st.currentLen} ${st.currentLen === 1 ? "day" : "days"}`,
      label: "Current streak",
      sub: curRange,
      color: p.accent,
      cls: "wk16",
    },
    {
      y: 266,
      val: `${st.longestLen} ${st.longestLen === 1 ? "day" : "days"}`,
      label: "Longest streak",
      sub: longRange,
      color: streakGlow,
      cls: "wk22",
    },
  ];

  for (const sb of statsBlocks) {
    body +=
      `<g class="${sb.cls}">` +
      `<text x="${statX}" y="${sb.y}" font-size="24" font-weight="700" fill="${sb.color}">${esc(sb.val)}</text>` +
      `<text x="${statX}" y="${sb.y + 20}" font-size="12.5" font-weight="400" fill="${p.text}">${esc(sb.label)}</text>` +
      `<text x="${statX}" y="${sb.y + 37}" font-size="11.5" font-weight="400" fill="${p.secondary}">${esc(sb.sub)}</text>` +
      `</g>`;
  }

  return wrapSvg({
    width: W,
    height: H,
    title: `Contribution streak: ${totalContrib} total, ${st.currentLen}-day current, ${st.longestLen}-day longest`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 7a. PROJECTS HEADING CARD (1280 x 62)
// ---------------------------------------------------------------------------
async function renderProjectsHeadingCard(config, theme) {
  const W = 1280;
  const H = 62;
  const p = config.palette[theme];
  const dur = 11;
  const cmd = `ls ~/repos · ${config.projects.length} featured`;
  const fontCss = await getSubsetFontCss(cmd, "projects");

  let css = fontCss + "\n";
  for (let i = 0; i < 8; i++) {
    const t0 = (3 + i * 2.2).toFixed(2);
    const t1 = (parseFloat(t0) + 3.0).toFixed(2);
    css +=
      `@keyframes ph${i}{0%,${t0}%{opacity:0.25;transform:scale(0.5);}` +
      `${t1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0.25;transform:scale(0.5);}}\n` +
      `.ph${i}{transform-box:fill-box;transform-origin:center;animation:ph${i} ${dur}s ease-out infinite;}\n`;
  }

  let body = cardFrame(W, H, p);
  body +=
    `<rect x="28" y="25" width="10" height="10" rx="2.5" fill="${p.accent}"/>` +
    `<text x="48" y="35" font-size="14" font-weight="700" fill="${p.text}">projects</text>` +
    `<text x="132" y="35" font-size="12.5" font-weight="400" fill="${p.secondary}">${esc(cmd)}</text>`;

  for (let i = 0; i < 8; i++) {
    const x = W - 28 - (8 - i) * 16;
    const fill = p.squares[(i % 4) + 1];
    body += `<rect class="ph${i}" x="${x}" y="25" width="11" height="11" rx="2.4" fill="${fill}"/>`;
  }

  return wrapSvg({
    width: W,
    height: H,
    title: "Featured projects",
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 7b. PROJECT CARD (630 x 214, half width, individually linked in README)
// ---------------------------------------------------------------------------
async function renderProjectCard(config, project, index, theme) {
  const W = 630;
  const H = 214;
  const p = config.palette[theme];
  const dur = 11;

  const descLines = wrapText(project.description, 58, 2);
  const tags = (project.tags || []).slice(0, 3);
  const regChars =
    descLines.join("") + project.language + tags.join("") + "↗";
  const boldChars = project.name;
  const fontCss = await getSubsetFontCss(regChars, boldChars);

  let css = fontCss + "\n";
  const offset = index * 1.5;
  for (let i = 0; i < 6; i++) {
    const t0 = (2 + offset + i * 2.4).toFixed(2);
    const t1 = (parseFloat(t0) + 3.0).toFixed(2);
    css +=
      `@keyframes pr${i}{0%,${t0}%{opacity:0;transform:translateY(5px);}` +
      `${t1}%,88%{opacity:1;transform:translateY(0);}` +
      `94%,100%{opacity:0;transform:translateY(5px);}}\n` +
      `.pr${i}{animation:pr${i} ${dur}s ease-out infinite;}\n`;
  }
  for (let sq = 0; sq < 8; sq++) {
    const t0 = (2 + offset + sq * 1.6).toFixed(2);
    const t1 = (parseFloat(t0) + 2.6).toFixed(2);
    css +=
      `@keyframes psq${sq}{0%,${t0}%{opacity:0.2;transform:scale(0.4);}` +
      `${t1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0.2;transform:scale(0.4);}}\n` +
      `.psq${sq}{transform-box:fill-box;transform-origin:center;animation:psq${sq} ${dur}s ease-out infinite;}\n`;
  }

  let body = cardFrame(W, H, p);

  // Left accent bar of stacked squares
  for (let s = 0; s < 4; s++) {
    body += `<rect class="psq${s}" x="24" y="${28 + s * 14}" width="8" height="10" rx="2" fill="${p.squares[4 - s]}"/>`;
  }

  // Mini 4x2 decorative square matrix in top right
  const rand = seededRandom(100 + index * 37);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const sqIdx = r * 4 + c;
      const lvl = 1 + Math.floor(rand() * 4);
      body += `<rect class="psq${sqIdx}" x="${W - 84 + c * 14}" y="${26 + r * 14}" width="10" height="10" rx="2.2" fill="${p.squares[lvl]}"/>`;
    }
  }

  // Repo title
  const displayName =
    project.name.length > 36 ? project.name.slice(0, 35) + "…" : project.name;
  body += `<text class="pr0" x="46" y="45" font-size="17" font-weight="700" fill="${p.text}">${esc(displayName)}</text>`;

  // Description lines
  descLines.forEach((line, li) => {
    body += `<text class="pr${li + 1}" x="46" y="${84 + li * 23}" font-size="13.5" font-weight="400" fill="${p.secondary}">${esc(line)}</text>`;
  });

  // Bottom divider
  body += `<line x1="28" y1="150" x2="${W - 28}" y2="150" stroke="${p.border}" stroke-width="1"/>`;

  // Language dot + name
  const langCol = project.languageColor || p.accent;
  body +=
    `<g class="pr3">` +
    `<circle cx="38" cy="180" r="5.5" fill="${langCol}"/>` +
    `<text x="52" y="184.5" font-size="13" font-weight="400" fill="${p.text}">${esc(project.language)}</text>` +
    `</g>`;

  // Tag pills right-aligned
  let tagCursor = W - 28;
  const tagNodes = [];
  for (let ti = tags.length - 1; ti >= 0; ti--) {
    const tag = tags[ti];
    const pillW = Math.max(48, tag.length * 7.6 + 20);
    tagCursor -= pillW;
    tagNodes.push(
      `<g class="pr4">` +
        `<rect x="${tagCursor.toFixed(1)}" y="168" width="${pillW.toFixed(1)}" height="24" rx="6" fill="${p.tileBg}" stroke="${p.tileBorder}" stroke-width="1"/>` +
        `<text x="${(tagCursor + pillW / 2).toFixed(1)}" y="183.5" text-anchor="middle" font-size="11.5" font-weight="400" fill="${p.secondary}">${esc(tag)}</text>` +
        `</g>`
    );
    tagCursor -= 8;
  }
  body += tagNodes.join("");

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 8. LINK BUTTON CARD (305 x 78, rendered at 23% width)
// ---------------------------------------------------------------------------
async function renderLinkCard(config, link, index, theme) {
  const W = 305;
  const H = 78;
  const p = config.palette[theme];
  const dur = 11;

  const fontCss = await getSubsetFontCss(link.handle + "↗", link.label);
  const t0 = (2 + index * 3.2).toFixed(2);
  const t1 = (parseFloat(t0) + 3.2).toFixed(2);

  let css =
    fontCss +
    "\n" +
    `@keyframes lnkIn{0%,${t0}%{opacity:0;transform:translateY(5px);}` +
    `${t1}%,88%{opacity:1;transform:translateY(0);}` +
    `94%,100%{opacity:0;transform:translateY(5px);}}\n` +
    `.lnk{animation:lnkIn ${dur}s ease-out infinite;}\n`;

  for (let s = 0; s < 3; s++) {
    const st0 = (parseFloat(t0) + s * 1.6).toFixed(2);
    const st1 = (parseFloat(st0) + 2.4).toFixed(2);
    css +=
      `@keyframes lsq${s}{0%,${st0}%{opacity:0.2;transform:scale(0.4);}` +
      `${st1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0.2;transform:scale(0.4);}}\n` +
      `.lsq${s}{transform-box:fill-box;transform-origin:center;animation:lsq${s} ${dur}s ease-out infinite;}\n`;
  }

  let body = cardFrame(W, H, p);

  // Icon box
  body +=
    `<g class="lnk">` +
    `<rect x="16" y="16" width="46" height="46" rx="10" fill="${p.tileBg}" stroke="${p.tileBorder}" stroke-width="1.2"/>` +
    renderIcon(link.icon, 28, 28, 22, theme, p) +
    `<text x="76" y="36" font-size="14.5" font-weight="700" fill="${p.text}">${esc(link.label)}</text>` +
    `<text x="76" y="55" font-size="11.5" font-weight="400" fill="${p.secondary}">${esc(link.handle)}</text>` +
    `</g>`;

  // 3 stacked mini accent squares on far right
  for (let s = 0; s < 3; s++) {
    body += `<rect class="lsq${s}" x="${W - 26}" y="${22 + s * 13}" width="8" height="8" rx="2" fill="${p.squares[4 - s]}"/>`;
  }

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} (${link.handle})`,
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// 9. FOOTER CARD (1280 x 128)
// ---------------------------------------------------------------------------
async function renderFooterCard(config, theme) {
  const W = 1280;
  const H = 128;
  const p = config.palette[theme];
  const dur = 11;

  const cmd = "git push origin main";
  const repoTag = `${config.username}/${config.username} · main`;
  const doneMsg = "Everything up-to-date";

  const fontCss = await getSubsetFontCss(
    repoTag + "$",
    cmd + doneMsg + "$"
  );

  const sqCount = 40;
  const barX0 = 32;
  const pitch = (W - 64) / sqCount; // 30.4px
  const sqW = pitch - 5.4;
  const sqH = 14;
  const barY = 58;

  let css = fontCss + "\n";
  for (let i = 0; i < sqCount; i++) {
    const t0 = (3 + (i / sqCount) * 28).toFixed(2);
    const t1 = (parseFloat(t0) + 2.0).toFixed(2);
    css +=
      `@keyframes fp${i}{0%,${t0}%{opacity:0;transform:scale(0.35);}` +
      `${t1}%,88%{opacity:1;transform:scale(1);}` +
      `94%,100%{opacity:0;transform:scale(0.35);}}\n` +
      `.fp${i}{transform-box:fill-box;transform-origin:center;animation:fp${i} ${dur}s ease-out infinite;}\n`;
  }

  css +=
    `@keyframes doneIn{0%,32%{opacity:0;transform:translateX(-6px);}` +
    `37%,88%{opacity:1;transform:translateX(0);}` +
    `94%,100%{opacity:0;transform:translateX(-6px);}}\n` +
    `.doneMsg{animation:doneIn ${dur}s ease-out infinite;}\n`;

  let body = cardFrame(W, H, p);

  // Command line
  body +=
    `<text x="32" y="39" font-size="14.5" font-weight="700" fill="${p.accent}">$</text>` +
    `<text x="48" y="39" font-size="14.5" font-weight="700" fill="${p.text}">${esc(cmd)}</text>` +
    `<text x="${W - 32}" y="39" text-anchor="end" font-size="12.5" font-weight="400" fill="${p.secondary}">${esc(repoTag)}</text>`;

  // Progress bar of 40 squares
  let baseBar = "";
  let fillBar = "";
  for (let i = 0; i < sqCount; i++) {
    const x = (barX0 + i * pitch).toFixed(1);
    const shadeIdx = Math.min(4, 1 + Math.floor((i / sqCount) * 4));
    baseBar += `<rect x="${x}" y="${barY}" width="${sqW.toFixed(1)}" height="${sqH}" rx="3.2" fill="${p.squares[0]}"/>`;
    fillBar += `<rect class="fp${i}" x="${x}" y="${barY}" width="${sqW.toFixed(1)}" height="${sqH}" rx="3.2" fill="${p.squares[shadeIdx]}"/>`;
  }
  body += `<g>${baseBar}</g><g>${fillBar}</g>`;

  // "Everything up-to-date" message
  body +=
    `<g class="doneMsg">` +
    `<rect x="32" y="92" width="10" height="10" rx="2.5" fill="${p.squares[4]}"/>` +
    `<text x="50" y="101.5" font-size="13.5" font-weight="700" fill="${p.accent}">${esc(doneMsg)}</text>` +
    `</g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: "git push origin main — Everything up-to-date",
    css,
    body,
  });
}

// ---------------------------------------------------------------------------
// README.md Generator (<picture> with prefers-color-scheme)
// ---------------------------------------------------------------------------
function pictureTag(cardBase, alt, width) {
  return (
    `<picture>\n` +
    `    <source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${cardBase}-dark.svg" />\n` +
    `    <source media="(prefers-color-scheme: light)" srcset="./profile/cards/${cardBase}-light.svg" />\n` +
    `    <img src="./profile/cards/${cardBase}-dark.svg" alt="${esc(alt)}" width="${width}" />\n` +
    `  </picture>`
  );
}

function linkedPictureTag(url, cardBase, alt, width) {
  return (
    `<a href="${esc(url)}">\n` +
    `    ${pictureTag(cardBase, alt, width).replace(/\n/g, "\n  ")}\n` +
    `  </a>`
  );
}

function buildReadme(config) {
  const sections = [];

  // 1. Header
  sections.push(
    `<p align="center">\n  ${pictureTag(
      "header",
      `${config.fullName} (${config.username}) — ${config.role}`,
      "100%"
    )}\n</p>`
  );

  // 2. About
  sections.push(
    `<p align="center">\n  ${pictureTag(
      "about",
      `About ${config.fullName} as a git log`,
      "100%"
    )}\n</p>`
  );

  // 3. Stack
  sections.push(
    `<p align="center">\n  ${pictureTag(
      "stack",
      `Tech stack: ${config.stack.map((s) => s.name).join(", ")}`,
      "100%"
    )}\n</p>`
  );

  // 4 & 5. Stats + Languages pair (49% each)
  sections.push(
    `<p align="center">\n` +
      `  ${pictureTag("stats", `${config.username} GitHub statistics`, "49%")}\n` +
      `  ${pictureTag("languages", `${config.username} top programming languages`, "49%")}\n` +
      `</p>`
  );

  // 6. Streak
  sections.push(
    `<p align="center">\n  ${pictureTag(
      "streak",
      `${config.username} GitHub contribution graph and streak`,
      "100%"
    )}\n</p>`
  );

  // 7. Projects heading + 2x2 paired project cards (49% each)
  sections.push(
    `<p align="center">\n  ${pictureTag(
      "projects-heading",
      "Featured projects",
      "100%"
    )}\n</p>`
  );

  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2);
    const items = pair.map((proj, j) =>
      linkedPictureTag(
        proj.url,
        `project-${i + j}`,
        `${proj.name} — ${proj.description}`,
        "49%"
      )
    );
    sections.push(`<p align="center">\n  ${items.join("\n  ")}\n</p>`);
  }

  // 8. Links row (23% each)
  const linkItems = config.links.map((lnk, i) =>
    linkedPictureTag(
      lnk.url,
      `link-${i}`,
      `${lnk.label}: ${lnk.handle}`,
      "23%"
    )
  );
  sections.push(`<p align="center">\n  ${linkItems.join("\n  ")}\n</p>`);

  // 9. Footer
  sections.push(
    `<p align="center">\n  ${pictureTag(
      "footer",
      "git push origin main — Everything up-to-date",
      "100%"
    )}\n</p>`
  );

  return sections.join("\n\n") + "\n";
}

// ---------------------------------------------------------------------------
// Basic SVG structural & GitHub-policy validation
// ---------------------------------------------------------------------------
function validateSvg(name, svg) {
  const errors = [];
  if (!svg.startsWith("<svg ") || !svg.trimEnd().endsWith("</svg>")) {
    errors.push("Missing root <svg>...</svg>");
  }
  if (/<script\b/i.test(svg)) {
    errors.push("Contains disallowed <script> tag");
  }
  if (/\bon[a-z]+\s*=/i.test(svg)) {
    errors.push("Contains disallowed inline event handler");
  }
  if (/url\(\s*['"]?https?:/i.test(svg) || /href=['"]https?:/i.test(svg)) {
    errors.push("Contains external HTTP reference inside SVG");
  }
  // Check tag balance for major containers
  const openG = (svg.match(/<g[\s>]/g) || []).length;
  const closeG = (svg.match(/<\/g>/g) || []).length;
  if (openG !== closeG) {
    errors.push(`Unbalanced <g> tags (${openG} open vs ${closeG} close)`);
  }
  const openText = (svg.match(/<text[\s>]/g) || []).length;
  const closeText = (svg.match(/<\/text>/g) || []).length;
  if (openText !== closeText) {
    errors.push(`Unbalanced <text> tags (${openText} open vs ${closeText} close)`);
  }
  if (errors.length) {
    throw new Error(`Invalid SVG "${name}": ${errors.join("; ")}`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
async function main() {
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const ghData = loadGithubData(config);
  const avatarGrid = await loadAvatarGrid(config);

  fs.mkdirSync(cardsDir, { recursive: true });

  const outputs = [];

  for (const theme of ["light", "dark"]) {
    outputs.push([`header-${theme}.svg`, await renderHeaderCard(config, avatarGrid, theme)]);
    outputs.push([`about-${theme}.svg`, await renderAboutCard(config, theme)]);
    outputs.push([`stack-${theme}.svg`, await renderStackCard(config, theme)]);
    outputs.push([`stats-${theme}.svg`, await renderStatsCard(config, ghData, theme)]);
    outputs.push([`languages-${theme}.svg`, await renderLanguagesCard(config, ghData, theme)]);
    outputs.push([`streak-${theme}.svg`, await renderStreakCard(config, ghData, theme)]);
    outputs.push([`projects-heading-${theme}.svg`, await renderProjectsHeadingCard(config, theme)]);

    for (let i = 0; i < config.projects.length; i++) {
      outputs.push([
        `project-${i}-${theme}.svg`,
        await renderProjectCard(config, config.projects[i], i, theme),
      ]);
    }
    for (let i = 0; i < config.links.length; i++) {
      outputs.push([
        `link-${i}-${theme}.svg`,
        await renderLinkCard(config, config.links[i], i, theme),
      ]);
    }
    outputs.push([`footer-${theme}.svg`, await renderFooterCard(config, theme)]);
  }

  for (const [fileName, svg] of outputs) {
    validateSvg(fileName, svg);
    fs.writeFileSync(path.join(cardsDir, fileName), svg, "utf8");
  }

  const readme = buildReadme(config);
  fs.writeFileSync(readmePath, readme, "utf8");

  console.log(
    `Rendered and validated ${outputs.length} SVG cards (${ghData.isSample ? "sample data" : "live GitHub data"}) and wrote README.md.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
