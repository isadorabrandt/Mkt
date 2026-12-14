"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarPlus, Eye, Maximize2, Moon, Sun, X } from "lucide-react";
import { useWorkspace, gridPosts, ideas as ideasOf, byDate } from "@/lib/workspace";
import type { Post } from "@/lib/types";
import { averageColor } from "@/lib/colors";
import { addDays, todayISO } from "@/lib/dates";
import { Phone, ProfileHeader, GridTile } from "../PhoneProfile";
import { Segmented } from "../ui";

type Filter = "tudo" | "aprovados";

export default function FeedPlanner() {
  const { client, posts, openEditor, patchPosts, toast, updatePost } = useWorkspace();
  const [dark, setDark] = useState(false);
  const [filter, setFilter] = useState<Filter>("tudo");
  const [ghosts, setGhosts] = useState<string[]>([]);
  const [active, setActive] = useState<Post | null>(null);
  const [presenting, setPresenting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const ideaList = ideasOf(posts);
  const real = gridPosts(posts).filter((p) => filter === "tudo" || p.status === "aprovado" || p.status === "publicado");
  const ghostPosts = ideaList.filter((p) => ghosts.includes(p.id));
  const grid = [...ghostPosts, ...real];
  const locked = (p: Post) => p.status === "publicado";

  function onDragEnd(e: DragEndEvent) {
    setActive(null);
    if (!e.over || e.active.id === e.over.id) return;
    const a = real.find((p) => p.id === e.active.id);
    const b = real.find((p) => p.id === e.over!.id);
    if (!a || !b) return;
    if (locked(a) || locked(b)) {
      toast("Posts já publicados não mudam de lugar no perfil");
      return;
    }
    const movable = real.filter((p) => !locked(p));
    const slots = movable.map((p) => ({ date: p.date, time: p.time }));
    const next = arrayMove(movable, movable.indexOf(a), movable.indexOf(b));
    const patches = next
      .map((p, i) => ({ id: p.id, date: slots[i].date, time: slots[i].time }))
      .filter((x, i) => x.date !== next[i].date || x.time !== next[i].time);
    patchPosts(patches);
    toast(`Ordem atualizada: ${patches.length} posts trocaram de data`);
  }

  function scheduleIdea(p: Post) {
    const last = [...posts].filter((x) => x.date).sort(byDate).at(-1)?.date;
    const base = last && last >= todayISO() ? last : todayISO();
    updatePost(p, { date: addDays(base, 2), time: "18:00" });
    setGhosts((g) => g.filter((id) => id !== p.id));
    toast(`“${p.title}” agendado para ${addDays(base, 2).split("-").reverse().slice(0, 2).join("/")}`);
  }

  const phone = (interactive: boolean) => (
    <Phone dark={dark}>
      <ProfileHeader client={client} count={real.length} dark={dark} />
      {grid.length === 0 ? (
        <p className={`p-10 text-center text-sm ${dark ? "text-white/50" : "text-black/40"}`}>Nenhum post para mostrar.</p>
      ) : interactive ? (
        <SortableContext items={real.map((p) => p.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-3 gap-[2px]">
            {ghostPosts.map((p) => <GridTile key={p.id} post={p} ghost onClick={() => openEditor(p)} />)}
            {real.map((p) => <SortableTile key={p.id} post={p} locked={locked(p)} onOpen={() => openEditor(p)} />)}
          </div>
        </SortableContext>
      ) : (
        <div className="grid grid-cols-3 gap-[2px]">
          {real.map((p) => <GridTile key={p.id} post={p} />)}
        </div>
      )}
    </Phone>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_minmax(0,420px)_1fr]">
      {/* esquerda: controles */}
      <div className="space-y-5 lg:order-1">
        <div>
          <h2 className="font-display text-2xl font-semibold">Planejador do feed</h2>
          <p className="mt-1 max-w-xs text-sm text-muted">
            Arraste os quadrados para mudar a ordem. As datas ficam no lugar e os posts trocam entre si. Os já publicados ficam fixos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Segmented<Filter> size="sm" value={filter} onChange={setFilter} options={[{ value: "tudo", label: "Tudo" }, { value: "aprovados", label: "Só aprovados" }]} />
          <Segmented<"light" | "dark">
            size="sm"
            value={dark ? "dark" : "light"}
            onChange={(v) => setDark(v === "dark")}
            options={[{ value: "light", label: <><Sun size={13} /> Claro</> }, { value: "dark", label: <><Moon size={13} /> Escuro</> }]}
          />
        </div>
        <button className="btn-line" onClick={() => setPresenting(true)}><Maximize2 size={15} /> Modo apresentação</button>
        <ColorMap posts={grid.slice(0, 12)} />
      </div>

      {/* centro: celular */}
      <div className="lg:order-2">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={(e: DragStartEvent) => setActive(real.find((p) => p.id === e.active.id) ?? null)}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActive(null)}
        >
          {phone(true)}
          <DragOverlay>{active && <div className="w-[118px] rotate-3 shadow-2xl"><GridTile post={active} /></div>}</DragOverlay>
        </DndContext>
      </div>

      {/* direita: testar ideias */}
      <div className="lg:order-3">
        <div className="panel p-4">
          <p className="font-display text-base font-semibold">Testar ideias no feed</p>
          <p className="mt-0.5 text-xs text-muted">Toque numa ideia para ver como ela fica no topo do perfil, antes de agendar.</p>
          <div className="mt-3 space-y-2">
            {ideaList.length === 0 && <p className="py-4 text-center text-xs text-muted">O banco de ideias está vazio.</p>}
            {ideaList.map((p) => {
              const on = ghosts.includes(p.id);
              return (
                <div key={p.id} className={`flex items-center gap-3 rounded-xl p-1.5 transition ${on ? "bg-brand-soft" : "hover:bg-hush"}`}>
                  <button onClick={() => setGhosts((g) => (on ? g.filter((x) => x !== p.id) : [p.id, ...g]))} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-pressed={on}>
                    <span className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-hush">
                      {p.media[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.media[0]} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.title || "Ideia"}</span>
                      <span className="flex items-center gap-1 text-xs text-muted">{on ? <><X size={11} /> tirar do feed</> : <><Eye size={11} /> ver no feed</>}</span>
                    </span>
                  </button>
                  {on && (
                    <button className="btn-brand !px-2.5 !py-1.5 text-xs" onClick={() => scheduleIdea(p)} title="Agendar dois dias depois do último post">
                      <CalendarPlus size={14} /> Agendar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {presenting && (
        <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: client.brand.primary }}>
          <button onClick={() => setPresenting(false)} className="fixed right-5 top-5 z-10 rounded-full bg-white/90 p-2 text-ink shadow" aria-label="Fechar apresentação"><X size={18} /></button>
          <div className="flex min-h-full flex-col items-center justify-center gap-8 px-4 py-12 lg:flex-row lg:gap-20">
            <div className="max-w-sm text-center lg:text-left" style={{ color: client.brand.soft }}>
              {client.brand.logos[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={client.brand.logos[0]} alt="" className="mx-auto mb-6 h-24 w-24 rounded-2xl object-cover lg:mx-0" />
              )}
              <p className="font-display text-5xl font-semibold leading-[1.02]">{client.name}</p>
              <p className="mt-4 text-base opacity-80">Planejamento de conteúdo para o Instagram</p>
              <div className="mt-6 flex justify-center gap-1.5 lg:justify-start">
                {client.brand.palette.map((s) => <span key={s.hex} className="nail nail-gloss h-9 w-6" style={{ background: s.hex }} />)}
              </div>
            </div>
            <div className="w-full max-w-[380px]">{phone(false)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function SortableTile({ post, locked, onOpen }: { post: Post; locked: boolean; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: post.id, disabled: locked });
  return (
    <GridTile
      ref={setNodeRef}
      post={post}
      showMeta
      locked={locked}
      onClick={onOpen}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }}
      className={locked ? "" : "cursor-grab touch-none active:cursor-grabbing"}
      {...attributes}
      {...listeners}
    />
  );
}

/** mapa das cores médias dos 12 primeiros posts, na mesma disposição do grid */
function ColorMap({ posts }: { posts: Post[] }) {
  const [colors, setColors] = useState<Record<string, string>>({});
  const key = useMemo(() => posts.map((p) => p.media[0] ?? "").join("|"), [posts]);
  useEffect(() => {
    let alive = true;
    Promise.all(posts.map(async (p) => [p.id, p.media[0] ? await averageColor(p.media[0]) : "#e5e2ea"] as const)).then((r) => {
      if (alive) setColors(Object.fromEntries(r));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!posts.length) return null;
  return (
    <div className="panel max-w-xs p-4">
      <p className="font-display text-base font-semibold">Mapa de cores</p>
      <p className="mt-0.5 text-xs text-muted">A cor média de cada post, na ordem do grid. Ajuda a ver se o feed está equilibrado.</p>
      <div className="mt-3 grid w-40 grid-cols-3 gap-1.5">
        {posts.map((p) => (
          <span key={p.id} className="nail nail-gloss aspect-[3/4] w-full transition-colors duration-500" style={{ background: colors[p.id] ?? "#eee" }} title={p.title} />
        ))}
      </div>
    </div>
  );
}
