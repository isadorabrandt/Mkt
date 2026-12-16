"use client";

import { useMemo, useState } from "react";
import { Check, Layers, Lightbulb } from "lucide-react";
import type { Post } from "@/lib/types";
import { STATUS_COLOR, STATUS_LABEL } from "@/lib/types";
import { formatDayMonth } from "@/lib/dates";
import { Modal } from "./ui";

type Filter = "todos" | "datas" | "ideias";

/** escolhe posts que já estão no sistema para juntar as artes num carrossel */
export default function PickPostsModal({
  open,
  onClose,
  posts,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  posts: Post[];
  onPick: (chosen: Post[], removeOriginals: boolean) => void;
}) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [remove, setRemove] = useState(true);
  const [filter, setFilter] = useState<Filter>("todos");

  const list = useMemo(() => {
    const withArt = posts.filter((p) => p.media.length);
    const dated = withArt.filter((p) => p.date).sort((a, b) => (a.date! + (a.time ?? "")).localeCompare(b.date! + (b.time ?? "")));
    const ideas = withArt.filter((p) => !p.date);
    if (filter === "datas") return dated;
    if (filter === "ideias") return ideas;
    return [...dated, ...ideas];
  }, [posts, filter]);

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const picked = chosen.map((id) => posts.find((p) => p.id === id)).filter(Boolean) as Post[];
  const images = picked.reduce((n, p) => n + p.media.length, 0);

  function close() {
    setChosen([]);
    onClose();
  }

  return (
    <Modal open={open} onClose={close} className="max-w-2xl">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="px-5 pb-3 pt-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Layers size={18} /></span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold">Usar posts já adicionados</h2>
              <p className="text-sm text-muted">Toque nos posts na ordem em que as artes devem aparecer no carrossel.</p>
            </div>
          </div>
          <div className="mt-4 inline-flex gap-0.5 rounded-full bg-fill p-1 text-[13px] font-medium">
            {([["todos", "Todos"], ["datas", "Com data"], ["ideias", "Banco de ideias"]] as [Filter, string][]).map(([v, label]) => (
              <button key={v} onClick={() => setFilter(v)} className={`rounded-full px-3 py-1 transition ${filter === v ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          {list.length === 0 ? (
            <p className="rounded-2xl bg-hush px-4 py-10 text-center text-sm text-muted">Nenhum outro post com arte por aqui ainda.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {list.map((p) => {
                const n = chosen.indexOf(p.id) + 1;
                return (
                  <button key={p.id} onClick={() => toggle(p.id)} className="group text-left" aria-pressed={n > 0}>
                    <span className={`relative block aspect-[4/5] overflow-hidden rounded-xl bg-hush ring-2 ring-offset-2 transition ${n ? "ring-brand" : "ring-transparent group-hover:ring-ink/15"}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.media[0]} alt="" className={`h-full w-full object-cover transition ${n ? "scale-[.97]" : ""}`} />
                      {p.media.length > 1 && (
                        <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white"><Layers size={10} /> {p.media.length}</span>
                      )}
                      <span className={`absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold transition ${n ? "bg-brand text-white" : "border-2 border-white/90 bg-black/15"}`}>{n || ""}</span>
                    </span>
                    <span className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
                      {p.date ? (
                        <>
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: STATUS_COLOR[p.status] }} title={STATUS_LABEL[p.status]} />
                          <span className="tabular">{formatDayMonth(p.date)}{p.time && ` · ${p.time}`}</span>
                        </>
                      ) : (
                        <><Lightbulb size={11} /> Ideia</>
                      )}
                    </span>
                    <span className="block truncate text-xs font-medium">{p.title || p.caption.split("\n")[0] || "Sem título"}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-line px-5 py-4">
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" checked={remove} onChange={(e) => setRemove(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-brand)]" />
            <span>
              Tirar do planejamento os posts escolhidos
              <span className="block text-xs text-muted">As artes passam a ser deste carrossel. Eles só saem quando você salvar, e dá para desfazer.</span>
            </span>
          </label>
          <div className="flex items-center justify-end gap-2">
            <button className="btn-quiet" onClick={close}>Cancelar</button>
            <button
              className="btn-brand"
              disabled={!picked.length}
              onClick={() => {
                onPick(picked, remove);
                close();
              }}
            >
              <Check size={15} /> {picked.length ? `Adicionar ${images} ${images === 1 ? "arte" : "artes"}` : "Escolha os posts"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
