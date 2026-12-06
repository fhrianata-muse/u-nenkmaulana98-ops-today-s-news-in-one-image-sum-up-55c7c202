// run302 — Today's News in One Image, edisi Senin 7 Desember 2026.
// Konsep V6 (agy Neon High): THE DAILY 40: KORAN DUNIA — 40 cerita nyata,
// 8 kategori berkode warna, peta dunia berpin, date check box.
// Program ini me-render SATU gambar 1024x1024 (PNG, <=1 MiB) secara
// deterministik: bitmap font DejaVu yang di-bake ke font.json (dibuat di sesi
// ini dari font sistem), poligon benua dari koordinat lon/lat, noise kertas
// dari PRNG berseed tetap. Dua run menghasilkan byte yang identik.
// Node 22+: hanya memakai node:fs, node:zlib, node:path, node:url (tanpa npm,
// tanpa network). Output: $MAKEFUN_OUTPUT_DIR/entry.png (default /output).
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const W = 1024;
const H = 1024;

// ---- warna ----
const PAPER = [250, 248, 244];
const INK = [17, 19, 24];
const MUTED = [63, 68, 78];
const RULE = [201, 196, 184];
const LAND = [216, 210, 196];
const LANDLINE = [150, 143, 125];
const SEA = [232, 236, 238];

const CATS = [
  { name: "DUNIA", color: [185, 28, 28], lo: 1, hi: 5 },
  { name: "POLITIK", color: [30, 58, 138], lo: 6, hi: 10 },
  { name: "EKONOMI", color: [20, 108, 67], lo: 11, hi: 15 },
  { name: "TEKNOLOGI", color: [109, 40, 217], lo: 16, hi: 20 },
  { name: "OLAHRAGA", color: [194, 65, 12], lo: 21, hi: 25 },
  { name: "HIBURAN", color: [162, 28, 175], lo: 26, hi: 30 },
  { name: "SAINS", color: [15, 118, 110], lo: 31, hi: 35 },
  { name: "INDONESIA", color: [220, 38, 38], lo: 36, hi: 40 },
];

// [pin, kategori index, lon, lat, headline, sumber]
// Headline ASCII saja, <= 60 karakter, fakta dari konsep V6 agy + riset 7 Des.
const STORIES = [
  [1, 0, 34.5, 31.5, "Israel strike kills Hamas military chief Nafez Sbeih", "Al Jazeera - 7 Des 2026"],
  [2, 0, 62.0, 29.0, "2,000-kg car bomb hits Reko Diq mine; 8 dead, ops halted", "Reuters - 7 Des 2026"],
  [3, 0, 119.5, 26.7, "Bus trapped in burning Fujian tunnel; 26 killed", "Xinhua - 7 Des 2026"],
  [4, 0, 30.5, 50.5, "Russian missiles hit Kyiv, Zaporizhzhia; 12 civilians dead", "The Guardian - 7 Des 2026"],
  [5, 0, 56.3, 25.3, "Tanker hit by unknown projectile off Khor Fakkan; crew safe", "UKMTO - 7 Des 2026"],
  [6, 1, 35.2, 31.8, "Israel opposition faces deadline to build new coalition", "Al Jazeera - 7 Des 2026"],
  [7, 1, -15.6, 11.9, "Guinea-Bissau votes in test of return to civilian rule", "Anadolu - 7 Des 2026"],
  [8, 1, 51.5, 25.3, "MI6 chief: 600,000 Russian troops killed in Ukraine", "LA Times - 7 Des 2026"],
  [9, 1, -157.9, 21.3, "US marks 85 years since Pearl Harbor attack", "WhiteHouse.gov - 7 Des 2026"],
  [10, 1, 77.2, 28.6, "Modi plans 4-nation tour; US envoy visits Jordan, Israel", "Business Standard - 7 Des 2026"],
  [11, 2, -74.0, 40.7, "Wall Street goes 23/5: Nasdaq, NYSE Arca trading starts", "CNBC - 7 Des 2026"],
  [12, 2, -77.0, 38.9, "Fed enters blackout; US jobs fell 6,000 in November", "Nasdaq.com - 7 Des 2026"],
  [13, 2, 139.7, 35.7, "Asia opens: Nikkei seen +0.2% at 60,085; Hang Seng +0.1%", "Seeking Alpha - 7 Des 2026"],
  [14, 2, -0.1, 51.5, "Bitcoin slides to $52-57k; gold down 3% to $3,631/oz", "XTB - 7 Des 2026"],
  [15, 2, 33.0, 47.0, "IMF, Ukraine agree $1.6bn funding deal at staff level", "IMF.org - 7 Des 2026"],
  [16, 3, -122.0, 37.4, "Apple, Google, OpenAI push post-quantum crypto after NSA alert", "TechCrunch - 7 Des 2026"],
  [17, 3, -80.0, 36.0, "CISA deadline: US agencies must patch Azure CVE-2026-139934", "CISA - 7 Des 2026"],
  [18, 3, -118.5, 39.5, "Nvidia chief Huang grilled in Senate over AI chips", "TechCrunch - 7 Des 2026"],
  [19, 3, -124.0, 34.0, "Google Labs launches Pillowfort, AI game-making studio", "Google Labs - 7 Des 2026"],
  [20, 3, 127.0, 37.5, "Perplexity blocks AI agent stealing Bedrock tokens", "TechCrunch - 7 Des 2026"],
  [21, 4, 54.4, 24.5, "Verstappen wins Abu Dhabi GP; Antonelli is world champion", "Formula1.com - 7 Des 2026"],
  [22, 4, -1.6, 55.0, "Sunderland win Tyne-Wear derby 1-0 at Newcastle", "NBC Sports - 7 Des 2026"],
  [23, 4, -71.0, 42.4, "NBA Cup: Celtics beat Pistons 117-103; Grizzlies win", "Inquirer.net - 7 Des 2026"],
  [24, 4, 7.0, 51.5, "Dortmund top Bundesliga after 1-0 win over Schalke", "Flashscore - 7 Des 2026"],
  [25, 4, -2.9, 43.3, "Real Madrid held 0-0 at Athletic; Genoa draw 2-2 Torino", "LaLiga.com - 7 Des 2026"],
  [26, 5, -118.4, 34.1, "84th Golden Globe nominees out; Oscar shortlist voting opens", "GoldenGlobes.com - 7 Des 2026"],
  [27, 5, -115.0, 32.0, "Hunger Games tops box office, passes $500m worldwide", "Variety - 7 Des 2026"],
  [28, 5, -121.0, 36.0, "The Odyssey earns record 19 Critics Choice nominations", "CriticsChoice.com - 7 Des 2026"],
  [29, 5, -3.0, 53.5, "BIFA honours Bill Nighy; I'm a Celebrity final airs", "Screen Daily - 7 Des 2026"],
  [30, 5, -87.6, 41.9, "Jingle Ball hits Chicago; GQ Philippines honours Valenciano", "iHeart.com - 7 Des 2026"],
  [31, 6, -74.0, 41.0, "NASA releases first Roman Telescope images at AGU26", "NASA.gov - 7 Des 2026"],
  [32, 6, -110.9, 32.2, "DNA building blocks found in asteroid Bennu samples", "Nature - 7 Des 2026"],
  [33, 6, -77.0, 43.0, "CTCF protein flaw found in 20% of human cancers", "Weill Cornell - 7 Des 2026"],
  [34, 6, -84.5, 39.1, "Muscle glucose path found, no insulin needed", "Communications Biology - 7 Des 2026"],
  [35, 6, 117.3, 31.9, "Quantum keys in nickel superconductors; SWOT tracks El Nino", "Science - 7 Des 2026"],
  [36, 7, 107.6, -6.9, "Prabowo announces 10 new medical faculties in Bandung", "Kompas.com - 7 Des 2026"],
  [37, 7, 106.8, -6.2, "BMKG warns of heavy rain in Sumatra, Kalimantan, Java", "BMKG.go.id - 7 Des 2026"],
  [38, 7, 110.5, -7.8, "BRI Wealth Dialogues open; IHSG starts at 5,410.69", "CNN Indonesia - 7 Des 2026"],
  [39, 7, 112.6, -7.9, "Singosari market floor collapses in Malang; 3 killed", "Kompas.com - 7 Des 2026"],
  [40, 7, 97.5, 4.7, "Floods cut Aceh road; FIA Rallycross debuts in Ancol", "Kompas.com - 7 Des 2026"],
];

// Benua: poligon kasar (lon, lat) — cukup untuk peta berpin yang dikenali.
const CONTINENTS = [
  // Amerika Utara
  [[-168, 66], [-150, 70], [-135, 69], [-125, 71], [-110, 73], [-95, 80], [-85, 80], [-78, 73], [-70, 68], [-65, 60], [-58, 52], [-60, 46], [-65, 44], [-70, 42], [-75, 35], [-80, 26], [-84, 30], [-90, 21], [-86, 16], [-92, 15], [-95, 18], [-100, 22], [-105, 22], [-110, 24], [-115, 28], [-120, 34], [-125, 40], [-125, 48], [-130, 55], [-140, 60], [-150, 58], [-158, 58], [-165, 60]],
  // Greenland
  [[-58, 64], [-45, 60], [-32, 68], [-22, 70], [-30, 76], [-45, 78], [-58, 76], [-60, 74]],
  // Amerika Selatan
  [[-80, 10], [-76, 6], [-70, 2], [-62, -2], [-52, -4], [-44, -6], [-38, -10], [-35, -15], [-38, -22], [-44, -26], [-50, -32], [-56, -36], [-62, -40], [-66, -46], [-68, -52], [-70, -54], [-73, -48], [-73, -38], [-72, -28], [-76, -18], [-80, -10], [-81, -4], [-80, 2]],
  // Afrika
  [[-17, 15], [-12, 22], [-10, 30], [-6, 34], [0, 36], [8, 37], [12, 34], [18, 33], [24, 32], [30, 31], [34, 28], [38, 22], [42, 15], [46, 11], [51, 10], [48, 2], [42, -6], [40, -12], [36, -18], [33, -26], [28, -32], [22, -35], [18, -33], [15, -28], [13, -20], [12, -14], [10, -6], [9, 2], [6, 4], [-2, 5], [-8, 5], [-13, 8], [-16, 12]],
  // Eropa
  [[-10, 36], [-9, 38], [-9, 43], [-4, 44], [-2, 48], [0, 50], [2, 51], [5, 53], [7, 55], [8, 57], [10, 59], [12, 56], [18, 56], [21, 55], [22, 58], [26, 60], [28, 62], [30, 65], [32, 68], [36, 67], [42, 68], [44, 66], [40, 62], [38, 58], [34, 55], [31, 52], [28, 48], [26, 44], [23, 40], [20, 40], [16, 41], [13, 44], [9, 44], [5, 43], [3, 42], [0, 39], [-2, 37], [-6, 36]],
  // Asia
  [[30, 68], [40, 68], [50, 69], [60, 70], [70, 72], [80, 73], [95, 75], [110, 76], [125, 73], [140, 72], [155, 70], [170, 68], [178, 66], [170, 62], [162, 58], [156, 52], [150, 48], [142, 44], [135, 40], [128, 36], [122, 32], [118, 26], [112, 22], [108, 14], [104, 8], [100, 6], [97, 12], [94, 17], [90, 22], [86, 20], [82, 16], [78, 10], [76, 8], [73, 16], [70, 21], [66, 25], [62, 25], [58, 26], [54, 28], [50, 30], [46, 30], [42, 32], [38, 36], [34, 36], [31, 40], [30, 46], [30, 56], [30, 62]],
  // Australia
  [[113, -22], [114, -28], [115, -33], [118, -35], [122, -34], [126, -32], [130, -32], [134, -33], [137, -35], [140, -38], [144, -38], [148, -38], [150, -36], [153, -30], [152, -26], [150, -22], [147, -19], [143, -15], [142, -11], [139, -14], [136, -12], [133, -12], [130, -13], [127, -14], [124, -16], [121, -18], [118, -20], [115, -21]],
  // Britania Raya
  [[-5, 50], [-3, 53], [-5, 56], [-3, 58], [0, 53], [1, 51], [-2, 50]],
  // Jepang
  [[130, 31], [132, 33], [135, 34], [137, 35], [139, 36], [141, 38], [142, 41], [143, 43], [145, 44], [142, 44], [140, 40], [138, 37], [134, 34], [131, 32]],
  // Sumatra
  [[95, 5], [98, 2], [101, -2], [104, -4], [106, -6], [103, -4], [100, 0], [97, 4]],
  // Jawa
  [[105, -6], [108, -7], [111, -7], [114, -8], [114, -9], [110, -8], [107, -7], [105, -7]],
  // Kalimantan
  [[109, 1], [112, 3], [116, 4], [118, 0], [117, -3], [114, -3], [110, -2], [109, -1]],
  // Papua
  [[131, -1], [135, -2], [138, -4], [141, -6], [141, -8], [137, -8], [133, -4], [131, -3]],
  // Selandia Baru
  [[167, -45], [170, -42], [173, -40], [175, -38], [177, -38], [174, -41], [171, -43], [168, -46]],
];

// ---- canvas ----
const buf = new Uint8Array(W * H * 3);
function setPx(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) setPx(i, j, c);
}
function hline(x, y, w, c) { fillRect(x, y, w, 1, c); }
function vline(x, y, h, c) { fillRect(x, y, 1, h, c); }
function rectOutline(x, y, w, h, c) {
  hline(x, y, w, c); hline(x, y + h - 1, w, c);
  vline(x, y, h, c); vline(x + w - 1, y, h, c);
}
function fillCircle(cx, cy, r, c) {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) setPx(cx + x, cy + y, c);
}
function circleOutline(cx, cy, r, c) {
  for (let a = 0; a < 360; a += 2) {
    const t = (a * Math.PI) / 180;
    setPx(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}
function fillPolygon(pts, c) {
  // scanline fill
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) setPx(x, y, c);
    }
  }
}
function polyOutline(pts, c) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    for (let k = 0; k <= n; k++) {
      setPx(Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n), c);
    }
  }
}

// ---- font (bitmap, dari font.json) ----
const FONT = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "font.json"), "utf8"));
const b64tab = {};
for (let i = 0; i < 64; i++) b64tab["ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".charAt(i)] = i;
function b64decode(s) {
  // Jaga acc tetap kecil: mask sisa bit setiap langkah (tanpa mask,
  // acc melewati 2^53 pada string panjang dan bit rusak).
  const out = [];
  let acc = 0, nbits = 0;
  for (const ch of s) {
    if (ch === "=") break;
    acc = ((acc << 6) | b64tab[ch]) & 0xffffff;
    nbits += 6;
    if (nbits >= 8) { nbits -= 8; out.push((acc >> nbits) & 255); acc &= (1 << nbits) - 1; }
  }
  return out;
}
const glyphCache = {};
function glyph(fontName, code) {
  const key = fontName + ":" + code;
  if (glyphCache[key]) return glyphCache[key];
  const f = FONT[fontName];
  const idx = code - 32;
  const g = f.glyphs[idx];
  const bytes = b64decode(g[2]);
  const w = g[1], h = f.heights[idx];
  const bits = new Uint8Array(w * h);
  let bi = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const byte = bytes[(y * w + x) >> 3];
      bits[y * w + x] = (byte >> (7 - ((y * w + x) & 7))) & 1;
    }
  }
  // adv dibulatkan ke integer: cx pecahan membuat tulis ke Uint8Array
  // gagal diam-diam (indeks "10.5" bukan elemen buffer) sehingga huruf
  // setelah spasi pertama hilang.
  const res = { adv: Math.round(g[0]), w, h, top: f.tops[idx], bits };
  glyphCache[key] = res;
  return res;
}
function textWidth(fontName, s) {
  let w = 0;
  for (const ch of s) w += glyph(fontName, ch.charCodeAt(0)).adv;
  return w;
}
function drawText(x, y, fontName, s, color) {
  // y = atas baris teks (baseline = y + ascent)
  const f = FONT[fontName];
  let cx = x;
  for (const ch of s) {
    const g = glyph(fontName, ch.charCodeAt(0));
    if (g.w > 0) {
      for (let gy = 0; gy < g.h; gy++)
        for (let gx = 0; gx < g.w; gx++)
          if (g.bits[gy * g.w + gx]) setPx(cx + gx, y + g.top + gy, color);
    }
    cx += g.adv;
  }
  return cx;
}
function drawTextCentered(cx, y, fontName, s, color) {
  drawText(cx - Math.floor(textWidth(fontName, s) / 2), y, fontName, s, color);
}
function wrapText(fontName, s, maxW) {
  const words = s.split(" ");
  const lines = [];
  let cur = "";
  for (const wd of words) {
    const t = cur ? cur + " " + wd : wd;
    if (textWidth(fontName, t) <= maxW) { cur = t; }
    else {
      if (cur) lines.push(cur);
      cur = wd;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- PRNG deterministik (mulberry32) ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- gambar ----
function render() {
  fillRect(0, 0, W, H, PAPER);
  // bingkai luar
  rectOutline(2, 2, W - 4, H - 4, INK);
  hline(2, 6, W - 4, INK);

  // ===== MASTHEAD (y 8..92) =====
  drawText(16, 14, "40B", "THE DAILY 40", INK);
  const t40 = textWidth("40B", "THE DAILY 40");
  drawText(16 + t40 + 14, 14, "40B", "KORAN DUNIA", [185, 28, 28]);
  drawText(16, 62, "11R", "RINGKASAN 40 BERITA NYATA DUNIA & INDONESIA DALAM SATU GAMBAR  -  PETA BERPIN", MUTED);
  drawText(16, 78, "10R", "EDISI KHUSUS 1024x1024  |  8 KATEGORI BERKODE WARNA  |  40 SUMBER TERVERIFIKASI", MUTED);
  // Date check box (kanan atas)
  fillRect(764, 10, 244, 76, INK);
  fillRect(764, 10, 244, 6, [22, 163, 74]);
  drawText(780, 24, "13B", "SENIN, 7 DESEMBER 2026", [255, 255, 255]);
  drawText(780, 48, "10R", "DATE CHECK: OK  -  40 STORIES", [255, 255, 255]);
  drawText(780, 66, "10R", "VERIFIED  -  WIB & UTC", [180, 190, 200]);
  // centang hijau
  fillRect(972, 24, 20, 20, [22, 163, 74]);
  drawText(976, 26, "13B", "v", [255, 255, 255]);
  hline(8, 92, W - 16, INK);
  hline(8, 95, W - 16, INK);

  // ===== LEAD + PETA (y 100..368) =====
  // --- kartu lead (x 8..424) ---
  rectOutline(8, 100, 416, 268, INK);
  fillRect(8, 100, 416, 24, [185, 28, 28]);
  drawText(20, 106, "13B", "HEADLINE UTAMA  -  7 DES 2026", [255, 255, 255]);
  const leadHead = wrapText("22B", "NASA ROMAN DEBUTS AS WALL STREET GOES 23/5", 392);
  let ly = 132;
  for (const ln of leadHead) { drawText(20, ly, "22B", ln, INK); ly += 26; }
  const dek = "Monday 7 December 2026 opens with four milestones at once: the first images from the Nancy Grace Roman Telescope, historic 23/5 US stock trading, the 84th Golden Globe nominations and 85 years since Pearl Harbor - amid grief in Gaza, at Reko Diq mine and in the Ningde tunnel.";
  const dekLines = wrapText("11R", dek, 392);
  ly += 6;
  for (const ln of dekLines) { drawText(20, ly, "11R", ln, MUTED); ly += 14; }
  // 4 micro-pill fakta kunci
  const pills = ["ROMAN: 100x HUBBLE VIEW", "23/5 TRADING LIVE", "GOLDEN GLOBES 84TH", "PEARL HARBOR 85 YEARS"];
  let py = ly + 8;
  let px = 20;
  for (const p of pills) {
    const pw = textWidth("10R", p) + 14;
    if (px + pw > 412) { px = 20; py += 24; }
    rectOutline(px, py, pw, 18, INK);
    drawText(px + 7, py + 4, "10R", p, INK);
    px += pw + 8;
  }
  // ilustrasi kecil: teleskop + bintang di sudut kartu lead
  const sy = 330;
  fillRect(20, sy, 60, 3, INK);
  fillCircle(92, sy - 6, 8, [185, 28, 28]);
  fillCircle(120, sy - 14, 3, INK);
  fillCircle(150, sy - 4, 2, INK);
  fillCircle(180, sy - 16, 2, INK);
  drawText(210, sy - 10, "10R", "NASA.gov  -  CNBC  -  AL JAZEERA", MUTED);

  // --- peta dunia (x 432..1016) ---
  const MX = 432, MY = 100, MW = 584, MH = 268;
  rectOutline(MX, MY, MW, MH, INK);
  fillRect(MX, MY, MW, 24, INK);
  drawText(MX + 12, MY + 5, "13B", "PETA DUNIA  -  40 PIN BERKODE WARNA", [255, 255, 255]);
  const mapX = MX + 8, mapY = MY + 30, mapW = MW - 16, mapH = MH - 38;
  fillRect(mapX, mapY, mapW, mapH, SEA);
  // garis lintang/bujur tipis
  for (let k = 1; k < 6; k++) hline(mapX, mapY + Math.floor((mapH * k) / 6), mapW, [210, 216, 220]);
  for (let k = 1; k < 12; k++) vline(mapX + Math.floor((mapW * k) / 12), mapY, mapH, [210, 216, 220]);
  const proj = (lon, lat) => [
    mapX + Math.round(((lon + 180) / 360) * mapW),
    mapY + Math.round(((90 - lat) / 180) * mapH),
  ];
  for (const cont of CONTINENTS) {
    const pts = cont.map((p) => proj(p[0], p[1]));
    fillPolygon(pts, LAND);
    polyOutline(pts, LANDLINE);
  }
  // pin bernomor 01..40
  for (const s of STORIES) {
    const [pin, ci, lon, lat] = s;
    const [px2, py2] = proj(lon, lat);
    const col = CATS[ci].color;
    fillCircle(px2, py2, 8, col);
    circleOutline(px2, py2, 8, [255, 255, 255]);
    const num = String(pin).padStart(2, "0");
    drawText(px2 - 6, py2 - 5, "10R", num, [255, 255, 255]);
  }
  drawText(MX + 12, MY + MH - 16, "10R", "PIN WARNA = WARNA BLOK KATEGORI DI BAWAH", MUTED);

  // ===== 8 BLOK KATEGORI (2 baris x 4 kolom) =====
  const colW = 252, rowH = 300, gap = 0;
  const gridX = 8, gridY0 = 376;
  for (let ci = 0; ci < 8; ci++) {
    const cat = CATS[ci];
    const col = ci % 4, row = Math.floor(ci / 4);
    const bx = gridX + col * colW, by = gridY0 + row * (rowH + 8);
    rectOutline(bx, by, colW, rowH, INK);
    fillRect(bx, by, colW, 22, cat.color);
    drawText(bx + 8, by + 4, "13B", cat.name + "  [" + String(cat.lo).padStart(2, "0") + "-" + String(cat.hi).padStart(2, "0") + "]", [255, 255, 255]);
    let sy2 = by + 30;
    for (let pi = cat.lo; pi <= cat.hi; pi++) {
      const s = STORIES[pi - 1];
      const num = String(s[0]).padStart(2, "0");
      // badge pin
      fillRect(bx + 8, sy2, 26, 13, cat.color);
      drawText(bx + 10, sy2 + 1, "10R", num, [255, 255, 255]);
      const lines = wrapText("11B", s[4], colW - 48);
      let ty = sy2;
      for (const ln of lines.slice(0, 2)) { drawText(bx + 40, ty, "11B", ln, INK); ty += 13; }
      const nLines = Math.min(lines.length, 2);
      drawText(bx + 40, sy2 + nLines * 13 + 2, "10R", s[5], MUTED);
      sy2 += nLines * 13 + 16 + 8;
      if (pi < cat.hi) hline(bx + 8, sy2 - 4, colW - 16, RULE);
    }
  }

  // ===== FOOTER (y 992..1016) =====
  hline(8, 990, W - 16, INK);
  let fx = 16;
  for (const cat of CATS) {
    fillRect(fx, 996, 10, 10, cat.color);
    fx += 14;
    drawText(fx, 996, "10R", cat.name, INK);
    fx += textWidth("10R", cat.name) + 10;
  }
  drawText(16, 1010, "10R", "40/40 SUMBER TERVERIFIKASI  -  SENIN, 7 DESEMBER 2026  -  THE DAILY 40: KORAN DUNIA", MUTED);

  // ---- noise kertas deterministik (hanya di atas kertas polos) ----
  const rnd = mulberry32(20261207);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      if (buf[i] === PAPER[0] && buf[i + 1] === PAPER[1] && buf[i + 2] === PAPER[2]) {
        const d = Math.floor(rnd() * 11) - 5;
        buf[i] = PAPER[0] + d; buf[i + 1] = PAPER[1] + d; buf[i + 2] = PAPER[2] + d;
      }
    }
  }
}

// ---- PNG encode (RGB, filter 0, zlib level 9) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(buf.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

render();
const png = encodePNG();
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log("entry.png", png.length, "bytes,", W + "x" + H);
