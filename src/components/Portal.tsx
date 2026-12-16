"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, Grid3x3, LayoutGrid, List, MessageCircle, Pencil, Sparkles, X } from "lucide-react";
import { isDemo } from "@/lib/store";
import type { Client, Post, SharedView } from "@/lib/types";
import { FORMAT_LABEL, STATUS_COLOR, STATUS_LABEL } from "@/lib/types";
import { brandVars } from "@/lib/colors";
import { MONTHS, formatLong, relative, todayISO, fromISO } from "@/lib/dates";
import { byDate, gridPosts } from "@/lib/workspace";
import { MediaCarousel } from "@/components/InstaPost";
import { Phone, ProfileHeader, GridTile } from "@/components/PhoneProfile";
import CalendarBoard from "@/components/views/CalendarBoard";
import { AnimatedNumber, Avatar, Modal, NailSwatch, Spinner, StatusChip, rise } from "@/components/ui";
import DownloadButton from "@/components/DownloadButton";
import { usePointerFx } from "@/lib/usePointerFx";

type Tab = "geral" | "feed" | "calendario" | "lista";

const TABS: { id: Tab; label: string; short: string; icon: typeof Grid3x3 }[] = [
  { id: "geral", label: "Visão geral", short: "Geral", icon: LayoutGrid },
  { id: "feed", label: "Feed", short: "Feed", icon: Grid3x3 },
  { id: "calendario", label: "Calendário", short: "Agenda", icon: CalendarDays },
  { id: "lista", label: "Lista", short: "Lista", icon: List },
];

export type FeedbackFn = (postId: string, approve: boolean, text: string) => Promise<void>;

/**
 * Portal do cliente: visão geral, feed, calendário, lista, revisão um por um e downloads.
 * Usado pelo link público (/c/codigo) e pela área do cliente logado (/cliente/id).
 * Segue o mesmo visual do estúdio da equipe (cabeçalho translúcido, abas e painéis).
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
  const [tab, setTab] = useState<Tab>("geral");
  const [hoverTab, setHoverTab] = useState<Tab | null>(null);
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
      <main className="aurora flex min-h-screen items-center justify-center p-6 text-center">
        <div className="panel max-w-md p-8">
          <p className="font-display text-2xl">Este link não está disponível</p>
          <p className="mt-2 text-sm text-muted">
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
  const monthName = MONTHS[fromISO(todayISO()).getMonth()];

  return (
    <div style={brandVars(client.brand.primary, client.brand.soft)} className="aurora min-h-screen">
      {/* cabeçalho translúcido, igual ao do estúdio */}
      <header className="relative z-30 px-2 pt-2 md:sticky md:top-0 md:px-4">
        <div className="glass mx-auto max-w-[1200px] rounded-[24px] px-4 pb-3 pt-3 shadow-[0_0_0_.5px_rgba(0,0,0,.06),0_10px_30px_-18px_rgba(0,0,0,.25)] md:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3 max-sm:flex-nowrap">
            <Avatar client={client} size={44} ring />
            <div className="mr-auto min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted max-sm:hidden">Planejamento de conteúdo</p>
              <h1 className="truncate font-display text-[20px] leading-tight sm:text-[24px]">{client.name}</h1>
              <div className="flex items-center gap-2 text-xs text-muted">
                {client.handle && <span>@{client.handle}</span>}
                <span className="hidden items-center gap-0.5 sm:flex">
                  {client.brand.palette.slice(0, 6).map((s) => <NailSwatch key={s.hex} color={s.hex} w={9} h={12} title={s.name} />)}
                </span>
              </div>
            </div>
            {topBar && <div className="flex shrink-0 items-center gap-2 max-sm:hidden">{topBar}</div>}
            {pending.length > 0 ? (
              <button onClick={() => setReviewing(true)} aria-label={`Revisar ${pending.length} ${pending.length === 1 ? "post" : "posts"}`} className="btn-brand shrink-0 max-sm:!px-3.5">
                <Sparkles size={15} /> <span className="max-sm:hidden">Revisar {pending.length} {pending.length === 1 ? "post" : "posts"}</span>
                <span className="tabular sm:hidden">{pending.length}</span>
              </button>
            ) : (
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-ios-green/12 px-3 py-1.5 text-xs font-medium text-[#1d7a3a]"><Check size={14} /> <span className="max-sm:hidden">Tudo revisado</span></span>
            )}
          </div>
          {/* abas no estilo de controle segmentado */}
          <div className="no-scrollbar -mx-1 mt-3 overflow-x-auto px-1">
            <div className="grid grid-cols-4 gap-0.5 rounded-full bg-fill p-1 sm:inline-flex" onMouseLeave={() => setHoverTab(null)}>
              {TABS.map((v) => {
                const active = tab === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setTab(v.id)}
                    onMouseEnter={() => setHoverTab(v.id)}
                    className={`relative flex shrink-0 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-[12px] font-medium transition-colors active:scale-95 sm:px-3.5 sm:text-[13px] ${active ? "text-ink" : "text-muted hover:text-ink"}`}
                  >
                    {hoverTab === v.id && !active && (
                      <motion.span layoutId="portal-tab-hover" className="absolute inset-0 rounded-full bg-white/55" transition={{ type: "spring", stiffness: 520, damping: 40 }} />
                    )}
                    {active && (
                      <motion.span
                        layoutId="portal-tab-pill"
                        className="absolute inset-0 rounded-full bg-white shadow-[0_3px_10px_rgba(0,0,0,.10),0_0_0_.5px_rgba(0,0,0,.04)]"
                        transition={{ type: "spring", stiffness: 480, damping: 36 }}
                      />
                    )}
                    <span className="relative flex items-center gap-1.5">
                      <v.icon size={15} strokeWidth={active ? 2.3 : 1.9} className={active ? "text-brand" : ""} />
                      <span className="max-sm:hidden">{v.label}</span>
                      <span className="sm:hidden">{v.short}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {/* ações da conta (logada) no celular */}
          {topBar && <div className="mt-2 flex justify-end gap-2 sm:hidden">{topBar}</div>}
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 md:px-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(2px)" }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          >
            {tab === "geral" && <OverviewTab client={client} posts={posts} pending={pending} ready={ready} onOpen={setOpen} onReview={() => setReviewing(true)} onTab={setTab} />}
            {tab === "feed" && <FeedTab client={client} posts={posts} onOpen={setOpen} />}
            {tab === "calendario" && (
              <div className="panel p-3 md:p-5">
                <CalendarBoard posts={posts} pillars={client.brand.pillars} onOpen={setOpen} />
              </div>
            )}
            {tab === "lista" && <ListTab posts={posts} onOpen={setOpen} />}
          </motion.div>
        </AnimatePresence>
        <p className="mt-12 text-center text-xs text-muted">Conteúdo de {monthName} · as datas podem mudar até a aprovação.</p>
      </main>

      <Modal open={!!open} onClose={() => setOpen(null)} className="max-w-[440px] md:max-w-[900px]">
        {open && <PostSheet post={open} client={client} feedback={feedback} onDone={() => { setOpen(null); load(); }} />}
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

const Thumb = ({ post, className = "" }: { post: Post; className?: string }) => (
  <span className={`block shrink-0 overflow-hidden rounded-xl bg-hush ${className}`}>
    {post.media[0] && (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={post.media[0]} alt="" className="h-full w-full object-cover object-top" />
    )}
  </span>
);

/** Visão geral: o que precisa da cliente, como está o mês e o que vem por aí. */
function OverviewTab({
  client,
  posts,
  pending,
  ready,
  onOpen,
  onReview,
  onTab,
}: {
  client: Client;
  posts: Post[];
  pending: Post[];
  ready: Post[];
  onOpen: (p: Post) => void;
  onReview: () => void;
  onTab: (t: Tab) => void;
}) {
  const today = todayISO();
  const monthKey = today.slice(0, 7);
  const monthName = MONTHS[fromISO(today).getMonth()];
  const month = posts.filter((p) => p.date?.startsWith(monthKey));
  const statuses = ["aprovacao", "ajustes", "aprovado", "publicado"] as const;
  const byStatus = statuses.map((s) => ({ s, n: month.filter((p) => p.status === s).length }));
  const approvedShare = month.length ? month.filter((p) => p.status === "aprovado" || p.status === "publicado").length / month.length : 0;
  const upcoming = [...posts].filter((p) => p.date! >= today && p.status !== "publicado").sort(byDate).slice(0, 5);
  const adjustments = posts.filter((p) => p.status === "ajustes").sort(byDate);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 [&>section]:min-w-0">
      {/* o que precisa dela */}
      <section style={rise(0)} className="rise panel overflow-hidden lg:col-span-7">
        {pending.length ? (
          <div className="grid sm:grid-cols-[1fr_220px]">
            <div className="flex flex-col p-6">
              <p className="text-sm text-muted">Esperando a sua aprovação</p>
              <p className="mt-1 flex items-end gap-3">
                <AnimatedNumber value={pending.length} className="font-display text-[68px] leading-none text-brand" />
                <span className="pb-2 text-sm text-muted">{pending.length === 1 ? "post" : "posts"}</span>
              </p>
              <p className="mt-3 text-sm text-ink/80">
                Veja um por vez, como vai aparecer no feed e no perfil, e aprove ou peça um ajuste.
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <button onClick={onReview} className="btn-brand"><Sparkles size={15} /> Revisar agora</button>
                <button onClick={() => onTab("feed")} className="btn-line"><Grid3x3 size={15} /> Ver no perfil</button>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 px-6 pb-6 sm:grid-cols-2 sm:content-center sm:p-3">
              {pending.slice(0, 4).map((p) => (
                <button key={p.id} onClick={() => onOpen(p)} className="zoom-img aspect-[4/5] overflow-hidden rounded-xl">
                  <Thumb post={p} className="h-full w-full !rounded-xl" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-center p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ios-green/15 text-[#1d7a3a]"><Check size={22} strokeWidth={2.6} /></span>
            <p className="mt-4 font-display text-[32px] leading-tight">Tudo revisado</p>
            <p className="mt-1 text-sm text-muted">Nenhum post esperando você agora. Avisaremos quando chegarem novos.</p>
            <button onClick={() => onTab("feed")} className="btn-line mt-5 self-start"><Grid3x3 size={15} /> Ver como fica o perfil</button>
          </div>
        )}
      </section>

      {/* aprovação do mês */}
      <section style={rise(1)} className="rise panel p-6 lg:col-span-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Aprovação de {monthName}</h2>
          <span className="tabular text-sm text-muted">{month.length} posts</span>
        </div>
        <div className="mt-5 flex items-end gap-3">
          <AnimatedNumber value={Math.round(approvedShare * 100)} suffix="%" className="font-display text-[68px] leading-none" />
          <span className="pb-1.5 text-sm text-muted">aprovado ou publicado</span>
        </div>
        <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-hush">
          {byStatus.map(({ s, n }) => n > 0 && (
            <motion.div key={s} initial={{ width: 0 }} animate={{ width: `${(n / Math.max(1, month.length)) * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.15 }} style={{ background: STATUS_COLOR[s] }} title={`${STATUS_LABEL[s]}: ${n}`} />
          ))}
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {byStatus.map(({ s, n }) => (
            <li key={s} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[s] }} />
              <span className="text-ink/80">{STATUS_LABEL[s]}</span>
              <AnimatedNumber value={n} className="ml-auto font-medium" />
            </li>
          ))}
        </ul>
      </section>

      {/* próximos posts */}
      <section style={rise(2)} className="rise panel p-6 lg:col-span-7">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Próximos posts</h2>
          <button onClick={() => onTab("calendario")} className="flex items-center gap-1 text-sm font-medium text-brand">Calendário <ArrowUpRight size={15} /></button>
        </div>
        {upcoming.length ? (
          <ul className="mt-4 space-y-1">
            {upcoming.map((p) => (
              <li key={p.id}>
                <button onClick={() => onOpen(p)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-hush">
                  <Thumb post={p} className="h-14 w-11" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium first-letter:uppercase">{relative(p.date!)} <span className="font-normal text-muted">· {formatLong(p.date!)}{p.time && `, ${p.time}`}</span></span>
                    <span className="block truncate text-sm text-muted">{p.caption.split("\n")[0] || FORMAT_LABEL[p.format]}</span>
                  </span>
                  <StatusChip status={p.status} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted">Nada agendado pela frente por enquanto.</p>
        )}
      </section>

      {/* downloads e ajustes */}
      <section style={rise(3)} className="rise panel flex flex-col p-6 lg:col-span-5">
        <h2 className="font-display text-lg font-semibold">Artes prontas</h2>
        {ready.length ? (
          <>
            <p className="mt-1 text-sm text-muted">{ready.length} {ready.length === 1 ? "post aprovado" : "posts aprovados"} em alta qualidade, cada um numa pasta com a legenda.</p>
            <div className="mt-4 flex -space-x-3">
              {ready.slice(0, 6).map((p) => <Thumb key={p.id} post={p} className="h-14 w-11 ring-2 ring-white" />)}
            </div>
            <DownloadButton client={client} posts={ready} zipName="posts-aprovados" label="Baixar tudo (.zip)" className="btn-brand mt-5 self-start" />
          </>
        ) : (
          <p className="mt-1 text-sm text-muted">Quando você aprovar os posts, as artes ficam aqui para baixar em alta qualidade.</p>
        )}
        {adjustments.length > 0 && (
          <div className="mt-6 border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-sm font-medium"><MessageCircle size={15} className="text-ios-red" /> Seus pedidos de ajuste</p>
            <ul className="mt-2 space-y-1">
              {adjustments.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <button onClick={() => onOpen(p)} className="w-full truncate rounded-xl px-2 py-1.5 text-left text-sm text-muted transition hover:bg-hush hover:text-ink">
                    {formatLong(p.date!)} · {p.comments.filter((c) => c.author === "cliente").at(-1)?.text ?? p.caption.split("\n")[0]}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-1 px-2 text-xs text-muted">A agência está cuidando disso.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function ListTab({ posts, onOpen }: { posts: Post[]; onOpen: (p: Post) => void }) {
  const sorted = [...posts].sort(byDate);
  return (
    <section className="panel mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-3 flex items-baseline justify-between px-1">
        <h2 className="font-display text-lg font-semibold">Todos os posts</h2>
        <span className="tabular text-sm text-muted">{sorted.length}</span>
      </div>
      <ul className="space-y-1">
        {sorted.map((p) => (
          <li key={p.id}>
            <button onClick={() => onOpen(p)} className="flex w-full items-center gap-4 rounded-2xl p-2 text-left transition hover:bg-hush">
              <Thumb post={p} className="h-16 w-[52px] !rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{formatLong(p.date!)}{p.time && ` · ${p.time}`}</span>
                <span className="block truncate text-sm text-muted">{p.caption.split("\n")[0]}</span>
                <span className="mt-1 block sm:hidden"><StatusChip status={p.status} /></span>
              </span>
              <span className="max-sm:hidden"><StatusChip status={p.status} /></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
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
      <div className="panel overflow-hidden !bg-white md:hidden">{profile}</div>
      <div className="hidden items-start gap-8 md:grid md:grid-cols-[1fr_380px_1fr]">
        <div />
        <Phone>{profile}</Phone>
        <div className="panel space-y-3 p-5 text-sm text-muted md:mt-10">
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

/** cabeçalho de post do Instagram + artes, sem a legenda (ela fica no painel ao lado) */
function PostCard({ post, client, className = "" }: { post: Post; client: Client; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-3xl bg-white text-[#0c0c0d] shadow-2xl ${className}`}>
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <Avatar client={client} size={30} ring />
        <span className="truncate text-[13.5px] font-semibold">{client.handle || client.name}</span>
      </div>
      <MediaCarousel media={post.media} aspect="4/5" />
    </div>
  );
}

/** data, formato, pilar, legenda, primeiro comentário e conversa */
function PostDetails({ post, client, dark = false, clampCaption = false }: { post: Post; client: Client; dark?: boolean; clampCaption?: boolean }) {
  const [more, setMore] = useState(false);
  const pillar = client.brand.pillars.find((p) => p.id === post.pillar);
  const muted = dark ? "text-white/60" : "text-muted";
  const long = post.caption.length > 140 || post.caption.split("\n").length > 3;
  return (
    <div className="space-y-4">
      <div>
        <p className={`text-xs ${muted}`}>{FORMAT_LABEL[post.format]}{pillar && ` · ${pillar.name}`}</p>
        {post.date && (
          <p className="mt-0.5 font-display text-[22px] leading-tight first-letter:uppercase">
            {relative(post.date)} <span className={`font-sans text-sm ${muted}`}>· {formatLong(post.date)}{post.time && `, ${post.time}`}</span>
          </p>
        )}
      </div>
      <div>
        <p className={`mb-1 text-[11px] font-medium uppercase tracking-wide ${muted}`}>Legenda</p>
        {post.caption ? (
          <p className={`whitespace-pre-wrap break-words text-[14px] leading-relaxed ${clampCaption && !more ? "line-clamp-3" : ""}`}>{post.caption}</p>
        ) : (
          <p className={`text-sm ${muted}`}>Sem legenda ainda.</p>
        )}
        {clampCaption && long && (
          <button onClick={() => setMore(!more)} className={`mt-1 text-xs font-medium ${dark ? "text-white" : "text-brand"}`}>{more ? "Mostrar menos" : "Ver legenda completa"}</button>
        )}
      </div>
      {post.first_comment && (
        <div>
          <p className={`mb-1 text-[11px] font-medium uppercase tracking-wide ${muted}`}>Primeiro comentário</p>
          <p className={`break-words text-sm ${dark ? "text-sky-200" : "text-[#00376b]"}`}>{post.first_comment}</p>
        </div>
      )}
      {post.comments.length > 0 && (
        <div>
          <p className={`mb-1.5 text-[11px] font-medium uppercase tracking-wide ${muted}`}>Conversa</p>
          <div className="space-y-1.5">
            {post.comments.map((c) => (
              <p
                key={c.id}
                className={`rounded-2xl px-3 py-2 text-sm ${
                  c.author === "cliente" ? (dark ? "ml-6 bg-white/15" : "ml-6 bg-brand-soft") : dark ? "mr-6 bg-white/8" : "mr-6 bg-hush"
                }`}
              >
                <span className={`block text-[11px] font-medium ${muted}`}>{c.author === "cliente" ? "Você" : "Agência"}</span>
                {c.text}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** janela do post: arte ao lado dos detalhes e das ações */
function PostSheet({ post, client, feedback, onDone }: { post: Post; client: Client; feedback: FeedbackFn; onDone: () => void }) {
  return (
    <div className="grid md:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex items-center justify-center bg-hush p-4 md:p-6">
        <PostCard post={post} client={client} className="w-full max-w-[420px] !shadow-xl" />
      </div>
      <div className="flex max-h-[94vh] flex-col md:max-h-[min(760px,94vh)]">
        <div className="flex items-center justify-between gap-2 border-b border-line px-5 pb-3 pt-5 md:pr-14">
          <StatusChip status={post.status} />
          {post.date && <span className="text-xs text-muted">{post.status === "publicado" ? "Publicado" : "Sai"} {relative(post.date)}</span>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <PostDetails post={post} client={client} />
        </div>
        <div className="space-y-2 border-t border-line p-4">
          <Feedback key={post.id} post={post} feedback={feedback} onDone={onDone} />
          <DownloadButton client={client} post={post} className="btn-quiet w-full text-muted" />
        </div>
      </div>
    </div>
  );
}

function Feedback({ post, feedback, onDone }: { post: Post; feedback: FeedbackFn; onDone: () => void }) {
  const [text, setText] = useState("");
  const [asking, setAsking] = useState(false);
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

  if (post.status === "publicado") return null;
  return asking ? (
    <div className="space-y-2">
      <textarea autoFocus className="field min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder="O que você gostaria de mudar?" />
      <div className="flex gap-2">
        <button className="btn-quiet flex-1" onClick={() => setAsking(false)}>Voltar</button>
        <button className="btn-brand flex-1" disabled={busy || !text.trim()} onClick={() => send(false)}>Enviar pedido</button>
      </div>
    </div>
  ) : (
    <div className="flex gap-2">
      <button className="btn-line flex-1" onClick={() => setAsking(true)}><Pencil size={14} /> Pedir ajuste</button>
      {post.status !== "aprovado" && (
        <button className="btn flex-1 bg-[#34C759] text-white hover:brightness-105" disabled={busy} onClick={() => send(true)}>
          <Check size={15} /> Aprovar
        </button>
      )}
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
  const [busy, setBusy] = useState(false);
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
    if (!post || busy) return;
    setBusy(true);
    try {
      await feedback(post.id, approve, approve ? "" : text);
    } catch (e) {
      alert("Não foi possível enviar: " + (e as Error).message);
      setBusy(false);
      return;
    }
    setBusy(false);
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

  const actions = !done && post && (
    <div>
      {results[post.id] && (
        <p className="mb-2 text-center text-xs text-white/60">{results[post.id] === "ok" ? "Você já aprovou este post." : "Você já pediu ajuste neste post."}</p>
      )}
      {asking ? (
        <div className="space-y-2">
          <textarea autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="O que você gostaria de mudar?" className="min-h-24 w-full rounded-2xl bg-white/10 p-3 text-sm outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-white/40" />
          <div className="flex gap-2">
            <button className="btn flex-1 text-white/80 hover:bg-white/10" onClick={() => setAsking(false)}>Voltar</button>
            <button className="btn flex-1 bg-white text-ink" disabled={!text.trim() || busy} onClick={() => decide(false)}>Enviar pedido</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-3">
          <button className="btn flex-1 !rounded-2xl !py-3.5 bg-white/10 text-white hover:bg-white/15" onClick={() => setAsking(true)}>
            <MessageCircle size={17} /> Pedir ajuste
          </button>
          <button className="btn flex-1 !rounded-2xl !py-3.5 bg-[#34C759] text-white hover:brightness-110" disabled={busy} onClick={() => decide(true)}>
            <Check size={18} /> Aprovar
          </button>
        </div>
      )}
      <div className="mt-2 flex justify-center">
        <DownloadButton client={client} post={post} className="btn !py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white" />
      </div>
    </div>
  );

  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#120f16] text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      {/* fundo: a própria arte, desfocada, tingida com a cor da marca */}
      <AnimatePresence>
        {post?.media[0] && (
          <motion.div key={post.id} className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.media[0]} alt="" className="h-full w-full scale-125 object-cover opacity-45 blur-3xl" />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-black/55 to-black/80" />
      <div className="pointer-events-none absolute inset-0 opacity-30 mix-blend-soft-light" style={{ background: client.brand.primary }} />

      {/* barras de progresso */}
      <div className="relative flex gap-1 px-3 pt-3">
        {queue.map((q, k) => (
          <span key={q.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/20">
            <motion.span className="block h-full bg-white" initial={false} animate={{ width: k < i || done ? "100%" : k === i ? "50%" : "0%" }} />
          </span>
        ))}
      </div>
      <div className="relative flex items-center gap-3 px-4 py-3">
        <Avatar client={client} size={30} ring />
        <span className="min-w-0 text-sm leading-tight">
          <span className="block truncate font-semibold">{client.name}</span>
          <span className="text-white/60">{done ? "Revisão concluída" : `Post ${i + 1} de ${queue.length}`}</span>
        </span>
        {!done && (
          <div className="mx-auto flex rounded-full bg-white/10 p-0.5 text-xs backdrop-blur">
            <button onClick={() => setInProfile(false)} className={`rounded-full px-3 py-1 ${!inProfile ? "bg-white text-ink" : "text-white/70"}`}>Post</button>
            <button onClick={() => setInProfile(true)} className={`rounded-full px-3 py-1 ${inProfile ? "bg-white text-ink" : "text-white/70"}`}>No perfil</button>
          </div>
        )}
        <button onClick={onClose} className="ml-auto rounded-full p-1.5 hover:bg-white/10" aria-label="Fechar revisão"><X size={22} /></button>
      </div>

      <div className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center px-4 pb-4">
          {!done && i > 0 && (
            <button onClick={() => setI(i - 1)} className="absolute left-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-2 backdrop-blur hover:bg-white/20 lg:block" aria-label="Post anterior"><ChevronLeft /></button>
          )}
          <AnimatePresence mode="wait" custom={exitDir}>
            {done ? (
              <motion.div key="done" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-sm py-16 text-center">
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
                className="flex w-full max-w-[980px] flex-col items-center gap-5 md:flex-row md:items-stretch md:justify-center md:gap-8"
              >
                {inProfile ? (
                  <div ref={scrollRef} className="no-scrollbar max-h-[calc(100dvh-300px)] w-full max-w-[400px] overflow-y-auto rounded-3xl bg-white text-ink shadow-2xl md:max-h-[calc(100dvh-140px)]">
                    <ProfileHeader client={client} count={gridPosts(all).length} />
                    <div className="grid grid-cols-3 gap-[2px]">
                      {gridPosts(all).map((p) => (
                        <GridTile key={p.id} data-post={p.id} post={p} ghost={p.id === post.id} ghostLabel="este post" onClick={() => setInProfile(false)} />
                      ))}
                    </div>
                  </div>
                ) : (
                  <PostCard
                    post={post}
                    client={client}
                    className="w-full max-w-[min(420px,calc((100dvh-430px)*0.8))] shrink-0 md:max-w-[min(440px,calc((100dvh-170px)*0.78))]"
                  />
                )}
                {/* detalhes + ações: ao lado no computador, embaixo no celular */}
                <div className="flex w-full max-w-[440px] flex-col md:w-[360px] md:shrink-0">
                  <div className="no-scrollbar rounded-3xl bg-white/[.07] p-5 ring-1 ring-white/10 backdrop-blur-xl md:min-h-0 md:flex-1 md:overflow-y-auto">
                    <PostDetails post={post} client={client} dark clampCaption />
                  </div>
                  <div className="hidden pt-4 md:block">{actions}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {!done && (
            <button onClick={() => setI(i + 1)} className="absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-2 backdrop-blur hover:bg-white/20 lg:block" aria-label="Pular"><ChevronRight /></button>
          )}
          <Burst trigger={burst} colors={client.brand.palette.map((s) => s.hex)} />
        </div>
      </div>

      {/* ações fixas embaixo no celular */}
      {!done && post && <div className="relative mx-auto w-full max-w-[440px] px-4 pb-5 pt-3 md:hidden">{actions}</div>}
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
