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
import { Avatar, Modal, NailSwatch, StatusDot, Toaster } from "./ui";
import PostEditor from "./PostEditor";
import ImportPdf from "./ImportPdf";
import NewClientModal from "./NewClientModal";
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
  const [copied, setCopied] = useState(false);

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

  async function copyLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast(isDemo ? "Link copiado. No modo demonstração ele abre só neste navegador." : "Link do cliente copiado");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div style={brandVars(client.brand.primary, client.brand.soft)} className="min-h-screen md:pl-[72px]">
      {/* trilho de clientes */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center gap-2 border-t border-white/5 bg-ink px-3 md:inset-y-0 md:left-0 md:right-auto md:h-auto md:w-[72px] md:flex-col md:border-r md:border-t-0 md:px-0 md:py-4">
        <Link href="/" className="hidden h-10 w-10 items-center justify-center md:flex" aria-label="Todos os clientes" title="Todos os clientes">
          <Logo />
        </Link>
        <Link href="/" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white md:mt-2" aria-label="Todos os clientes" title="Todos os clientes">
          <LayoutGrid size={19} />
        </Link>
        <div className="hidden h-px w-8 bg-white/10 md:my-2 md:block" />
        <div className="no-scrollbar flex flex-1 items-center gap-3 overflow-x-auto md:flex-col md:overflow-y-auto md:overflow-x-visible">
          {clients.map((c) => {
            const active = c.id === client.id;
            return (
              <Link key={c.id} href={`/clientes/${c.id}?v=${view}`} className="group relative flex shrink-0 items-center justify-center" title={c.name}>
                {active && <motion.span layoutId="rail-active" className="absolute -left-3 hidden h-8 w-1.5 rounded-r-full bg-white md:block" />}
                <span className={`rounded-full transition ${active ? "ring-2 ring-white ring-offset-2 ring-offset-ink" : "opacity-70 group-hover:opacity-100"}`}>
                  <Avatar client={c} size={40} />
                </span>
              </Link>
            );
          })}
          <button onClick={() => setNewClient(true)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dashed border-white/25 text-white/60 transition hover:border-white hover:text-white" aria-label="Novo cliente" title="Novo cliente">
            <Plus size={18} />
          </button>
        </div>
        {!isDemo && (
          <button
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/50 hover:text-white"
            aria-label="Sair"
            title="Sair"
            onClick={async () => {
              await supabase().auth.signOut();
              router.replace("/login");
            }}
          >
            <LogOut size={18} />
          </button>
        )}
      </nav>

      {isDemo && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-brand px-4 py-1.5 text-center text-xs text-brand-ink">
          <span><strong>Modo demonstração.</strong> Os dados ficam salvos só neste navegador.</span>
          <button
            className="underline underline-offset-2 opacity-80 hover:opacity-100"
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

      {/* cabeçalho do cliente */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-4 md:px-8">
          <Avatar client={client} size={44} ring />
          <div className="min-w-0 mr-auto">
            <h1 className="truncate font-display text-[22px] font-semibold leading-tight">{client.name}</h1>
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>@{client.handle}</span>
              <span className="hidden items-center gap-0.5 sm:flex">
                {client.brand.palette.slice(0, 6).map((s) => <NailSwatch key={s.hex} color={s.hex} w={9} h={12} title={s.name} />)}
              </span>
            </div>
          </div>
          <button onClick={() => setPalette(true)} className="btn-line hidden text-muted lg:inline-flex">
            <Search size={15} /> Buscar posts
            <kbd className="ml-4 flex items-center gap-0.5 rounded-md bg-hush px-1.5 py-0.5 text-[11px]"><Command size={11} />K</kbd>
          </button>
          <button onClick={copyLink} className="btn-line" title={shareUrl}>
            {copied ? <Check size={15} /> : <Link2 size={15} />}
            <span className="max-sm:hidden">{copied ? "Copiado" : "Link do cliente"}</span>
          </button>
          <a href={shareUrl} target="_blank" rel="noreferrer" className="btn-line !px-2.5" title="Ver como o cliente vê" aria-label="Ver como o cliente vê">
            <ExternalLink size={15} />
          </a>
          <button onClick={() => setImporting(true)} className="btn-line" title="Criar vários posts a partir de um PDF">
            <FileUp size={15} /> <span className="max-sm:hidden">Importar PDF</span>
          </button>
          <button onClick={() => openEditor(null)} className="btn-brand">
            <Plus size={16} /> Novo post
          </button>
        </div>
        <div className="no-scrollbar mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-4 pt-3 md:px-8">
          {VIEWS.map((v) => {
            const active = view === v.id;
            return (
              <button
                key={v.id}
                onClick={() => setView(v.id)}
                className={`relative flex shrink-0 items-center gap-2 px-3 pb-3 pt-1 text-sm font-medium transition ${active ? "text-ink" : "text-muted hover:text-ink"}`}
              >
                <v.icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                {v.label}
                {active && <motion.span layoutId="tab-underline" className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-brand" />}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-6 md:px-8 md:pb-16">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      <PostEditor />
      <ImportPdf />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <NewClientModal open={newClient} onClose={() => setNewClient(false)} onCreated={(c) => (window.location.href = `/clientes/${c.id}?v=marca`)} />
      <Toaster toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="flex items-end gap-[3px]" aria-hidden>
      {["#c9b8ff", "#ff9bb8", "#ffd27a"].map((c, i) => (
        <span key={c} className="nail" style={{ width: 8, height: 14 + (i === 1 ? 4 : 0), background: dark ? "#1f1b26" : c }} />
      ))}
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
