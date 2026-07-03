// Gera os ícones PNG do PWA sem dependências (encoder PNG puro em Node)
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

// ---------- Encoder PNG ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

function encodePNG(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0; // filtro none
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- Desenho ----------
// Fundo: gradiente azul; conteúdo: 3 barras brancas (gráfico) — tema "finanças"
const TOP = [64, 160, 255];
const BOT = [8, 82, 220];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// distância assinada até retângulo arredondado centrado
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

function drawIcon(size, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const S = size;
  const cornerR = maskable ? 0 : 0.2237 * S; // raio Apple
  const content = maskable ? 0.78 : 1; // conteúdo reduzido no maskable (safe zone)

  // barras (frações do tamanho, antes da escala de conteúdo)
  const barW = 0.15 * S * content;
  const gap = 0.08 * S * content;
  const baseline = 0.5 * S + 0.36 * S * content * 0.72; // ~0.5+0.26
  const heights = [0.3, 0.47, 0.64].map((h) => h * S * content);
  const totalW = barW * 3 + gap * 2;
  const x0 = (S - totalW) / 2;
  const bars = heights.map((h, i) => ({
    cx: x0 + barW / 2 + i * (barW + gap),
    top: baseline - h,
    bot: baseline,
  }));

  const SUB = 2; // 2x2 subamostras (antialias)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SUB; sy++) {
        for (let sx = 0; sx < SUB; sx++) {
          const px = x + (sx + 0.5) / SUB;
          const py = y + (sy + 0.5) / SUB;
          // máscara do fundo
          let alpha = 1;
          if (!maskable) {
            const d = sdRoundRect(px, py, S / 2, S / 2, S / 2, S / 2, cornerR);
            alpha = d < -0.5 ? 1 : d > 0.5 ? 0 : 0.5 - d;
          }
          if (alpha <= 0) continue;
          // gradiente
          const t = py / S;
          let cr = lerp(TOP[0], BOT[0], t);
          let cg = lerp(TOP[1], BOT[1], t);
          let cb = lerp(TOP[2], BOT[2], t);
          // barras (cápsulas)
          for (const bar of bars) {
            const capR = barW / 2;
            const cyTop = bar.top + capR;
            const cyBot = bar.bot - capR;
            const clampedY = Math.min(Math.max(py, cyTop), cyBot);
            const d = Math.hypot(px - bar.cx, py - clampedY) - capR;
            const cov = d < -0.5 ? 1 : d > 0.5 ? 0 : 0.5 - d;
            if (cov > 0) {
              cr = lerp(cr, 255, cov);
              cg = lerp(cg, 255, cov);
              cb = lerp(cb, 255, cov);
            }
          }
          r += cr * alpha;
          g += cg * alpha;
          b += cb * alpha;
          a += alpha;
        }
      }
      const n = SUB * SUB;
      const idx = (y * S + x) * 4;
      const alpha = a / n;
      rgba[idx] = alpha > 0 ? Math.round(r / a) : 0;
      rgba[idx + 1] = alpha > 0 ? Math.round(g / a) : 0;
      rgba[idx + 2] = alpha > 0 ? Math.round(b / a) : 0;
      rgba[idx + 3] = Math.round(alpha * 255);
    }
  }
  return encodePNG(S, rgba);
}

for (const size of [180, 192, 512]) {
  writeFileSync(join(outDir, `icon-${size}.png`), drawIcon(size));
  console.log(`icon-${size}.png ok`);
}
writeFileSync(join(outDir, 'icon-maskable-512.png'), drawIcon(512, { maskable: true }));
console.log('icon-maskable-512.png ok');
