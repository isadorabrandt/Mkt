"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Grid3x3, List, MessageCircle, Pencil, Sparkles, X } from "lucide-react";
import { isDemo } from "@/lib/store";
import type { Client, Post, SharedView } from "@/lib/types";
import { FORMAT_LABEL, STATUS_LABEL } from "@/lib/types";
import { brandVars, readableOn } from "@/lib/colors";
import { MONTHS, formatLong, relative, todayISO, fromISO } from "@/lib/dates";
import { byDate, gridPosts } from "@/lib/workspace";
import InstaPost from "@/components/InstaPost";
import { Phone, ProfileHeader, GridTile } from "@/components/PhoneProfile";
import CalendarBoard from "@/components/views/CalendarBoard";
import { Modal, Segmented, Spinner, StatusChip } from "@/components/ui";
import DownloadButton from "@/components/DownloadButton";
import { usePointerFx } from "@/lib/usePointerFx";

type Tab = "feed" | "calendario" | "lista";

export type FeedbackFn = (postId: string, approve: boolean, text: string) => Promise<void>;

/**
 * Portal do cliente: feed, calendário, lista, revisão um por um e downloads.
 * Usado pelo link público (/c/codigo) e pela área do cliente logado (/cliente/id).
 */
export default function Portal({
  load: loadData,
  feedback,
  topBar,
  unavailable,
}: {
  load: () => Promise<SharedView | null>;
  feedback: FeedbackFn;
  topBar?: React.ReactNode;
  unavailable?: React.ReactNode;
}) {
  const [view, setView] = useState<SharedView | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("feed");
  const [open, setOpen] = useState<Post | null>(null);
  const [reviewing, setReviewing] = useState(false);
  usePointerFx();

  const load = useCallback(() => {
    loadData().then(setView).catch(() => setView(null));
  }, [loadData]);
  useEffect(load, [load]);

  if (view === undefined) return <Spinner />;
  if (view === null)
    return unavailable ?? (
      <main className="flex min-h-screen items-center justify-center bg-ink p-6 text-center text-white">
        <div>
          <p className="font-display text-3xl font-semibold">Este link não está disponível</p>
          <p className="mx-auto mt-2 max-w-md text-white/70">
            {isDemo
              ? "O sistema está em modo demonstração, então o link só abre no mesmo navegador em que os posts foram criados. Para enviar a clientes, conecte o Supabase (veja o README)."
              : "Peça um novo link para quem cuida das suas redes."}
          </p>
        </div>
      </main>
    );

  const { client, posts } = view;
  const pending = posts.filter((p) => p.status === "aprovacao").sort(byDate);
  const ready = posts.filter((p) => (p.status === "aprovado" || p.status === "publicado") && p.media.length).sort(byDate);
  const fg = readableOn(client.brand.primary);
  const monthName = MONTHS[fromISO(todayISO()).getMonth()];

  return (
    <div style={brandVars(client.brand.primary, client.brand.soft)} className="min-h-screen bg-canvas">
      <header className="relative overflow-hidden bg-brand" style={{ color: fg }}>
        {topBar && <div className="mx-auto flex max-w-5xl items-center justify-end gap-2 px-5 pt-4">{topBar}</div>}
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 pb-8 pt-8 sm:flex-row sm:items-end">
          {client.brand.logos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={client.brand.logos[0]} alt="" className="h-16 w-16 rounded-2xl object-cover ring-1 ring-white/20" />
          ) : null}
          <div className="mr-auto">
            <p className="text-sm opacity-75">Planejamento de conteúdo</p>
            <h1 className="font-display text-[44px] leading-[1.05] md:text-[56px]">{client.name}</h1>
          </div>
          {pending.length > 0 ? (
            <motion.button
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: "spring" }}
              onClick={() => setReviewing(true)}
              className="lift flex items-center gap-3 rounded-[22px] bg-white/90 px-5 py-3.5 text-left text-ink shadow-xl backdrop-blur"
            >
              <span className="tabular flex h-10 w-10 items-center justify-center rounded-full bg-brand font-display text-lg font-semibold text-brand-ink">{pending.length}</span>
              <span>
                <span className="block font-semibold">{pending.length === 1 ? "post esperando você" : "posts esperando você"}</span>
                <span className="text-sm text-muted">Revisar um por um</span>
              </span>
              <ChevronRight size={18} className="text-muted" />
            </motion.button>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-3 text-sm"><Check size={16} /> Nada pendente. Tudo revisado!</p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 md:py-8">
        <div className="mb-5 flex justify-center md:mb-8">
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: "feed", label: <><Grid3x3 size={14} /> Feed</> },
              { value: "calendario", label: <><CalendarDays size={14} /> Calendário</> },
              { value: "lista", label: <><List size={14} /> Lista</> },
            ]}
          />
        </div>

        {tab === "feed" && <FeedTab client={client} posts={posts} onOpen={setOpen} />}
        {tab === "calendario" && <CalendarBoard posts={posts} pillars={client.brand.pillars} onOpen={setOpen} />}
        {tab === "lista" && (
          <div className="mx-auto max-w-2xl space-y-2">
            <p className="mb-3 text-sm text-muted">Todos os posts planejados, em ordem de data.</p>
            {[...posts].sort(byDate).map((p) => (
              <button key={p.id} onClick={() => setOpen(p)} className="panel lift flex w-full items-center gap-4 p-3 text-left">
                <span className="h-16 w-[52px] shrink-0 overflow-hidden rounded-lg bg-hush">
                  {p.media[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.media[0]} alt="" className="h-full w-full object-cover" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{formatLong(p.date!)}{p.time && ` · ${p.time}`}</span>
                  <span className="block truncate text-sm text-muted">{p.caption.split("\n")[0]}</span>
                </span>
                <StatusChip status={p.status} />
              </button>
            ))}
          </div>
        )}
        {ready.length > 0 && (
          <div className="panel mx-auto mt-10 flex max-w-2xl flex-wrap items-center gap-4 p-5">
            <div className="mr-auto">
              <p className="font-display text-lg">Baixar os posts aprovados</p>
              <p className="text-sm text-muted">{ready.length} posts em alta qualidade, cada um numa pasta com a legenda.</p>
            </div>
            <DownloadButton client={client} posts={ready} zipName="posts-aprovados" label="Baixar tudo (.zip)" className="btn-brand" />
          </div>
        )}
        <p className="mt-12 text-center text-xs text-muted">Conteúdo de {monthName} · as datas podem mudar até a aprovação.</p>
      </main>

      <Modal open={!!open} onClose={() => setOpen(null)} className="max-w-[440px]">
        {open && (
          <div>
            <InstaPost post={open} client={client} compact />
            <div className="border-t border-line p-4">
              <Feedback key={open.id} post={open} feedback={feedback} client={client} onDone={() => { setOpen(null); load(); }} />
              <DownloadButton client={client} post={open} className="btn-quiet mt-2 w-full text-muted" />
            </div>
          </div>
        )}
      </Modal>

      <AnimatePresence>
        {reviewing && (
          <ReviewMode
            client={client}
            queue={pending}
            all={posts}
            feedback={feedback}
            onClose={() => {
              setReviewing(false);
              load();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function FeedTab({ client, posts, onOpen }: { client: Client; posts: Post[]; onOpen: (p: Post) => void }) {
  const grid = gridPosts(posts);
  const profile = (
    <>
      <ProfileHeader client={client} count={grid.length} />
      <div className="grid grid-cols-3 gap-[2px]">
        {grid.map((p) => <GridTile key={p.id} post={p} showMeta onClick={() => onOpen(p)} />)}
      </div>
    </>
  );
  return (
    <>
      {/* celular: o perfil ocupa a tela, como no app do Instagram */}
      <div className="-mx-4 overflow-hidden bg-white md:hidden">{profile}</div>
      <div className="hidden items-start gap-10 md:grid md:grid-cols-[1fr_380px_1fr]">
        <div />
        <Phone>{profile}</Phone>
        <div className="space-y-3 pt-10 text-sm text-muted">
          <p className="font-display text-lg font-semibold text-ink">Assim vai ficar o seu perfil</p>
          <p>Os posts mais novos aparecem primeiro. Clique em um quadrado para ver a legenda completa e aprovar.</p>
          <ul className="space-y-1.5">
            {(["aprovacao", "ajustes", "aprovado", "publicado"] as const).map((st) => (
              <li key={st}><StatusChip status={st} /></li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

function Feedback({ post, feedback, client, onDone }: { post: Post; feedback: FeedbackFn; client: Client; onDone: () => void }) {
  const [text, setText] = useState("");
  const [asking, setAsking] = useState(post.status === "ajustes" ? false : false);
  const [busy, setBusy] = useState(false);

  async function send(approve: boolean) {
    setBusy(true);
    try {
      await feedback(post.id, approve, approve ? "" : text);
      onDone();
    } catch (e) {
      alert("Não foi possível enviar: " + (e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <StatusChip status={post.status} />
        {post.date && <span className="text-xs text-muted">{post.status === "publicado" ? "Publicado" : "Sai"} {relative(post.date)}</span>}
      </div>
      {post.comments.length > 0 && (
        <div className="space-y-1.5">
          {post.comments.map((c) => (
            <p key={c.id} className={`rounded-xl px-3 py-2 text-sm ${c.author === "cliente" ? "bg-brand-soft" : "bg-hush"}`}>
              <span className="block text-[11px] font-medium text-muted">{c.author === "cliente" ? "Você" : "Agência"}</span>
              {c.text}
            </p>
          ))}
        </div>
      )}
      {post.status === "publicado" ? null : asking ? (
        <>
          <textarea autoFocus className="field min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder="O que você gostaria de mudar?" />
          <div className="flex gap-2">
            <button className="btn-quiet flex-1" onClick={() => setAsking(false)}>Voltar</button>
            <button className="btn-brand flex-1" disabled={busy || !text.trim()} onClick={() => send(false)}>Enviar pedido</button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <button className="btn-line flex-1" onClick={() => setAsking(true)}><Pencil size={14} /> Pedir ajuste</button>
          {post.status !== "aprovado" && (
            <button className="btn flex-1 bg-[#34C759] text-white hover:brightness-105" disabled={busy} onClick={() => send(true)}>
              <Check size={15} /> Aprovar
            </button>
          )}
        </div>
      )}
      <p className="text-center text-[11px] text-muted">{client.name}</p>
    </div>
  );
}

/** Revisão em tela cheia, no estilo dos stories: um post por vez. */
function ReviewMode({ client, queue, all, feedback, onClose }: { client: Client; queue: Post[]; all: Post[]; feedback: FeedbackFn; onClose: () => void }) {
  const [inProfile, setInProfile] = useState(false);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Record<string, "ok" | "ajuste">>({});
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState("");
  const [burst, setBurst] = useState(0);
  const [exitDir, setExitDir] = useState(1);
  const done = i >= queue.length;
  const post = queue[i];
  const scrollRef = useRef<HTMLDivElement>(null);

  // no modo “no perfil”, rola até o post que está sendo revisado
  useEffect(() => {
    if (!inProfile || !post) return;
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-post="${post.id}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [inProfile, post]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (asking) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((x) => Math.min(queue.length, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [asking, onClose, queue.length]);

  async function decide(approve: boolean) {
    if (!post) return;
    await feedback(post.id, approve, approve ? "" : text);
    setResults((r) => ({ ...r, [post.id]: approve ? "ok" : "ajuste" }));
    if (approve) setBurst((b) => b + 1);
    setExitDir(approve ? 1 : -1);
    setAsking(false);
    setText("");
    setTimeout(() => setI((x) => x + 1), approve ? 380 : 120);
  }

  const counts = useMemo(() => {
    const v = Object.values(results);
    return { ok: v.filter((x) => x === "ok").length, adj: v.filter((x) => x === "ajuste").length };
  }, [results]);

  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col bg-[#120f16] text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* barras de progresso */}
      <div className="flex gap-1 px-3 pt-3">
        {queue.map((q, k) => (
          <span key={q.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
            <motion.span className="block h-full bg-white" initial={false} animate={{ width: k < i ? "100%" : k === i ? "50%" : "0%" }} />
          </span>
        ))}
      </div>
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="text-sm text-white/70">{done ? "Revisão concluída" : `${i + 1} de ${queue.length}`}</span>
        {!done && (
          <div className="mx-auto flex rounded-full bg-white/10 p-0.5 text-xs">
            <button onClick={() => setInProfile(false)} className={`rounded-full px-3 py-1 ${!inProfile ? "bg-white text-ink" : "text-white/70"}`}>Post</button>
            <button onClick={() => setInProfile(true)} className={`rounded-full px-3 py-1 ${inProfile ? "bg-white text-ink" : "text-white/70"}`}>No perfil</button>
          </div>
        )}
        <button onClick={onClose} className="ml-auto rounded-full p-1.5 hover:bg-white/10" aria-label="Fechar revisão"><X size={22} /></button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3">
        {!done && i > 0 && (
          <button onClick={() => setI(i - 1)} className="absolute left-4 hidden rounded-full bg-white/10 p-2 hover:bg-white/20 md:block" aria-label="Post anterior"><ChevronLeft /></button>
        )}
        <AnimatePresence mode="wait" custom={exitDir}>
          {done ? (
            <motion.div key="done" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-sm text-center">
              <Sparkles className="mx-auto mb-4" size={36} />
              <p className="font-display text-4xl font-semibold">Tudo revisado!</p>
              <p className="mt-3 text-white/70">
                {counts.ok} {counts.ok === 1 ? "post aprovado" : "posts aprovados"}
                {counts.adj > 0 && ` e ${counts.adj} com pedido de ajuste`}. A agência já foi avisada aqui no planejamento.
              </p>
              <button className="btn mt-8 bg-white text-ink" onClick={onClose}>Voltar ao planejamento</button>
            </motion.div>
          ) : (
            <motion.div
              key={post.id}
              custom={exitDir}
              variants={{
                enter: { y: 40, opacity: 0, scale: 0.96 },
                center: { y: 0, opacity: 1, scale: 1, rotate: 0, x: 0 },
                exit: (d: number) => ({ x: d * 260, rotate: d * 8, opacity: 0, transition: { duration: 0.28 } }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              className="w-full max-w-[max(260px,min(400px,calc((100dvh-390px)*0.8)))] overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div ref={scrollRef} className="max-h-[calc(100vh-240px)] overflow-y-auto no-scrollbar">
                {inProfile ? (
                  <>
                    <ProfileHeader client={client} count={gridPosts(all).length} />
                    <div className="grid grid-cols-3 gap-[2px]">
                      {gridPosts(all).map((p) => (
                        <GridTile key={p.id} data-post={p.id} post={p} ghost={p.id === post.id} ghostLabel="este post" onClick={() => setInProfile(false)} />
                      ))}
                    </div>
                  </>
                ) : (
                  <InstaPost post={post} client={client} compact />
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {!done && (
          <button onClick={() => setI(i + 1)} className="absolute right-4 hidden rounded-full bg-white/10 p-2 hover:bg-white/20 md:block" aria-label="Pular"><ChevronRight /></button>
        )}
        <Burst trigger={burst} colors={client.brand.palette.map((s) => s.hex)} />
      </div>

      {!done && post && (
        <div className="mx-auto w-full max-w-[440px] px-4 pb-6 pt-4">
          <div className="mb-2 flex justify-center">
            <DownloadButton client={client} post={post} className="btn !py-1 text-xs text-white/70 hover:bg-white/10 hover:text-white" />
          </div>
          <p className="mb-3 text-center text-xs text-white/60">
            {FORMAT_LABEL[post.format]} · {formatLong(post.date!)}{post.time && `, ${post.time}`}
            {results[post.id] && ` · ${results[post.id] === "ok" ? "aprovado" : STATUS_LABEL.ajustes.toLowerCase()}`}
          </p>
          {asking ? (
            <div className="space-y-2">
              <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="O que você gostaria de mudar?" className="min-h-24 w-full rounded-2xl bg-white/10 p-3 text-sm outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-white/40" />
              <div className="flex gap-2">
                <button className="btn flex-1 text-white/80 hover:bg-white/10" onClick={() => setAsking(false)}>Voltar</button>
                <button className="btn flex-1 bg-white text-ink" disabled={!text.trim()} onClick={() => decide(false)}>Enviar pedido</button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              <button className="btn flex-1 !rounded-2xl !py-3.5 bg-white/10 text-white hover:bg-white/15" onClick={() => setAsking(true)}>
                <MessageCircle size={17} /> Pedir ajuste
              </button>
              <button className="btn flex-1 !rounded-2xl !py-3.5 bg-[#34C759] text-white hover:brightness-110" onClick={() => decide(true)}>
                <Check size={18} /> Aprovar
              </button>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

/** chuva de "unhas" coloridas ao aprovar */
function Burst({ trigger, colors }: { trigger: number; colors: string[] }) {
  const palette = colors.length ? colors : ["#c9b8ff", "#ff9bb8", "#ffd27a"];
  return (
    <AnimatePresence>
      {trigger > 0 && (
        <motion.div key={trigger} className="pointer-events-none absolute inset-0 flex items-center justify-center" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.5, duration: 0.3 }}>
          {Array.from({ length: 16 }, (_, k) => {
            const a = (k / 16) * Math.PI * 2;
            const r = 140 + (k % 3) * 40;
            return (
              <motion.span
                key={k}
                className="nail absolute h-4 w-4"
                style={{ background: palette[k % palette.length] }}
                initial={{ x: 0, y: 0, scale: 0.3, rotate: 0 }}
                animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 1, rotate: (a * 180) / Math.PI + 90 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
