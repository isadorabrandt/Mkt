"use client";

/** luminância relativa (WCAG) */
export function luminance(hex: string) {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(n.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const readableOn = (hex: string) => (luminance(hex) > 0.36 ? "#1c1c1e" : "#ffffff");

/** variáveis CSS que tingem a interface com a cor do cliente */
export function brandVars(primary: string, soft: string): React.CSSProperties {
  return { ["--brand" as string]: primary, ["--brand-soft" as string]: soft, ["--brand-ink" as string]: readableOn(primary) };
}

const cache = new Map<string, string>();

/** cor média de uma imagem (para a "régua de cores" do feed) */
export function averageColor(src: string): Promise<string> {
  if (cache.has(src)) return Promise.resolve(cache.get(src)!);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 12;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0, 12, 12);
        const d = ctx.getImageData(0, 0, 12, 12).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4;
        const hex = "#" + [r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("");
        cache.set(src, hex);
        resolve(hex);
      } catch {
        resolve("#cccccc");
      }
    };
    img.onerror = () => resolve("#cccccc");
    img.src = src;
  });
}
