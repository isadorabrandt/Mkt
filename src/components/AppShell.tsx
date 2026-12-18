"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarDays, Check, Columns3, Command, ExternalLink, FileUp, Grid3x3, LayoutDashboard, LayoutGrid, Lightbulb, Link2, LogOut, Palette, Plus, Search,
} from "lucide-react";
import { isDemo, store, supabase } from "@/lib/store";
import { useWorkspace, type View } from "@/lib/workspace";
import { brandVars } from "@/lib/colors";
import { usePointerFx } from "@/lib/usePointerFx";
import { Avatar, Modal, NailSwatch, StatusDot, Toaster } from "./ui";
import PostEditor from "./PostEditor";
import ImportPdf from "./ImportPdf";
import NewClientModal from "./NewClientModal";
import ShareSetupModal from "./ShareSetupModal";
import AccessModal from "./AccessModal";
import Notifications from "./Notifications";
import DraftsAlert from "./DraftsAlert";
import type { Post } from "@/lib/types";

export const VIEWS: { id: View; label: string; icon: typeof CalendarDays; key: string }[] = [
  { id: "geral", label: "Visão geral", icon: LayoutDashboard, key: "1" },
  { id: "calendario", label: "Calendário", icon: CalendarDays, key: "2" },
  { id: "feed", label: "Feed", icon: Grid3x3, key: "3" },
  { id: "quadro", label: "Aprovações", icon: Columns3, key: "4" },
  { id: "ideias", label: "Ideias", icon: Lightbulb, key: "5" },
  { id: "marca", label: "Marca", icon: Palette, key: "6" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const ws = useWorkspace();
  const { client, clients, view, setView, openEditor, toasts, dismissToast, shareUrl, toast, setImporting } = ws;
  const router = useRouter();
  const [palette, setPalette] = useState(false);
  const [newClient, setNewClient] = useState(false);
  const [setup, setSetup] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [hoverTab, setHoverTab] = useState<View | null>(null);
  usePointerFx();

  useEffect(() => {
    const open = () => (isDemo ? setSetup(true) : setAccessOpen(true));
    window.addEventListener("abrir-guia-link", open);
    return () => window.removeEventListener("abrir-guia-link", open);
  }, []);

  // atalhos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName) || (e.target as HTMLElement)?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        openEditor(null);
      }
      const v = VIEWS.find((x) => x.key === e.key);
      if (v) setView(v.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openEditor, setView]);

  function openAccess() {
    if (isDemo) setSetup(true);
    else setAccessOpen(true);
  }

  return (
    <div style={brandVars(client.brand.primary, client.brand.soft)} className="aurora min-h-screen md:pl-[92px]">
      {/* dock de clientes: flutuante, translúcido */}
      <nav className="glass-dark fixed inset-x-3 bottom-3 z-40 flex h-[64px] items-center gap-2 rounded-[26px] px-3 shadow-[0_20px_40px_-12px_rgba(0,0,0,.45),inset_0_0_0_.5px_rgba(255,255,255,.12)] md:inset-x-auto md:bottom-auto md:left-3 md:top-1/2 md:h-auto md:max-h-[calc(100vh-24px)] md:w-[68px] md:-translate-y-1/2 md:flex-col md:rounded-[28px] md:px-0 md:py-3">
        <DockItem href="/" label="Todos os clientes">
          <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/10 text-white/80">
            <LayoutGrid size={20} />
          </span>
        </DockItem>
        <span className="h-8 w-px shrink-0 bg-white/15 md:h-px md:w-8" />
        <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto md:flex-col md:overflow-visible md:py-1">
          {clients.map((c) => (
            <DockItem key={c.id} href={`/clientes/${c.id}?v=${view}`} label={c.name} active={c.id === client.id}>
              <Avatar client={c} size={44} />
            </DockItem>
          ))}
          <button onClick={() => setNewClient(true)} className="group relative flex shrink-0 items-center justify-center p-1" aria-label="Novo cliente">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-white/30 text-white/70 transition duration-300 [transition-timing-function:var(--ease-spring)] group-hover:scale-110 group-hover:border-white group-hover:text-white group-active:scale-95">
              <Plus size={19} />
            </span>
            <DockTip>Novo cliente</DockTip>
          </button>
        </div>
        {!isDemo && (
          <button
            className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
            aria-label="Sair"
            onClick={async () => {
              await supabase().auth.signOut();
              router.replace("/login");
            }}
          >
            <LogOut size={18} />
            <DockTip>Sair</DockTip>
          </button>
        )}
      </nav>

      {isDemo && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 pt-3 text-center text-xs text-muted">
          <span className="rounded-full bg-fill px-3 py-1">
            <strong className="text-ink">Modo demonstração</strong><span className="max-sm:hidden"> · os dados ficam salvos só neste navegador</span>
          </span>
          <button
            className="rounded-full px-2 py-1 font-medium text-brand hover:bg-fill"
            onClick={async () => {
              if (confirm("Apagar tudo e recarregar os dados de exemplo da Sutil?")) {
                await store.resetDemo();
                window.location.href = "/";
              }
            }}
          >
            Restaurar exemplo
          </button>
        </div>
      )}

      {/* cabeçalho do cliente, translúcido */}
      <header className="relative z-30 px-2 pt-2 md:sticky md:top-0 md:px-4">
        <div className="glass mx-auto max-w-[1400px] rounded-[24px] px-4 pb-3 pt-3 shadow-[0_0_0_.5px_rgba(0,0,0,.06),0_10px_30px_-18px_rgba(0,0,0,.25)] md:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
            <Avatar client={client} size={44} ring />
            <div className="mr-auto min-w-0">
              <h1 className="truncate font-display text-[24px] leading-tight">{client.name}</h1>
              <div className="flex items-center gap-2 text-xs text-muted">
                {client.handle ? <span>@{client.handle}</span> : <button onClick={() => setView("marca")} className="text-brand hover:underline">Adicionar @ do Instagram</button>}
                <span className="hidden items-center gap-0.5 sm:flex">
                  {client.brand.palette.slice(0, 6).map((s) => <NailSwatch key={s.hex} color={s.hex} w={9} h={12} title={s.name} />)}
                </span>
              </div>
            </div>
            <button onClick={() => setPalette(true)} className="btn-line hidden text-muted lg:inline-flex">
              <Search size={15} /> Buscar
              <kbd className="ml-3 flex items-center gap-0.5 rounded-md bg-fill px-1.5 py-0.5 text-[11px] font-medium"><Command size={11} />K</kbd>
            </button>
            <Notifications />
            <div className="flex items-center rounded-full" role="group">
              <button onClick={openAccess} className="btn-line !rounded-r-none !pr-3" title="Contas e links de acesso do cliente">
                <Link2 size={15} />
                <span className="max-sm:hidden">Acesso do cliente</span>
              </button>
              <a href={!isDemo && client.public_link === false ? `/cliente/${client.id}` : shareUrl} target="_blank" rel="noreferrer" className="btn-line !rounded-l-none !pl-2.5 !pr-3 border-l border-line" title="Ver como o cliente vê" aria-label="Ver como o cliente vê">
                <ExternalLink size={15} />
              </a>
            </div>
            <button onClick={() => setImporting(true)} className="btn-line" title="Criar vários posts a partir de um PDF">
              <FileUp size={15} /> <span className="max-sm:hidden">Importar PDF</span>
            </button>
            <button onClick={() => openEditor(null)} className="btn-brand">
              <Plus size={16} strokeWidth={2.4} /> Novo post
            </button>
          </div>
          {/* abas no estilo de controle segmentado */}
          <div className="no-scrollbar -mx-1 mt-3 overflow-x-auto px-1">
            <div className="inline-flex gap-0.5 rounded-full bg-fill p-1" onMouseLeave={() => setHoverTab(null)}>
              {VIEWS.map((v) => {
                const active = view === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => setView(v.id)}
                    onMouseEnter={() => setHoverTab(v.id)}
                    className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-95 ${active ? "text-ink" : "text-muted hover:text-ink"}`}
                  >
                    {hoverTab === v.id && !active && (
                      <motion.span layoutId="tab-hover" className="absolute inset-0 rounded-full bg-white/55" transition={{ type: "spring", stiffness: 520, damping: 40 }} />
                    )}
                    {active && (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-0 rounded-full bg-white shadow-[0_3px_10px_rgba(0,0,0,.10),0_0_0_.5px_rgba(0,0,0,.04)]"
                        transition={{ type: "spring", stiffness: 480, damping: 36 }}
                      />
                    )}
                    <span className="relative flex items-center gap-1.5">
                      <v.icon size={15} strokeWidth={active ? 2.3 : 1.9} className={active ? "text-brand" : ""} />
                      {v.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>
      <div className="px-2 md:px-4">
        <DraftsAlert />
      </div>

      <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-6 md:px-6 md:pb-16">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(2px)" }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <PostEditor />
      <ImportPdf />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <NewClientModal open={newClient} onClose={() => setNewClient(false)} onCreated={(c) => (window.location.href = `/clientes/${c.id}?v=marca`)} />
      <ShareSetupModal open={setup} onClose={() => setSetup(false)} shareUrl={shareUrl} />
      <AccessModal open={accessOpen} onClose={() => setAccessOpen(false)} />
      <Toaster toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

/** ícone do dock: cresce ao passar o mouse, como no Mac */
function DockItem({ href, label, active, children }: { href: string; label: string; active?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className="group relative flex shrink-0 items-center justify-center p-1" aria-label={label} aria-current={active ? "page" : undefined}>
      <span className={`block rounded-full transition duration-300 [transition-timing-function:var(--ease-spring)] group-hover:scale-[1.14] group-active:scale-95 ${active ? "" : "opacity-75 group-hover:opacity-100"}`}>
        {children}
      </span>
      {active && <motion.span layoutId="dock-dot" className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-white md:-left-0.5 md:bottom-auto md:top-1/2 md:-translate-y-1/2" />}
      <DockTip>{label}</DockTip>
    </Link>
  );
}

function DockTip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-[calc(100%+14px)] top-1/2 z-50 hidden -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-lg bg-black/85 px-2.5 py-1 text-xs font-medium text-white opacity-0 backdrop-blur transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 md:block">
      {children}
    </span>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { posts, setView, openEditor, client } = useWorkspace();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);

  useEffect(() => {
    if (open) {
      setQ("");
      setSel(0);
    }
  }, [open]);

  type Item = { id: string; label: string; hint?: string; icon?: React.ReactNode; run: () => void };
  const items: Item[] = useMemo(() => {
    const s = q.trim().toLowerCase();
    const actions: Item[] = [
      { id: "new", label: "Novo post", hint: "N", icon: <Plus size={15} />, run: () => openEditor(null) },
      ...VIEWS.map((v) => ({ id: v.id, label: `Ir para ${v.label}`, hint: v.key, icon: <v.icon size={15} />, run: () => setView(v.id) })),
    ];
    const postItems: Item[] = posts
      .filter((p: Post) => !s || p.title.toLowerCase().includes(s) || p.caption.toLowerCase().includes(s))
      .slice(0, 8)
      .map((p) => ({
        id: p.id,
        label: p.title || p.caption.slice(0, 50) || "Post sem título",
        hint: p.date ? p.date.split("-").reverse().slice(0, 2).join("/") : "ideia",
        icon: <StatusDot status={p.status} />,
        run: () => openEditor(p),
      }));
    return [...actions.filter((a) => !s || a.label.toLowerCase().includes(s)), ...postItems];
  }, [q, posts, openEditor, setView]);

  const run = (i: number) => {
    items[i]?.run();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} className="max-w-xl self-start sm:mt-[12vh]">
      <div className="border-b border-line p-3 pr-12">
        <div className="flex items-center gap-2 px-2">
          <Search size={17} className="text-muted" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              if (e.key === "Enter") run(sel);
            }}
            placeholder={`Buscar nos posts de ${client.name} ou digitar um comando`}
            className="w-full bg-transparent py-2 text-[15px] outline-none placeholder:text-muted/70"
          />
        </div>
      </div>
      <ul className="max-h-[50vh] overflow-y-auto p-2">
        {items.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Nada encontrado para “{q}”.</li>}
        {items.map((it, i) => (
          <li key={it.id}>
            <button
              onMouseEnter={() => setSel(i)}
              onClick={() => run(i)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm ${i === sel ? "bg-brand-soft" : ""}`}
            >
              <span className="flex w-4 justify-center text-muted">{it.icon}</span>
              <span className="flex-1 truncate">{it.label}</span>
              {it.hint && <span className="text-xs text-muted">{it.hint}</span>}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
