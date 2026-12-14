"use client";

import { useState } from "react";
import type { Client, Post } from "@/lib/types";
import { FORMAT_LABEL } from "@/lib/types";
import { formatLong } from "@/lib/dates";
import { Avatar, StatusBadge } from "./ui";
import {
  IconBookmark, IconChevronLeft, IconChevronRight, IconComment, IconHeart, IconImage, IconSend,
} from "./icons";

/** Post exibido como no Instagram (imagem/carrossel + legenda). */
export default function PostView({
  post,
  client,
  children,
}: {
  post: Post;
  client: Client;
  children?: React.ReactNode; // rodapé extra (status, aprovação, botões)
}) {
  const [i, setI] = useState(0);
  const n = post.media.length;
  const vertical = post.format === "reels" || post.format === "stories";

  return (
    <div className="grid overflow-hidden bg-white sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] sm:rounded-3xl">
      {/* mídia */}
      <div className={`relative bg-black ${vertical ? "aspect-[9/16] max-h-[80vh]" : "aspect-[4/5]"}`}>
        {n === 0 ? (
          <div className="flex h-full items-center justify-center text-white/50">
            <IconImage className="h-10 w-10" />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.media[i]} alt="" className="h-full w-full object-cover" />
        )}
        {n > 1 && (
          <>
            <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
              {i + 1}/{n}
            </span>
            {i > 0 && (
              <button onClick={() => setI(i - 1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1 text-ink" aria-label="Anterior">
                <IconChevronLeft className="h-4 w-4" />
              </button>
            )}
            {i < n - 1 && (
              <button onClick={() => setI(i + 1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1 text-ink" aria-label="Próxima">
                <IconChevronRight className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </div>

      {/* legenda */}
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center gap-3 border-b border-stone-100 px-4 py-3 pr-12">
          <Avatar client={client} size={34} ring />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{client.handle || client.name}</p>
            <p className="text-xs text-stone-500">{FORMAT_LABEL[post.format]}</p>
          </div>
        </div>

        {n > 1 && (
          <div className="flex justify-center gap-1 pt-3 sm:hidden">
            {post.media.map((_, k) => (
              <span key={k} className={`h-1.5 w-1.5 rounded-full ${k === i ? "bg-sky-500" : "bg-stone-300"}`} />
            ))}
          </div>
        )}

        <div className="flex items-center gap-4 px-4 pt-3 text-ink">
          <IconHeart className="h-6 w-6" />
          <IconComment className="h-6 w-6" />
          <IconSend className="h-6 w-6" />
          <span className="flex-1" />
          <IconBookmark className="h-6 w-6" />
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 text-sm leading-relaxed">
          <p className="whitespace-pre-wrap">
            <span className="mr-1.5 font-semibold">{client.handle || client.name}</span>
            {post.caption || <span className="text-stone-400">Sem legenda</span>}
          </p>
          <p className="mt-3 text-xs uppercase tracking-wide text-stone-500">
            {formatLong(post.date)}
            {post.time ? ` · ${post.time}` : ""}
          </p>
        </div>

        <div className="border-t border-stone-100 px-4 py-3">
          <StatusBadge status={post.status} />
          {children}
        </div>
      </div>
    </div>
  );
}
