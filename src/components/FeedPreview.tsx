"use client";

import { useMemo, useState } from "react";
import type { Client, Post } from "@/lib/types";
import { formatCount, formatShort } from "@/lib/dates";
import { Avatar } from "./ui";
import { IconCarousel, IconGrid, IconImage, IconReels } from "./icons";

type Filter = "tudo" | "aprovados";

/**
 * Simulação do perfil do Instagram com o grid de posts.
 * Os posts mais recentes (pela data planejada) aparecem primeiro, como no app.
 * Stories não entram no grid.
 */
export default function FeedPreview({
  client,
  posts,
  onPostClick,
  showFilter = true,
  showDates = true,
}: {
  client: Client;
  posts: Post[];
  onPostClick?: (p: Post) => void;
  showFilter?: boolean;
  showDates?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("tudo");

  const grid = useMemo(
    () =>
      posts
        .filter((p) => p.format !== "stories")
        .filter((p) => filter === "tudo" || p.status === "aprovado" || p.status === "publicado")
        .sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? "").localeCompare(a.time ?? "")),
    [posts, filter]
  );

  return (
    <div>
      {showFilter && (
        <div className="mb-4 flex justify-center gap-1 text-sm">
          {(["tudo", "aprovados"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 ${filter === f ? "bg-plum-600 text-white" : "text-plum-700 hover:bg-plum-100"}`}
            >
              {f === "tudo" ? "Tudo planejado" : "Só aprovados e publicados"}
            </button>
          ))}
        </div>
      )}

      {/* "celular" */}
      <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-[2.5rem] border-[10px] border-ink bg-white shadow-2xl">
        <div className="no-scrollbar max-h-[760px] overflow-y-auto">
          {/* barra superior */}
          <div className="sticky top-0 z-10 flex items-center justify-center border-b border-stone-100 bg-white/95 px-4 py-3 backdrop-blur">
            <span className="text-[15px] font-semibold">{client.handle || "usuario"}</span>
          </div>

          {/* cabeçalho do perfil */}
          <div className="px-4 pt-4">
            <div className="flex items-center gap-5">
              <Avatar client={client} size={82} ring />
              <div className="flex flex-1 justify-around text-center">
                <Stat n={grid.length} label="posts" />
                <Stat n={client.followers} label="seguidores" />
                <Stat n={client.following} label="seguindo" />
              </div>
            </div>
            <p className="mt-3 text-[13px] font-semibold">{client.name}</p>
            {client.bio && <p className="whitespace-pre-wrap text-[13px] leading-snug">{client.bio}</p>}
            <div className="mt-3 grid grid-cols-2 gap-1.5 text-[13px] font-semibold">
              <span className="rounded-lg bg-stone-100 py-1.5 text-center">Seguir</span>
              <span className="rounded-lg bg-stone-100 py-1.5 text-center">Mensagem</span>
            </div>
          </div>

          {/* abas */}
          <div className="mt-4 flex border-t border-stone-200">
            <span className="flex flex-1 justify-center border-b border-ink py-2.5"><IconGrid className="h-5 w-5" /></span>
            <span className="flex flex-1 justify-center py-2.5 text-stone-400"><IconReels className="h-5 w-5" /></span>
          </div>

          {/* grid 3 colunas (proporção 3:4, como no Instagram atual) */}
          {grid.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-stone-400">
              <IconImage className="h-10 w-10" />
              <p className="text-sm">Nenhum post para mostrar</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-[2px]">
              {grid.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onPostClick?.(p)}
                  className="group relative aspect-[3/4] overflow-hidden bg-stone-100"
                >
                  {p.media[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.media[0]} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
                  ) : (
                    <span className="flex h-full items-center justify-center p-2 text-[10px] text-stone-400">
                      {p.caption.slice(0, 40) || "sem imagem"}
                    </span>
                  )}
                  <span className="absolute right-1.5 top-1.5 text-white drop-shadow">
                    {p.format === "carrossel" && <IconCarousel />}
                    {p.format === "reels" && <IconReels />}
                  </span>
                  {showDates && (
                    <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1 text-[10px] text-white opacity-0 transition group-hover:opacity-100">
                      {formatShort(p.date)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div>
      <p className="text-[15px] font-semibold leading-tight">{formatCount(n)}</p>
      <p className="text-[12px] text-stone-600">{label}</p>
    </div>
  );
}
