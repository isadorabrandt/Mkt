"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Check, MessageCircle } from "lucide-react";
import { store } from "@/lib/store";
import type { ClientEvent } from "@/lib/types";
import { Avatar } from "./ui";

/** "agora", "há 5 min", "há 2 h", "ontem", "há 3 dias", "12 dez" */
function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d === 1) return "ontem";
  if (d < 7) return `há ${d} dias`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
}

/** Sino com as respostas dos clientes: aprovações e pedidos de ajuste. */
export default function Notifications({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [events, setEvents] = useState<ClientEvent[] | null>(null);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  /** o que era novo quando o painel abriu, para continuar destacado enquanto ele está aberto */
  const [highlight, setHighlight] = useState<string>("");
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const [ev, seen] = await Promise.all([store.listEvents(), seenAt ? Promise.resolve(seenAt) : store.eventsSeenAt()]);
      setEvents(ev);
      if (!seenAt) setSeenAt(seen);
    } catch {
      setEvents((e) => e ?? []);
    }
  }, [seenAt]);

  // busca ao abrir a tela, a cada minuto e quando a aba volta ao foco
  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = events && seenAt ? events.filter((e) => e.created_at > seenAt).length : 0;

  function toggle() {
    if (open) return setOpen(false);
    setOpen(true);
    setHighlight(seenAt ?? "");
    const newest = events?.[0]?.created_at;
    if (newest && seenAt && newest > seenAt) {
      setSeenAt(newest);
      store.markEventsSeen(newest).catch(() => {});
    }
  }

  function go(e: ClientEvent) {
    setOpen(false);
    router.push(`/clientes/${e.client_id}?v=quadro${e.post_id ? `&post=${e.post_id}` : ""}`);
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button onClick={toggle} className="btn-line relative !px-2.5 text-muted" aria-label={unread ? `Avisos: ${unread} novos` : "Avisos"} title="Respostas dos clientes">
        <Bell size={16} />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="tabular absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ios-red px-1 text-[10px] font-semibold text-white ring-2 ring-white"
            >
              {unread > 9 ? "9+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(380px,calc(100vw-24px))] origin-top-right overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,.35),0_0_0_.5px_rgba(0,0,0,.08)] max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-display text-[17px] font-semibold">Respostas dos clientes</p>
              {events && events.length > 0 && <span className="text-xs text-muted">últimas {events.length}</span>}
            </div>
            <div className="max-h-[min(460px,70dvh)] overflow-y-auto">
              {!events ? (
                <p className="px-4 py-8 text-center text-sm text-muted">Carregando…</p>
              ) : events.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <Bell className="mx-auto mb-3 text-muted/50" size={26} />
                  <p className="text-sm font-medium">Nenhuma resposta ainda</p>
                  <p className="mt-1 text-xs text-muted">Quando um cliente aprovar ou pedir ajuste, aparece aqui.</p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {events.map((e) => {
                    const isNew = !!highlight && e.created_at > highlight;
                    const ok = e.kind === "aprovado";
                    return (
                      <li key={e.id}>
                        <button onClick={() => go(e)} className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-hush ${isNew ? "bg-brand-soft/50" : ""}`}>
                          <span className="relative shrink-0">
                            {e.client ? <Avatar client={e.client} size={38} /> : <span className="block h-[38px] w-[38px] rounded-full bg-fill" />}
                            <span className={`absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full text-white ring-2 ring-white ${ok ? "bg-ios-green" : "bg-ios-red"}`}>
                              {ok ? <Check size={11} strokeWidth={3} /> : <MessageCircle size={10} strokeWidth={2.6} />}
                            </span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13.5px] leading-snug">
                              <strong className="font-semibold">{e.client?.name ?? "Cliente"}</strong>{" "}
                              {ok ? "aprovou" : "pediu ajuste em"} {e.post?.title ? <>“{e.post.title}”</> : "um post"}
                            </span>
                            {e.comment && <span className="mt-1 line-clamp-2 block rounded-xl bg-fill px-2.5 py-1.5 text-[12.5px] text-ink/80">“{e.comment}”</span>}
                            <span className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted">
                              {isNew && <span className="h-1.5 w-1.5 rounded-full bg-ios-blue" />}
                              {ago(e.created_at)}
                            </span>
                          </span>
                          {e.post?.media[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={e.post.media[0]} alt="" className="h-12 w-[38px] shrink-0 rounded-lg object-cover" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
