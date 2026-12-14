"use client";

import { forwardRef } from "react";
import { ChevronDown, Grid3x3, Lock, Menu, Plus, SquarePlay, UserSquare2 } from "lucide-react";
import type { Client, Post } from "@/lib/types";
import { STATUS_COLOR } from "@/lib/types";
import { formatCount, formatDayMonth } from "@/lib/dates";
import { Avatar } from "./ui";

export function Phone({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[380px]">
      <div className={`overflow-hidden rounded-[46px] border-[11px] border-[#16131a] shadow-[0_30px_60px_-20px_rgba(31,27,38,.45)] ${dark ? "bg-black" : "bg-white"}`}>
        <div className={`flex items-center justify-between px-6 pb-1 pt-2.5 text-[12px] font-semibold ${dark ? "text-white" : "text-black"}`}>
          <span className="tabular">9:41</span>
          <span className="absolute left-1/2 top-[14px] h-[22px] w-[88px] -translate-x-1/2 rounded-full bg-[#16131a]" />
          <span className="flex items-center gap-1">
            <span className="flex items-end gap-[1.5px]">{[4, 6, 8, 10].map((h) => <span key={h} className="w-[3px] rounded-sm bg-current" style={{ height: h }} />)}</span>
            <span className="ml-1 inline-block h-[10px] w-[20px] rounded-[3px] border border-current p-[1px]"><span className="block h-full w-3/4 rounded-[1px] bg-current" /></span>
          </span>
        </div>
        <div className="no-scrollbar h-[700px] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ProfileHeader({ client, count, dark = false }: { client: Client; count: number; dark?: boolean }) {
  const t = dark ? "text-white" : "text-[#0c0c0d]";
  const btn = dark ? "bg-[#262626]" : "bg-[#efefef]";
  const highlights = client.brand.pillars.slice(0, 4);
  return (
    <div className={t}>
      <div className="flex items-center justify-between px-4 py-2">
        <span className="flex items-center gap-1 text-[18px] font-bold tracking-tight">
          <Lock size={12} className="opacity-0" />
          {client.handle || "usuario"} <ChevronDown size={14} />
        </span>
        <span className="flex items-center gap-4"><Plus size={22} /><Menu size={22} /></span>
      </div>
      <div className="flex items-center gap-6 px-4 pt-1">
        <Avatar client={client} size={84} />
        <div className="flex flex-1 justify-between pr-2 text-center">
          {[[count, "posts"], [client.followers, "seguidores"], [client.following, "seguindo"]].map(([n, l]) => (
            <div key={l as string}>
              <p className="tabular text-[16px] font-semibold leading-tight">{formatCount(n as number)}</p>
              <p className="text-[12.5px]">{l}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="px-4 pt-2.5 text-[13px] leading-[1.35]">
        <p className="font-semibold">{client.name}</p>
        {client.bio && <p className="whitespace-pre-wrap">{client.bio}</p>}
        {client.link && <p className={`font-semibold ${dark ? "text-[#e0f1ff]" : "text-[#00376b]"}`}>🔗 {client.link}</p>}
      </div>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5 px-4 pt-3 text-[13px] font-semibold">
        <span className={`rounded-lg py-1.5 text-center ${btn}`}>Seguindo ⌄</span>
        <span className={`rounded-lg py-1.5 text-center ${btn}`}>Mensagem</span>
        <span className={`rounded-lg px-2.5 py-1.5 ${btn}`}><UserSquare2 size={15} /></span>
      </div>
      {highlights.length > 0 && (
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 pt-4">
          {highlights.map((h) => (
            <div key={h.id} className="flex w-16 shrink-0 flex-col items-center gap-1">
              <span className={`flex h-16 w-16 items-center justify-center rounded-full border ${dark ? "border-[#363636]" : "border-[#dbdbdb]"} p-[3px]`}>
                <span className="flex h-full w-full items-center justify-center rounded-full" style={{ background: h.color }}>
                  <span className="font-display text-2xl font-semibold text-white/90">{h.name.charAt(0)}</span>
                </span>
              </span>
              <span className="w-full truncate text-center text-[11.5px]">{h.name}</span>
            </div>
          ))}
        </div>
      )}
      <div className={`mt-3 flex border-t ${dark ? "border-[#262626]" : "border-[#dbdbdb]"}`}>
        <span className="flex flex-1 justify-center border-b border-current py-2.5"><Grid3x3 size={22} /></span>
        <span className="flex flex-1 justify-center py-2.5 opacity-40"><SquarePlay size={22} /></span>
        <span className="flex flex-1 justify-center py-2.5 opacity-40"><UserSquare2 size={22} /></span>
      </div>
    </div>
  );
}

/** quadradinho do grid; aceita props de arrastar (ref/estilo) */
export const GridTile = forwardRef<
  HTMLButtonElement,
  {
    post: Post;
    onClick?: () => void;
    showMeta?: boolean;
    ghost?: boolean;
    ghostLabel?: string;
    locked?: boolean;
    style?: React.CSSProperties;
    dragging?: boolean;
  } & React.HTMLAttributes<HTMLButtonElement>
>(function GridTile({ post, onClick, showMeta, ghost, ghostLabel = "ideia", locked, style, dragging, className = "", ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      style={style}
      {...rest}
      className={`zoom-img group relative block aspect-[3/4] w-full overflow-hidden bg-[#eee] outline-none ${
        ghost ? "outline-2 outline-dashed -outline-offset-2 outline-brand" : ""
      } ${dragging ? "z-10 scale-105 shadow-2xl ring-2 ring-brand" : ""} focus-visible:ring-2 focus-visible:ring-brand ${className}`}
      aria-label={post.title || post.caption.slice(0, 40)}
    >
      {post.media[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.media[0]} alt="" draggable={false} className={`h-full w-full object-cover ${ghost && ghostLabel === "ideia" ? "opacity-70" : ""}`} />
      ) : (
        <span className="flex h-full items-center justify-center p-2 text-center text-[10px] text-black/40">{post.title || "sem arte"}</span>
      )}
      <span className="absolute right-1.5 top-1.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.6)]">
        {post.format === "carrossel" && <CarouselGlyph />}
        {post.format === "reels" && <ReelsGlyph />}
      </span>
      {showMeta && post.date && (
        <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-[10px] font-medium text-white">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_COLOR[post.status] }} />
          {formatDayMonth(post.date)}
          {locked && <Lock size={9} className="ml-auto opacity-80" />}
        </span>
      )}
      {onClick && !ghost && !dragging && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition duration-300 group-hover:bg-black/20 group-hover:opacity-100">
          <span className="translate-y-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-lg backdrop-blur transition duration-300 group-hover:translate-y-0">Ver post</span>
        </span>
      )}
      {ghost && <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-1.5 text-[9px] font-semibold text-brand-ink">{ghostLabel}</span>}
    </button>
  );
});

export const CarouselGlyph = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M7 3h11a3 3 0 0 1 3 3v11h-2V6a1 1 0 0 0-1-1H7Z" /><rect x="3" y="7" width="14" height="14" rx="2.5" /></svg>
);
export const ReelsGlyph = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4Zm4 7v7l6-3.5Z" /></svg>
);
