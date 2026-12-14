"use client";

import { useState } from "react";
import { Check, Download } from "lucide-react";
import type { Client, Post } from "@/lib/types";
import { downloadPost, downloadPosts } from "@/lib/download";

/** botão que baixa um post (imagem ou .zip do carrossel) ou vários posts num .zip */
export default function DownloadButton({
  client,
  post,
  posts,
  zipName = "posts",
  label,
  className = "btn-line",
}: {
  client: Client;
  post?: Post;
  posts?: Post[];
  zipName?: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [pct, setPct] = useState(0);

  async function run() {
    setState("busy");
    setPct(0);
    try {
      if (post) await downloadPost(client, post);
      else if (posts) await downloadPosts(client, posts, zipName, (d, t) => setPct(Math.round((d / t) * 100)));
      setState("done");
      setTimeout(() => setState("idle"), 2200);
    } catch (e) {
      alert((e as Error).message);
      setState("idle");
    }
  }

  const empty = post ? post.media.length === 0 : !posts?.length;
  const text =
    state === "busy" ? (posts ? `Preparando ${pct}%` : "Preparando…") : state === "done" ? "Baixado" : label ?? (post && post.media.length > 1 ? "Baixar carrossel" : "Baixar arte");

  return (
    <button type="button" onClick={run} disabled={state === "busy" || empty} className={className} title="Baixar em alta qualidade, com a legenda">
      {state === "done" ? <Check size={15} className="text-ios-green" /> : <Download size={15} className={state === "busy" ? "animate-bounce" : ""} />}
      {text}
    </button>
  );
}
