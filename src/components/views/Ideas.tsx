"use client";

import { useState } from "react";
import { CalendarPlus, Plus } from "lucide-react";
import { useWorkspace, ideas as ideasOf } from "@/lib/workspace";
import { FORMAT_LABEL } from "@/lib/types";
import { todayISO } from "@/lib/dates";
import { rise } from "../ui";

export default function Ideas() {
  const { client, posts, savePost, openEditor, updatePost, toast } = useWorkspace();
  const [title, setTitle] = useState("");
  const [pillar, setPillar] = useState<string | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const list = ideasOf(posts).filter((p) => !filter || p.pillar === filter);

  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await savePost({
      client_id: client.id, date: null, time: null, format: "feed", media: [], title: title.trim(), caption: "",
      first_comment: "", pillar: pillar ?? client.brand.pillars[0]?.id ?? null, status: "rascunho", notes: "", comments: [],
    });
    setTitle("");
    toast("Ideia guardada");
  }

  return (
    <div>
      <div className="mb-6 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <h2 className="font-display text-2xl font-semibold">Banco de ideias</h2>
          <p className="text-sm text-muted">Pautas sem data. Agende quando fizer sentido, ou arraste para o calendário.</p>
        </div>
        <div className="flex flex-wrap gap-1">
          <button onClick={() => setFilter(null)} className={`chip ${!filter ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>Todas</button>
          {client.brand.pillars.map((p) => (
            <button key={p.id} onClick={() => setFilter(filter === p.id ? null : p.id)} className={`chip ${filter === p.id ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
              <span className="nail h-2.5 w-2.5" style={{ background: p.color }} />{p.name}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={quickAdd} className="panel mb-6 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <input className="field border-transparent !bg-hush" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Anote uma ideia rápida: “antes e depois da manutenção”…" />
        <div className="flex shrink-0 gap-1">
          {client.brand.pillars.map((p) => (
            <button type="button" key={p.id} onClick={() => setPillar(p.id)} title={p.name} aria-label={p.name}
              className={`rounded-md p-1 transition ${(pillar ?? client.brand.pillars[0]?.id) === p.id ? "-translate-y-0.5 bg-ink/10" : ""}`}>
              <span className="nail block h-4 w-4" style={{ background: p.color }} />
            </button>
          ))}
        </div>
        <button className="btn-ink shrink-0" disabled={!title.trim()}><Plus size={15} /> Guardar ideia</button>
      </form>

      {list.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">Nenhuma ideia aqui. Anote a primeira no campo acima.</p>
      ) : (
        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
          {list.map((p, idx) => {
            const pl = client.brand.pillars.find((x) => x.id === p.pillar);
            return (
              <article key={p.id} style={rise(Math.min(idx, 12))} className="rise panel lift zoom-img mb-4 break-inside-avoid overflow-hidden">
                <button onClick={() => openEditor(p)} className="block w-full overflow-hidden text-left">
                  {p.media[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.media[0]} alt="" className="aspect-[4/5] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[4/3] items-end p-4" style={{ background: (pl?.color ?? "#999") + "22" }}>
                      <span className="font-display text-xl font-semibold leading-tight" style={{ color: pl?.color }}>{p.title}</span>
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-sm font-medium">{p.title || "Ideia"}</p>
                    {p.caption && <p className="mt-1 line-clamp-3 text-xs text-muted">{p.caption}</p>}
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                      {pl && <span className="nail h-2.5 w-2.5" style={{ background: pl.color }} />}
                      {pl?.name} · {FORMAT_LABEL[p.format]}
                    </p>
                  </div>
                </button>
                <div className="flex border-t border-line">
                  <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-2 text-xs font-medium text-brand hover:bg-hush">
                    <CalendarPlus size={14} /> Agendar
                    <input
                      type="date"
                      min={todayISO()}
                      className="sr-only"
                      onChange={(e) => {
                        if (!e.target.value) return;
                        updatePost(p, { date: e.target.value, time: "18:00" });
                        toast(`“${p.title}” foi para o calendário`);
                      }}
                      onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
                    />
                  </label>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
