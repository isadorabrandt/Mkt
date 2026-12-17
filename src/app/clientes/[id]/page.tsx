"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { store } from "@/lib/store";
import { useAuthReady } from "@/lib/useAuth";
import { WorkspaceProvider, useWorkspace, type View } from "@/lib/workspace";
import type { Client, Post } from "@/lib/types";
import AppShell from "@/components/AppShell";
import { Spinner } from "@/components/ui";
import Overview from "@/components/views/Overview";
import CalendarView from "@/components/views/CalendarView";
import FeedPlanner from "@/components/views/FeedPlanner";
import Board from "@/components/views/Board";
import Ideas from "@/components/views/Ideas";
import BrandKit from "@/components/views/BrandKit";

const VALID: View[] = ["geral", "calendario", "feed", "quadro", "ideias", "marca"];

export default function ClientPageWrapper() {
  return (
    <Suspense fallback={<Spinner />}>
      <ClientPage />
    </Suspense>
  );
}

function ClientPage() {
  const ready = useAuthReady();
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const v = search.get("v") as View | null;
  const [data, setData] = useState<{ client: Client | null; clients: Client[]; posts: Post[] } | null>(null);

  useEffect(() => {
    if (!ready) return;
    Promise.all([store.getClient(id), store.listClients(), store.listPosts(id)])
      .then(([client, clients, posts]) => setData({ client, clients, posts }))
      .catch((e) => alert(e.message));
  }, [ready, id]);

  if (!data) return <Spinner />;
  if (!data.client)
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="font-display text-2xl font-semibold">Cliente não encontrado</p>
        <Link href="/" className="btn-ink">Voltar ao início</Link>
      </main>
    );

  return (
    <WorkspaceProvider
      initialClient={data.client}
      clients={data.clients}
      initialPosts={data.posts}
      initialView={v && VALID.includes(v) ? v : "geral"}
      onClientChange={(c) => setData((d) => d && { ...d, clients: d.clients.map((x) => (x.id === c.id ? c : x)) })}
    >
      <AppShell>
        <OpenFromLink postId={search.get("post")} />
        <CurrentView />
      </AppShell>
    </WorkspaceProvider>
  );
}

/** ?post=ID (vindo dos avisos) abre o post direto no editor */
function OpenFromLink({ postId }: { postId: string | null }) {
  const { posts, openEditor } = useWorkspace();
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!postId || done === postId) return;
    const p = posts.find((x) => x.id === postId);
    if (p) openEditor(p);
    setDone(postId);
  }, [postId, done, posts, openEditor]);
  return null;
}

function CurrentView() {
  const { view } = useWorkspace();
  switch (view) {
    case "calendario": return <CalendarView />;
    case "feed": return <FeedPlanner />;
    case "quadro": return <Board />;
    case "ideias": return <Ideas />;
    case "marca": return <BrandKit />;
    default: return <Overview />;
  }
}
