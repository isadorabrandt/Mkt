"use client";

import { useMemo, useState } from "react";
import type { Post } from "@/lib/types";
import { FORMAT_LABEL, STATUS_DOT } from "@/lib/types";
import { MONTHS, WEEKDAYS, formatLong, monthGrid, todayISO } from "@/lib/dates";
import { IconChevronLeft, IconChevronRight, IconPlus } from "./icons";
import { StatusBadge } from "./ui";

const sortPosts = (a: Post, b: Post) =>
  a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");

export default function CalendarView({
  posts,
  onPostClick,
  onDayClick,
  onMovePost,
}: {
  posts: Post[];
  onPostClick: (p: Post) => void;
  onDayClick?: (iso: string) => void; // só na visão da agência
  onMovePost?: (p: Post, iso: string) => void; // arrastar e soltar
}) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [dragOver, setDragOver] = useState<string | null>(null);
  const today = todayISO();

  const days = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const byDay = useMemo(() => {
    const map: Record<string, Post[]> = {};
    for (const p of [...posts].sort(sortPosts)) (map[p.date] ??= []).push(p);
    return map;
  }, [posts]);

  const monthKey = `${ym.y}-${String(ym.m + 1).padStart(2, "0")}`;
  const monthPosts = posts.filter((p) => p.date.startsWith(monthKey)).sort(sortPosts);

  const shift = (n: number) =>
    setYm(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-2xl capitalize text-plum-800">
          {MONTHS[ym.m]} <span className="text-plum-400">{ym.y}</span>
        </h2>
        <div className="flex items-center gap-1">
          <button className="btn-ghost px-2" onClick={() => shift(-1)} aria-label="Mês anterior">
            <IconChevronLeft />
          </button>
          <button className="btn-ghost" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>
            Hoje
          </button>
          <button className="btn-ghost px-2" onClick={() => shift(1)} aria-label="Próximo mês">
            <IconChevronRight />
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-plum-100 bg-plum-50/60">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-2 text-center text-[11px] font-medium uppercase tracking-wider text-plum-600">
              {w}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map(({ iso, day, inMonth }) => {
            const list = byDay[iso] ?? [];
            return (
              <div
                key={iso}
                onDragOver={onMovePost ? (e) => { e.preventDefault(); setDragOver(iso); } : undefined}
                onDragLeave={onMovePost ? () => setDragOver(null) : undefined}
                onDrop={
                  onMovePost
                    ? (e) => {
                        e.preventDefault();
                        setDragOver(null);
                        const p = posts.find((x) => x.id === e.dataTransfer.getData("text/plain"));
                        if (p && p.date !== iso) onMovePost(p, iso);
                      }
                    : undefined
                }
                className={`group relative min-h-20 border-b border-r border-plum-100 p-1 sm:min-h-28 sm:p-1.5 ${
                  inMonth ? "bg-white" : "bg-plum-50/40"
                } ${dragOver === iso ? "ring-2 ring-inset ring-plum-400" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                      iso === today ? "bg-plum-600 font-semibold text-white" : inMonth ? "text-ink" : "text-plum-300"
                    }`}
                  >
                    {day}
                  </span>
                  {onDayClick && (
                    <button
                      onClick={() => onDayClick(iso)}
                      className="rounded-full p-0.5 text-plum-400 opacity-0 transition hover:bg-plum-100 hover:text-plum-700 group-hover:opacity-100 max-sm:hidden"
                      aria-label="Novo post neste dia"
                    >
                      <IconPlus className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-1 space-y-1">
                  {list.map((p) => (
                    <button
                      key={p.id}
                      draggable={!!onMovePost}
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
                      onClick={() => onPostClick(p)}
                      className="flex w-full items-center gap-1.5 rounded-lg bg-plum-50 p-0.5 text-left hover:bg-plum-100 sm:p-1"
                      title={p.caption.slice(0, 80)}
                    >
                      {p.media[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.media[0]} alt="" className="h-7 w-6 shrink-0 rounded object-cover sm:h-8 sm:w-7" />
                      ) : (
                        <span className="h-7 w-6 shrink-0 rounded bg-plum-200 sm:h-8 sm:w-7" />
                      )}
                      <span className="min-w-0 max-sm:hidden">
                        <span className="flex items-center gap-1 text-[11px] font-medium text-plum-800">
                          <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[p.status]}`} />
                          {FORMAT_LABEL[p.format]}
                        </span>
                        {p.time && <span className="block text-[10px] text-plum-500">{p.time}</span>}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Agenda do mês (útil principalmente no celular) */}
      <div className="mt-8">
        <h3 className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-plum-500">
          Posts de {MONTHS[ym.m]} · {monthPosts.length}
        </h3>
        {monthPosts.length === 0 ? (
          <p className="text-sm text-plum-700/60">Nenhum post neste mês.</p>
        ) : (
          <div className="space-y-2">
            {monthPosts.map((p) => (
              <button key={p.id} onClick={() => onPostClick(p)} className="card flex w-full items-center gap-4 p-3 text-left hover:bg-white">
                {p.media[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.media[0]} alt="" className="h-16 w-12 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="h-16 w-12 shrink-0 rounded-lg bg-plum-100" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-plum-800">
                    {formatLong(p.date)} {p.time && <span className="font-normal text-plum-500">· {p.time}</span>}
                  </p>
                  <p className="truncate text-sm text-plum-700/70">{p.caption || "Sem legenda"}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-xs text-plum-500">{FORMAT_LABEL[p.format]}</span>
                  <StatusBadge status={p.status} />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
