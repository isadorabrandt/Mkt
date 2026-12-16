"use client";

import type { Swatch } from "./types";
import { luminance } from "./colors";

/**
 * Leitura do manual de marca em PDF, toda no navegador.
 * - Fontes: os nomes reais das fontes embutidas no PDF.
 * - Paleta: códigos escritos no manual (HEX, RGB, CMYK). Sem códigos, usa as cores das amostras desenhadas.
 * - Logos: imagens embutidas (as com fundo transparente já vêm marcadas).
 * - Tom de voz: o texto que vem depois de um título como “Tom de voz” ou “Personalidade”.
 */

export interface ManualLogo {
  id: string;
  blob: Blob; // PNG
  url: string; // object URL para a miniatura
  width: number;
  height: number;
  transparent: boolean;
  page: number; // 1-based
}

export interface BrandManual {
  palette: Swatch[];
  paletteFrom: "codigos" | "amostras" | null;
  fonts: { role: string; name: string }[];
  voice: string;
  logos: ManualLogo[];
  pages: number;
}

/* ---------------- cores ---------------- */

const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();

const rgbOf = (hex: string) => {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
};

const cmykToHex = (c: number, m: number, y: number, k: number) =>
  toHex(255 * (1 - c / 100) * (1 - k / 100), 255 * (1 - m / 100) * (1 - k / 100), 255 * (1 - y / 100) * (1 - k / 100));

const distance = (a: string, b: string) => {
  const [x, y] = [rgbOf(a), rgbOf(b)];
  return Math.max(...x.map((v, i) => Math.abs(v - y[i])));
};

type Found = { hex: string; name: string; source: 0 | 1 | 2 }; // 0 = HEX, 1 = RGB, 2 = CMYK (conversão aproximada)

const SEP = " │ ";
const LABEL = /\b(hex(adecimal)?|rgb|cmyk|pantone|c[oó]d(igo)?|cor(es)?|web|impress[aã]o|digital)\b|[#:]/gi;

/** nome da cor: o texto curto logo antes do código (ex.: “Ameixa  HEX #3A2D4B”) */
function nameBefore(text: string, index: number) {
  const parts = text.slice(0, index).split(SEP);
  for (let k = parts.length - 1, seen = 0; k >= 0 && seen < 6; k--, seen++) {
    const raw = parts[k].replace(LABEL, " ").replace(/\s+/g, " ").trim();
    if (!raw) continue;
    if (/\d/.test(raw)) continue; // outro código
    if (/^[\p{L}][\p{L}'’\- ]{1,30}$/u.test(raw) && raw.split(" ").length <= 4) return raw;
    if (k < parts.length - 1) break; // um texto longo no meio: desiste
  }
  return "";
}

function colorsFromText(text: string): Found[] {
  const out: (Found & { at: number })[] = [];
  const add = (at: number, hex: string, source: Found["source"]) => out.push({ at, hex, source, name: nameBefore(text, at) });
  const byte = (s: string) => +s <= 255;
  const pct = (s: string) => +s <= 100;
  let m: RegExpExecArray | null;

  const hexRe = /(?:#|\bhex(?:adecimal)?\s*:?\s*#?)([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])/gi;
  while ((m = hexRe.exec(text))) {
    const h = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
    add(m.index, "#" + h.toUpperCase(), 0);
  }
  const rgbRe = /\brgb\s*:?\s*\(?\s*(\d{1,3})\s*[,;/ ]\s*(\d{1,3})\s*[,;/ ]\s*(\d{1,3})(?!\d)/gi;
  while ((m = rgbRe.exec(text))) if ([m[1], m[2], m[3]].every(byte)) add(m.index, toHex(+m[1], +m[2], +m[3]), 1);
  const rgbLetters = /\bR\s*:?\s*(\d{1,3})\s*[,;]?\s*G\s*:?\s*(\d{1,3})\s*[,;]?\s*B\s*:?\s*(\d{1,3})(?!\d)/g;
  while ((m = rgbLetters.exec(text))) if ([m[1], m[2], m[3]].every(byte)) add(m.index, toHex(+m[1], +m[2], +m[3]), 1);
  const cmykRe = /\bcmyk\s*:?\s*\(?\s*(\d{1,3})%?\s*[,;/ ]\s*(\d{1,3})%?\s*[,;/ ]\s*(\d{1,3})%?\s*[,;/ ]\s*(\d{1,3})%?/gi;
  while ((m = cmykRe.exec(text))) if ([m[1], m[2], m[3], m[4]].every(pct)) add(m.index, cmykToHex(+m[1], +m[2], +m[3], +m[4]), 2);
  const cmykLetters = /\bC\s*:?\s*(\d{1,3})%?\s*[,;]?\s*M\s*:?\s*(\d{1,3})%?\s*[,;]?\s*Y\s*:?\s*(\d{1,3})%?\s*[,;]?\s*K\s*:?\s*(\d{1,3})%?/g;
  while ((m = cmykLetters.exec(text))) if ([m[1], m[2], m[3], m[4]].every(pct)) add(m.index, cmykToHex(+m[1], +m[2], +m[3], +m[4]), 2);

  return out.sort((a, b) => a.at - b.at);
}

/** junta HEX, RGB e CMYK da mesma cor e fica com o código mais exato */
function mergeColors(found: Found[]): Swatch[] {
  const groups: Found[][] = [];
  for (const f of found) {
    const g = groups.find((grp) =>
      grp.some((x) => distance(x.hex, f.hex) <= (x.source === 2 || f.source === 2 ? 28 : 4) && (!x.name || !f.name || x.name === f.name))
    );
    if (g) g.push(f);
    else groups.push([f]);
  }
  return groups.map((g, i) => {
    const best = [...g].sort((a, b) => a.source - b.source)[0];
    return { name: g.find((x) => x.name)?.name ?? `Cor ${i + 1}`, hex: best.hex };
  });
}

/** principal (escura o bastante para texto branco) e apoio (clara) a partir da paleta */
export function pickBrandColors(palette: Swatch[], chosen?: string): { primary: string; soft: string } {
  const hexes = palette.map((s) => s.hex);
  const nearWhite = (h: string) => luminance(h) > 0.93;
  const dark = (chosen && hexes.includes(chosen) ? chosen : undefined) ?? hexes.find((h) => luminance(h) < 0.3) ?? [...hexes].sort((a, b) => luminance(a) - luminance(b))[0] ?? "#3A2D4B";
  const light = hexes.filter((h) => h !== dark && luminance(h) >= 0.55 && !nearWhite(h)).sort((a, b) => luminance(b) - luminance(a))[0];
  if (light) return { primary: dark, soft: light };
  const [r, g, b] = rgbOf(dark);
  return { primary: dark, soft: toHex(r + (255 - r) * 0.85, g + (255 - g) * 0.85, b + (255 - b) * 0.85) };
}

/* ---------------- fontes ---------------- */

const STYLE =
  /[-_,](?:.*)$|(?:Thin|ExtraLight|UltraLight|Light|Regular|Book|Normal|Medium|SemiBold|DemiBold|Bold|ExtraBold|UltraBold|Black|Heavy|Italic|Oblique|Roman)+$/;
const IGNORE_FONTS = /^(Symbol|ZapfDingbats|Wingdings|Webdings|MT-Extra|Marlett)/i;

export function fontFamily(postscriptName: string) {
  let n = postscriptName.replace(/^[A-Z]{6}\+/, "").trim();
  n = n.replace(STYLE, "") || n;
  if (/[a-z](MT|PS)$/.test(n)) n = n.slice(0, -2); // ArialMT → Arial
  return n
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();
}

/* ---------------- imagens ---------------- */

type PdfImage = { width: number; height: number; kind?: number; data?: Uint8ClampedArray; bitmap?: ImageBitmap };

function imageToCanvas(img: PdfImage): { canvas: HTMLCanvasElement; transparent: boolean } | null {
  const { width, height } = img;
  if (!width || !height) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  if (img.bitmap) ctx.drawImage(img.bitmap, 0, 0);
  else if (img.data && img.kind === 3) ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), width, height), 0, 0);
  else if (img.data && img.kind === 2) {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0, j = 0; i < img.data.length; i += 3, j += 4) {
      rgba[j] = img.data[i];
      rgba[j + 1] = img.data[i + 1];
      rgba[j + 2] = img.data[i + 2];
      rgba[j + 3] = 255;
    }
    ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
  } else return null;
  // transparência: procura pixels com alfa < 250 numa amostra
  const px = ctx.getImageData(0, 0, width, height).data;
  const step = Math.max(4, Math.floor(px.length / 4 / 4000) * 4);
  let transparent = false;
  for (let i = 3; i < px.length; i += step) if (px[i] < 250) { transparent = true; break; }
  return { canvas, transparent };
}

/* ---------------- leitura ---------------- */

export async function readBrandManual(file: File, onProgress?: (done: number, total: number) => void): Promise<BrandManual> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), fontExtraProperties: true }).promise;
  const { OPS } = pdfjs;
  const total = doc.numPages;
  onProgress?.(0, total);

  const found: Found[] = [];
  const fills = new Map<string, number>(); // cor das formas → ordem em que apareceu
  const fontStats = new Map<string, { chars: number; maxSize: number }>();
  const logos: ManualLogo[] = [];
  const seenImages = new Set<string>();
  let voice = "";

  for (let i = 1; i <= total; i++) {
    const page = await doc.getPage(i);
    const ops = await page.getOperatorList();
    const tc = await page.getTextContent();
    const items = tc.items.filter((it): it is typeof it & { str: string; fontName: string; height: number } => "str" in it);

    // fontes
    for (const it of items) {
      const chars = it.str.trim().length;
      if (!chars) continue;
      let ps = "";
      try {
        ps = (page.commonObjs.get(it.fontName) as { name?: string })?.name ?? "";
      } catch {}
      if (!ps || IGNORE_FONTS.test(ps.replace(/^[A-Z]{6}\+/, ""))) continue;
      const fam = fontFamily(ps);
      if (!fam) continue;
      const s = fontStats.get(fam) ?? { chars: 0, maxSize: 0 };
      s.chars += chars;
      s.maxSize = Math.max(s.maxSize, it.height);
      fontStats.set(fam, s);
    }

    // códigos de cor escritos
    const text = items.map((it) => it.str).join(SEP);
    found.push(...colorsFromText(text));

    // tom de voz
    if (!voice) {
      const k = items.findIndex((it) => /^\s*(tom de voz|voz da marca|nossa voz|personalidade( da marca)?|como (a marca )?fala(mos)?|linguagem)\s*:?\s*$/i.test(it.str));
      if (k >= 0) {
        const body = items.slice(k + 1).map((it) => it.str).join(" ").replace(/\s+/g, " ").trim();
        voice = body.length > 900 ? body.slice(0, 900).replace(/\s+\S*$/, "") + "…" : body;
      }
    }

    // cores das formas desenhadas e imagens embutidas
    let fill = "";
    const imageIds: string[] = [];
    ops.fnArray.forEach((fn, k) => {
      const args = ops.argsArray[k];
      if (fn === OPS.setFillRGBColor) fill = typeof args?.[0] === "string" ? args[0] : Array.isArray(args) && args.length === 3 ? toHex(args[0], args[1], args[2]) : "";
      else if (fn === OPS.constructPath && fill && !fills.has(fill.toUpperCase())) fills.set(fill.toUpperCase(), fills.size);
      else if (fn === OPS.paintImageXObject) imageIds.push(args[0]);
    });
    const pageHasLogoWord = /\b(logo(tipo|marca)?s?|assinatura|s[ií]mbolo|marca)\b/i.test(text);
    for (const id of imageIds) {
      if (logos.length >= 12) break;
      const img = await new Promise<PdfImage | null>((res) => {
        const timer = setTimeout(() => res(null), 4000);
        try {
          page.objs.get(id, (o: PdfImage) => { clearTimeout(timer); res(o); });
        } catch {
          clearTimeout(timer);
          res(null);
        }
      });
      if (!img || Math.min(img.width, img.height) < 64) continue;
      const key = `${img.width}x${img.height}:${id.replace(/^img_p\d+_/, "")}`;
      if (seenImages.has(key)) continue;
      seenImages.add(key);
      const drawn = imageToCanvas(img);
      if (!drawn) continue;
      // fotos grandes sem transparência raramente são logo (a não ser na página do logo)
      if (!drawn.transparent && !pageHasLogoWord && i > 1) continue;
      const blob: Blob = await new Promise((r) => drawn.canvas.toBlob((b) => r(b!), "image/png"));
      logos.push({ id: `${i}-${id}`, blob, url: URL.createObjectURL(blob), width: img.width, height: img.height, transparent: drawn.transparent, page: i });
    }

    page.cleanup();
    onProgress?.(i, total);
  }
  await doc.cleanup();

  // paleta
  let palette = mergeColors(found);
  let paletteFrom: BrandManual["paletteFrom"] = palette.length ? "codigos" : null;
  if (!palette.length) {
    const shapes = [...fills.keys()].filter((h) => {
      const [r, g, b] = rgbOf(h);
      return !(r > 245 && g > 245 && b > 245) && !(r < 12 && g < 12 && b < 12);
    });
    const distinct: string[] = [];
    for (const h of shapes) if (!distinct.some((x) => distance(x, h) <= 6)) distinct.push(h);
    palette = distinct.slice(0, 8).map((hex, k) => ({ name: `Cor ${k + 1}`, hex }));
    paletteFrom = palette.length ? "amostras" : null;
  }

  // fontes: a de maior tamanho vira “Títulos”, a mais usada vira “Textos”
  const fams = [...fontStats.entries()].filter(([, s]) => s.chars >= 3);
  const fonts: BrandManual["fonts"] = [];
  if (fams.length === 1) fonts.push({ role: "Principal", name: fams[0][0] });
  else if (fams.length > 1) {
    const title = [...fams].sort((a, b) => b[1].maxSize - a[1].maxSize)[0][0];
    const body = [...fams].filter(([f]) => f !== title).sort((a, b) => b[1].chars - a[1].chars)[0][0];
    fonts.push({ role: "Títulos", name: title }, { role: "Textos", name: body });
    for (const [f] of [...fams].sort((a, b) => b[1].chars - a[1].chars)) if (f !== title && f !== body && fonts.length < 5) fonts.push({ role: "Apoio", name: f });
  }

  return { palette, paletteFrom, fonts, voice, logos, pages: total };
}
