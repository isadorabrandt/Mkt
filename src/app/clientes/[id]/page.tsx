"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AuthGate from "@/components/AuthGate";
import CalendarView from "@/components/CalendarView";
import FeedPreview from "@/components/FeedPreview";
import PostEditor from "@/components/PostEditor";
import ClientForm from "@/components/ClientForm";
import { Avatar, Spinner } from "@/components/ui";
import {
  IconCalendar, IconCheck, IconChevronLeft, IconClose, IconEdit, IconExpand, IconGrid, IconLink, IconPlus,
} from "@/components/icons";
import { isDemo, store } from "@/lib/store";
import type { Client, Post, PostStatus } from "@/lib/types";
import { STATUS_DOT, STATUS_LABEL } from "@/lib/types";
import { todayISO } from "@/lib/dates";

type Tab = "calendario" | "feed";

function Workspace() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("calendario");
  const [editing, setEditing] = useState<{ post: Post | null; date: string } | null>(null);
  const [editClient, setEditClient] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const [c, p] = await Promise.all([store.getClient(id), store.listPosts(id)]);
    setClient(c);
    setPosts(p);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load().catch((e) => alert(e.message));
  }, [load]);

  if (loading) return <Spinner />;
  if (!client)
    return (
      <main className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="font-display text-2xl text-plum-800">Cliente não encontrado</p>
        <Link href="/" className="btn-outline mt-6">Voltar</Link>
      </main>
    );

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/c/${client.share_token}` : "";

  async function copyLink() {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function movePost(p: Post, date: string) {
    setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, date } : x)));
    await store.savePost({ ...p, date });
  }

  const counts = posts.reduce<Partial<Record<PostStatus, number>>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-plum-600 hover:text-plum-800">
        <IconChevronLeft className="h-4 w-4" /> Clientes
      </Link>

      {/* cabeçalho do cliente */}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Avatar client={client} size={64} ring />
        <div className="mr-auto min-w-0">
          <h1 className="truncate font-display text-3xl text-plum-800">{client.name}</h1>
          <p className="text-sm text-plum-700/70">@{client.handle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-outline" onClick={() => setEditClient(true)}>
            <IconEdit className="h-4 w-4" /> Perfil
          </button>
          <button className="btn-outline" onClick={copyLink} title={isDemo ? "No modo demonstração o link só funciona neste navegador" : shareUrl}>
            {copied ? <IconCheck className="h-4 w-4" /> : <IconLink className="h-4 w-4" />}
            {copied ? "Link copiado!" : "Link do cliente"}
          </button>
          <button className="btn-primary" onClick={() => setEditing({ post: null, date: todayISO() })}>
            <IconPlus className="h-4 w-4" /> Novo post
          </button>
        </div>
      </div>

      {/* resumo por status */}
      <div className="mt-5 flex flex-wrap gap-2">
        {(Object.keys(STATUS_LABEL) as PostStatus[]).map((s) =>
          counts[s] ? (
            <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs text-plum-800 ring-1 ring-plum-100">
              <span className={`h-2 w-2 rounded-full ${STATUS_DOT[s]}`} />
              {STATUS_LABEL[s]} <strong>{counts[s]}</strong>
            </span>
          ) : null
        )}
      </div>

      {/* abas */}
      <div className="mt-6 flex items-center gap-1 border-b border-plum-100">
        {([
          ["calendario", "Calendário", IconCalendar],
          ["feed", "Prévia do feed", IconGrid],
        ] as const).map(([k, label, Icon]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${
              tab === k ? "border-plum-600 font-medium text-plum-800" : "border-transparent text-plum-500 hover:text-plum-700"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        {tab === "feed" && (
          <button className="btn-ghost ml-auto" onClick={() => setPresenting(true)}>
            <IconExpand className="h-4 w-4" /> Modo apresentação
          </button>
        )}
      </div>

      <div className="mt-6">
        {tab === "calendario" ? (
          <CalendarView
            posts={posts}
            onPostClick={(p) => setEditing({ post: p, date: p.date })}
            onDayClick={(date) => setEditing({ post: null, date })}
            onMovePost={movePost}
          />
        ) : (
          <FeedPreview client={client} posts={posts} onPostClick={(p) => setEditing({ post: p, date: p.date })} />
        )}
      </div>

      {editing && (
        <PostEditor
          client={client}
          post={editing.post}
          defaultDate={editing.date}
          onClose={() => setEditing(null)}
          onSaved={(p) => {
            setPosts((list) => (list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]));
            setEditing(null);
          }}
          onDeleted={(pid) => {
            setPosts((list) => list.filter((x) => x.id !== pid));
            setEditing(null);
          }}
        />
      )}

      {editClient && (
        <ClientForm
          open
          client={client}
          onClose={() => setEditClient(false)}
          onSaved={(c) => {
            setClient(c);
            setEditClient(false);
          }}
          onDeleted={() => router.replace("/")}
        />
      )}

      {/* Modo apresentação: tela limpa para print / portfólio */}
      {presenting && (
        <div className="stripes fixed inset-0 z-50 overflow-y-auto">
          <button
            onClick={() => setPresenting(false)}
            className="fixed right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-ink shadow"
            aria-label="Fechar apresentação"
          >
            <IconClose />
          </button>
          <div className="flex min-h-full flex-col items-center justify-center gap-6 px-4 py-10">
            <div className="text-center text-white">
              <p className="text-xs uppercase tracking-[0.3em] text-plum-100">Planejamento de conteúdo</p>
              <h2 className="font-display text-4xl">{client.name}</h2>
            </div>
            <FeedPreview client={client} posts={posts} showFilter={false} showDates={false} />
          </div>
        </div>
      )}
    </main>
  );
}

export default function ClientPage() {
  return (
    <AuthGate>
      <Workspace />
    </AuthGate>
  );
}
