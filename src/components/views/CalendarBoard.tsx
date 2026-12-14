"use client";

import { useMemo, useState } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { ChevronLeft, ChevronRight, Lightbulb, Plus } from "lucide-react";
import type { Pillar, Post } from "@/lib/types";
import { FORMAT_LABEL, STATUS_COLOR } from "@/lib/types";
import { MONTHS, WEEKDAYS, WEEKDAYS_LONG, addDays, fromISO, monthGrid, todayISO, weekOf } from "@/lib/dates";
import { byDate } from "@/lib/workspace";
import { Segmented } from "../ui";
import { CarouselGlyph, ReelsGlyph } from "../PhoneProfile";

type Mode = "mes" | "semana";

/**
 * Calendário reutilizado pela agência (editável, com arrastar e soltar)
 * e pelo link do cliente (só leitura).
 */
export default function CalendarBoard({
  posts,
  pillars,
  onOpen,
  editable = false,
  onMove,
  onCreate,
  showIdeas = false,
}: {
  posts: Post[];
  pillars: Pillar[];
  onOpen: (p: Post) => void;
  editable?: boolean;
  onMove?: (p: Post, date: string | null) => void;
  onCreate?: (date: string) => void;
  showIdeas?: boolean;
}) {
  const today = todayISO();
  const [mode, setMode] = useState<Mode>("mes");
  const [cursor, setCursor] = useState(today);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [dragging, setDragging] = useState<Post | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } })
  );

  const visible = posts.filter((p) => !hidden.has(p.pillar ?? "__none"));
  const byDay = useMemo(() => {
    const m: Record<string, Post[]> = {};
    for (const p of visible.filter((x) => x.date).sort(byDate)) (m[p.date!] ??= []).push(p);
    return m;
  }, [visible]);
  const ideaList = visible.filter((p) => !p.date);

  const c = fromISO(cursor);
  const days = mode === "mes" ? monthGrid(c.getFullYear(), c.getMonth()) : weekOf(cursor).map((iso) => ({ iso, day: fromISO(iso).getDate(), inMonth: true }));
  const title =
    mode === "mes"
      ? `${MONTHS[c.getMonth()]} ${c.getFullYear()}`
      : (() => {
          const w = weekOf(cursor);
          const a = fromISO(w[0]), b = fromISO(w[6]);
          return `${a.getDate()} ${MONTHS[a.getMonth()].slice(0, 3)} – ${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3)}`;
        })();

  const shift = (n: number) => {
    if (mode === "semana") return setCursor(addDays(cursor, 7 * n));
    const d = new Date(c.getFullYear(), c.getMonth() + n, 1);
    setCursor(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`);
  };

  function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    const p = posts.find((x) => x.id === e.active.id);
    if (!p || !e.over || !onMove) return;
    const target = e.over.id === "ideas" ? null : (e.over.id as string);
    if (target !== p.date) onMove(p, target);
  }

  const togglePillar = (id: string) =>
    setHidden((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const grid = (
    <div className="min-w-0 flex-1">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="font-display text-[30px] capitalize leading-none">{title}</h2>
        <div className="flex items-center">
          <button className="btn-quiet !p-1.5" onClick={() => shift(-1)} aria-label="Anterior"><ChevronLeft size={18} /></button>
          <button className="btn-quiet !px-2.5 !py-1 text-xs" onClick={() => setCursor(today)}>Hoje</button>
          <button className="btn-quiet !p-1.5" onClick={() => shift(1)} aria-label="Próximo"><ChevronRight size={18} /></button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-3">
          <div className="hidden flex-wrap gap-1 md:flex">
            {pillars.map((pl) => (
              <button
                key={pl.id}
                onClick={() => togglePillar(pl.id)}
                className={`chip transition ${hidden.has(pl.id) ? "text-muted line-through opacity-60" : "bg-surface text-ink ring-1 ring-line"}`}
                aria-pressed={!hidden.has(pl.id)}
                title="Mostrar/ocultar pilar"
              >
                <span className="nail h-2.5 w-2.5" style={{ background: pl.color, opacity: hidden.has(pl.id) ? 0.4 : 1 }} />
                {pl.name}
              </button>
            ))}
          </div>
          <Segmented<Mode> size="sm" value={mode} onChange={setMode} options={[{ value: "mes", label: "Mês" }, { value: "semana", label: "Semana" }]} />
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line">
          {(mode === "mes" ? WEEKDAYS : days.map((d) => `${WEEKDAYS[fromISO(d.iso).getDay()]} ${d.day}`)).map((w, i) => (
            <div key={i} className="px-2 py-2 text-[11px] font-medium text-muted">{w}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map(({ iso, day, inMonth }) => (
            <DayCell
              key={iso}
              iso={iso}
              day={day}
              dim={!inMonth}
              isToday={iso === today}
              past={iso < today}
              tall={mode === "semana"}
              editable={editable}
              onCreate={onCreate}
            >
              {(byDay[iso] ?? []).map((p) =>
                editable ? (
                  <DraggableCard key={p.id} post={p} pillars={pillars} onOpen={onOpen} big={mode === "semana"} />
                ) : (
                  <Card key={p.id} post={p} pillars={pillars} onOpen={onOpen} big={mode === "semana"} />
                )
              )}
            </DayCell>
          ))}
        </div>
      </div>
      {mode === "semana" && <p className="mt-2 text-xs text-muted">{WEEKDAYS_LONG[fromISO(today).getDay()]} é hoje.</p>}
    </div>
  );

  if (!editable) return grid;

  return (
    <DndContext sensors={sensors} onDragStart={(e: DragStartEvent) => setDragging(posts.find((p) => p.id === e.active.id) ?? null)} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className="flex flex-col gap-5 xl:flex-row">
        {grid}
        {showIdeas && <IdeasTray ideas={ideaList} pillars={pillars} onOpen={onOpen} />}
      </div>
      <DragOverlay dropAnimation={{ duration: 180 }}>
        {dragging && <div className="w-40 rotate-2"><Card post={dragging} pillars={pillars} onOpen={() => {}} big /></div>}
      </DragOverlay>
    </DndContext>
  );
}

function DayCell({
  iso, day, dim, isToday, past, tall, editable, onCreate, children,
}: {
  iso: string; day: number; dim: boolean; isToday: boolean; past: boolean; tall: boolean; editable: boolean;
  onCreate?: (d: string) => void; children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: iso, disabled: !editable });
  return (
    <div
      ref={setNodeRef}
      className={`group relative border-b border-r border-line p-1.5 transition-colors [&:nth-child(7n)]:border-r-0 ${tall ? "min-h-[420px]" : "min-h-[92px] md:min-h-[128px]"} ${
        dim ? "bg-black/[.015]" : past ? "bg-white/40" : "bg-white/70 hover:bg-white"
      } ${isOver ? "!bg-brand-soft" : ""}`}
    >
      <div className="mb-1 flex items-center justify-between">
        <span className={`tabular flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs ${isToday ? "bg-brand font-semibold text-brand-ink" : dim ? "text-muted/50" : "text-ink/80"}`}>
          {day}
        </span>
        {editable && onCreate && (
          <button onClick={() => onCreate(iso)} className="rounded-md p-0.5 text-muted opacity-0 transition hover:bg-hush hover:text-brand group-hover:opacity-100 max-md:hidden" aria-label="Novo post neste dia">
            <Plus size={15} />
          </button>
        )}
      </div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function DraggableCard(props: { post: Post; pillars: Pillar[]; onOpen: (p: Post) => void; big?: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.post.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={`touch-manipulation ${isDragging ? "opacity-30" : ""}`}>
      <Card {...props} />
    </div>
  );
}

function Card({ post, pillars, onOpen, big }: { post: Post; pillars: Pillar[]; onOpen: (p: Post) => void; big?: boolean }) {
  const pillar = pillars.find((p) => p.id === post.pillar);
  return (
    <button
      onClick={() => onOpen(post)}
      className={`group/card relative flex w-full items-center gap-1.5 overflow-hidden rounded-[10px] bg-surface text-left shadow-[0_0_0_.5px_rgba(0,0,0,.07),0_1px_2px_rgba(0,0,0,.04)] transition duration-300 [transition-timing-function:var(--ease-spring)] hover:-translate-y-0.5 hover:shadow-[0_8px_18px_-8px_rgba(0,0,0,.25)] active:scale-[.97] ${big ? "flex-col items-stretch p-1.5" : "p-1"}`}
      style={{ boxShadow: `inset 3px 0 0 ${pillar?.color ?? "transparent"}` }}
    >
      <span className={`relative shrink-0 overflow-hidden rounded-md bg-hush ${big ? "aspect-[4/5] w-full" : "h-9 w-7 md:h-10 md:w-8"}`}>
        {post.media[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.media[0]} alt="" draggable={false} className="h-full w-full object-cover" />
        )}
        {big && (
          <span className="absolute right-1 top-1 text-white drop-shadow">
            {post.format === "carrossel" && <CarouselGlyph />}
            {post.format === "reels" && <ReelsGlyph />}
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1 max-md:hidden">
        <span className="flex items-center gap-1 text-[11px] font-medium leading-tight">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: STATUS_COLOR[post.status] }} />
          <span className="truncate">{post.title || FORMAT_LABEL[post.format]}</span>
        </span>
        <span className="block truncate text-[10px] text-muted">{post.time ?? ""} {FORMAT_LABEL[post.format]}</span>
      </span>
    </button>
  );
}

function IdeasTray({ ideas, pillars, onOpen }: { ideas: Post[]; pillars: Pillar[]; onOpen: (p: Post) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: "ideas" });
  return (
    <aside ref={setNodeRef} className={`panel shrink-0 p-3 transition xl:w-64 ${isOver ? "ring-2 ring-brand" : ""}`}>
      <p className="flex items-center gap-1.5 px-1 font-display text-base"><Lightbulb size={16} className="text-ios-orange" /> Banco de ideias</p>
      <p className="px-1 pb-3 text-xs text-muted">Arraste uma ideia para um dia. Solte um post aqui para tirar a data.</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 xl:grid-cols-2">
        {ideas.map((p) => <DraggableCard key={p.id} post={p} pillars={pillars} onOpen={onOpen} big />)}
        {ideas.length === 0 && <p className="col-span-full px-1 py-6 text-center text-xs text-muted">Nenhuma ideia guardada.</p>}
      </div>
    </aside>
  );
}
