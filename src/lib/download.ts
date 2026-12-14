"use client";

import type { Client, Post } from "./types";
import { FORMAT_LABEL } from "./types";

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
    .slice(0, 40) || "post";

const extOf = (type: string) => (type.includes("png") ? "png" : type.includes("webp") ? "webp" : type.includes("svg") ? "svg" : "jpg");

async function fetchBlob(src: string): Promise<Blob> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`Não foi possível baixar a imagem (${res.status})`);
  return res.blob();
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const baseName = (client: Client, post: Post) =>
  [slug(client.handle || client.name), post.date ?? "ideia", slug(post.title || post.caption.split("\n")[0])].join("_");

function captionText(client: Client, post: Post) {
  return [
    `${client.name} · ${FORMAT_LABEL[post.format]}${post.date ? ` · ${post.date.split("-").reverse().join("/")}` : ""}${post.time ? ` às ${post.time}` : ""}`,
    "",
    post.caption,
    post.first_comment ? `\n1º comentário:\n${post.first_comment}` : "",
  ].join("\n").trim() + "\n";
}

/** baixa um post: imagem única, ou .zip com as artes do carrossel e a legenda */
export async function downloadPost(client: Client, post: Post) {
  if (post.media.length === 0) throw new Error("Este post ainda não tem arte");
  const base = baseName(client, post);
  if (post.media.length === 1) {
    const blob = await fetchBlob(post.media[0]);
    return save(blob, `${base}.${extOf(blob.type)}`);
  }
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  await Promise.all(
    post.media.map(async (src, i) => {
      const blob = await fetchBlob(src);
      zip.file(`${String(i + 1).padStart(2, "0")}.${extOf(blob.type)}`, blob);
    })
  );
  zip.file("legenda.txt", captionText(client, post));
  save(await zip.generateAsync({ type: "blob" }), `${base}.zip`);
}

/** baixa vários posts num .zip, uma pasta por post com as artes e a legenda */
export async function downloadPosts(client: Client, posts: Post[], name: string, onProgress?: (done: number, total: number) => void) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const total = posts.reduce((a, p) => a + p.media.length, 0);
  let done = 0;
  for (const post of posts) {
    const folder = zip.folder(baseName(client, post))!;
    for (let i = 0; i < post.media.length; i++) {
      const blob = await fetchBlob(post.media[i]);
      folder.file(`${String(i + 1).padStart(2, "0")}.${extOf(blob.type)}`, blob);
      onProgress?.(++done, total);
    }
    folder.file("legenda.txt", captionText(client, post));
  }
  save(await zip.generateAsync({ type: "blob" }), `${slug(client.name)}_${name}.zip`);
}
