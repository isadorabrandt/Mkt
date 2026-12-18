"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, ChevronLeft, ChevronRight, Heart, ImageIcon, MessageCircle, MoreHorizontal, Music2, Send } from "lucide-react";
import { handleOf, type Client, type Post } from "@/lib/types";
import { formatLong } from "@/lib/dates";
import { Avatar } from "./ui";

/** Carrossel com arrastar (celular) e setas (computador) */
export function MediaCarousel({
  media,
  aspect = "4/5",
  rounded = "",
}: {
  media: string[];
  aspect?: string;
  rounded?: string;
}) {
  const [[i, dir], setI] = useState<[number, number]>([0, 0]);
  const n = media.length;
  const go = (d: number) => setI(([cur]) => [Math.max(0, Math.min(n - 1, cur + d)), d]);
  const index = Math.min(i, Math.max(0, n - 1));

  return (
    <div className={`relative overflow-hidden bg-[#111] ${rounded}`} style={{ aspectRatio: aspect }}>
      {n === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-white/40">
          <ImageIcon size={36} strokeWidth={1.4} />
          <span className="text-xs">Sem arte ainda</span>
        </div>
      ) : (
        <AnimatePresence initial={false} custom={dir}>
          <motion.img
            key={media[index] + index}
            src={media[index]}
            alt=""
            custom={dir}
            className="absolute inset-0 h-full w-full cursor-grab object-cover active:cursor-grabbing"
            draggable={false}
            variants={{
              enter: (d: number) => ({ x: d > 0 ? "100%" : d < 0 ? "-100%" : 0 }),
              center: { x: 0 },
              exit: (d: number) => ({ x: d > 0 ? "-100%" : "100%" }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
            drag={n > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(1);
              else if (info.offset.x > 60) go(-1);
            }}
          />
        </AnimatePresence>
      )}
      {n > 1 && (
        <>
          <span className="tabular absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
            {index + 1}/{n}
          </span>
          {index > 0 && (
            <button onClick={() => go(-1)} aria-label="Imagem anterior" className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1 text-ink shadow max-sm:hidden">
              <ChevronLeft size={16} />
            </button>
          )}
          {index < n - 1 && (
            <button onClick={() => go(1)} aria-label="Próxima imagem" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1 text-ink shadow max-sm:hidden">
              <ChevronRight size={16} />
            </button>
          )}
          <div className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
            {media.map((_, k) => (
              <span key={k} className={`h-1.5 rounded-full transition-all ${k === index ? "w-4 bg-white" : "w-1.5 bg-white/55"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Post como aparece no feed do Instagram */
export default function InstaPost({
  post,
  client,
  dark = false,
  compact = false,
}: {
  post: Post;
  client: Client;
  dark?: boolean;
  compact?: boolean;
}) {
  const [more, setMore] = useState(false);
  const handle = handleOf(client);
  const long = post.caption.length > 125 || post.caption.split("\n").length > 2;
  const vertical = post.format === "reels" || post.format === "stories";

  return (
    <article className={`${dark ? "bg-black text-white" : "bg-white text-[#0c0c0d]"} text-[13.5px] leading-[1.35]`}>
      <header className="flex items-center gap-2.5 px-3 py-2.5">
        <Avatar client={client} size={32} ring />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-semibold">{handle}</p>
          {post.format === "reels" && (
            <p className="flex items-center gap-1 text-[11px] opacity-70">
              <Music2 size={10} /> Áudio original
            </p>
          )}
        </div>
        {!compact && <MoreHorizontal size={18} />}
      </header>

      <MediaCarousel media={post.media} aspect={vertical && !compact ? "9/16" : "4/5"} />

      <div className="flex items-center gap-3.5 px-3 pt-2.5">
        <Heart size={23} strokeWidth={1.8} />
        <MessageCircle size={23} strokeWidth={1.8} className="-scale-x-100" />
        <Send size={22} strokeWidth={1.8} />
        <span className="flex-1" />
        <Bookmark size={22} strokeWidth={1.8} />
      </div>

      <div className="px-3 pb-3 pt-2">
        <p className="whitespace-pre-wrap break-words">
          <span className="mr-1 font-semibold">{handle}</span>
          {post.caption ? (
            more || !long ? post.caption : (
              <>
                {post.caption.split("\n")[0].slice(0, 110)}…{" "}
                <button onClick={() => setMore(true)} className="opacity-60">mais</button>
              </>
            )
          ) : (
            <span className="opacity-40">Sem legenda</span>
          )}
        </p>
        {post.first_comment && (
          <p className="mt-1 break-words">
            <span className="mr-1 font-semibold">{handle}</span>
            <span className="text-[#00376b] dark:text-sky-300">{post.first_comment}</span>
          </p>
        )}
        {post.date && <p className="mt-1.5 text-[11px] opacity-50">{formatLong(post.date)}{post.time ? ` · ${post.time}` : ""}</p>}
      </div>
    </article>
  );
}
