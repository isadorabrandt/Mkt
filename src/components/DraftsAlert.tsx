"use client";

import { useMemo, useState } from "react";
import { EyeOff, Send, TriangleAlert } from "lucide-react";
import { useWorkspace } from "@/lib/workspace";
import type { Post } from "@/lib/types";
import { formatDayMonth } from "@/lib/dates";
import { Modal } from "./ui";

/** o que o cliente enxerga no link: posts com data e fora do rascunho */
export const visibleToClient = (p: Post) => p.status !== "rascunho" && !!p.date;
/** rascunhos que já dá para mandar: têm arte e data */
export const sendableDraft = (p: Post) => p.status === "rascunho" && !!p.date && p.media.length > 0;

/**
 * Avisa quando há posts escondidos do cliente por estarem em rascunho.
 * banner: o cliente não vê nada. chip: parte está escondida.
 */
export default function DraftsAlert() {
  const { posts } = useWorkspace();
  const [open, setOpen] = useState(false);
  const drafts = useMemo(() => posts.filter(sendableDraft), [posts]);
  const visible = useMemo(() => posts.filter(visibleToClient).length, [posts]);
  if (!drafts.length) return null;

  const n = drafts.length;
  return (
    <>
      {visible === 0 ? (
        <div className="mx-auto mt-3 flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] bg-[#fff1e6] px-4 py-3 text-[#8a4b12] shadow-[0_0_0_.5px_rgba(138,75,18,.15)]">
          <TriangleAlert size={18} className="shrink-0" />
          <p className="mr-auto min-w-0 text-sm">
            <strong className="font-semibold">O cliente ainda não vê nenhum post.</strong>{" "}
            {n === 1 ? "O post está" : `Os ${n} posts estão`} em rascunho, e rascunhos ficam escondidos do cliente.
          </p>
          <button onClick={() => setOpen(true)} className="btn shrink-0 bg-[#8a4b12] !py-1.5 text-sm text-white hover:bg-[#6f3c0e]">
            <Send size={14} /> Enviar para aprovação
          </button>
        </div>
      ) : (
        <div className="mx-auto mt-3 flex max-w-[1400px] justify-end">
          <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-xs font-medium text-muted shadow-sm ring-1 ring-line transition hover:text-ink">
            <EyeOff size={13} /> {n} {n === 1 ? "rascunho escondido" : "rascunhos escondidos"} do cliente · <span className="text-brand">enviar</span>
          </button>
        </div>
      )}
      <SendModal open={open} onClose={() => setOpen(false)} drafts={drafts} />
    </>
  );
}

function SendModal({ open, onClose, drafts }: { open: boolean; onClose: () => void; drafts: Post[] }) {
  const { posts, setStatusMany } = useWorkspace();
  const [off, setOff] = useState<string[]>([]);
  const chosen = drafts.filter((p) => !off.includes(p.id));
  const ideas = posts.filter((p) => p.status === "rascunho" && !p.date).length;
  const noCaption = chosen.filter((p) => !p.caption.trim()).length;
  const sorted = [...drafts].sort((a, b) => (a.date! + (a.time ?? "")).localeCompare(b.date! + (b.time ?? "")));

  async function send() {
    onClose();
    await setStatusMany(chosen, "aprovacao", `${chosen.length} ${chosen.length === 1 ? "post enviado" : "posts enviados"} para aprovação`);
    setOff([]);
  }

  return (
    <Modal open={open} onClose={onClose} className="max-w-2xl">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="px-5 pb-3 pt-5">
          <h2 className="font-display text-xl font-semibold">Enviar para aprovação</h2>
          <p className="text-sm text-muted">Os posts marcados passam para “Em aprovação” e aparecem para o cliente. Toque num post para deixá-lo de fora.</p>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {sorted.map((p) => {
              const on = !off.includes(p.id);
              return (
                <button key={p.id} onClick={() => setOff((o) => (on ? [...o, p.id] : o.filter((x) => x !== p.id)))} className="text-left" aria-pressed={on}>
                  <span className={`relative block aspect-[4/5] overflow-hidden rounded-lg ring-2 ring-offset-1 transition ${on ? "ring-brand" : "opacity-40 ring-transparent"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.media[0]} alt="" className="h-full w-full object-cover" />
                    {!p.caption.trim() && <span className="absolute inset-x-1 bottom-1 rounded bg-black/60 px-1 text-center text-[9px] text-white">sem legenda</span>}
                  </span>
                  <span className="tabular mt-1 block text-[11px] text-muted">{formatDayMonth(p.date!)}</span>
                </button>
              );
            })}
          </div>
          {(noCaption > 0 || ideas > 0) && (
            <div className="mt-4 space-y-1 text-xs text-muted">
              {noCaption > 0 && <p>· {noCaption} {noCaption === 1 ? "post marcado está" : "posts marcados estão"} sem legenda. O cliente vai ver só a arte.</p>}
              {ideas > 0 && <p>· {ideas} {ideas === 1 ? "rascunho está" : "rascunhos estão"} no banco de ideias, sem data. Posts sem data não aparecem para o cliente.</p>}
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-4">
          <button className="btn-quiet" onClick={onClose}>Cancelar</button>
          <button className="btn-brand" disabled={!chosen.length} onClick={send}>
            <Send size={15} /> Enviar {chosen.length} para aprovação
          </button>
        </div>
      </div>
    </Modal>
  );
}
