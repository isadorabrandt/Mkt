"use client";

export interface PdfPage {
  index: number; // 0-based
  blob: Blob; // JPEG na largura do Instagram
  url: string; // object URL para a miniatura
  text: string; // texto encontrado na página
  ratio: number; // altura / largura
}

/**
 * Lê um PDF no próprio navegador e transforma cada página em imagem JPEG.
 * Funciona com PDFs exportados do Canva, inclusive grandes.
 */
export async function readPdf(
  file: File,
  onProgress: (done: number, total: number) => void,
  signal?: { cancelled: boolean },
  onPage?: (page: PdfPage) => void
): Promise<PdfPage[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: PdfPage[] = [];
  onProgress(0, doc.numPages);

  for (let i = 1; i <= doc.numPages; i++) {
    if (signal?.cancelled) break;
    const page = await doc.getPage(i);
    const base = page.getViewport({ scale: 1 });
    const scale = 1440 / base.width; // 1440 px: maior largura aceita pelo Instagram
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.92));
    let text = "";
    try {
      const content = await page.getTextContent();
      text = content.items
        .map((it) => ("str" in it ? it.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    } catch {}
    const item = { index: i - 1, blob, url: URL.createObjectURL(blob), text, ratio: canvas.height / canvas.width };
    pages.push(item);
    onPage?.(item);
    page.cleanup();
    onProgress(i, doc.numPages);
  }
  await doc.cleanup();
  return pages;
}

/** título curto a partir do texto da arte */
export function titleFromText(text: string, fallback: string) {
  const clean = text.replace(/(THAYNA SUTIL|NAIL DESIGNER|NAIL STUDIO)\s*\|?/gi, "").replace(/\s+/g, " ").trim();
  if (clean.length < 4) return fallback;
  const words = clean.split(" ").slice(0, 7).join(" ");
  return words.length > 48 ? words.slice(0, 46) + "…" : words;
}
