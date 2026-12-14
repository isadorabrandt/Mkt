"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import CalendarView from "@/components/CalendarView";
import FeedPreview from "@/components/FeedPreview";
import PostView from "@/components/PostView";
import { Avatar, Modal, Spinner } from "@/components/ui";
import { IconCalendar, IconCheck, IconGrid } from "@/components/icons";
import { store } from "@/lib/store";
import type { Post, SharedView } from "@/lib/types";

/** Página que o cliente abre pelo link — sem login. */
export default function SharedPage() {
  const { token } = useParams<{ token: string }>();
  const [view, setView] = useState<SharedView | null | undefined>(undefined);
  const [tab, setTab] = useState<"calendario" | "feed">("calendario");
  const [open, setOpen] = useState<Post | null>(null);

  const load = useCallback(() => {
    store.getShared(token).then(setView).catch(() => setView(null));
  }, [token]);

  useEffect(load, [load]);

  if (view === undefined) return <Spinner />;
  if (view === null)
    return (
      <main className="stripes flex min-h-screen items-center justify-center p-6">
        <div className="rounded-3xl bg-paper p-10 text-center shadow-xl">
          <p className="font-display text-2xl text-plum-800">Link inválido</p>
          <p className="mt-2 text-sm text-plum-700/70">Peça um novo link para a sua agência.</p>
        </div>
      </main>
    );

  const { client, posts } = view;
  const pending = posts.filter((p) => p.status === "aprovacao").length;

  return (
    <div className="min-h-screen">
      <header className="stripes text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-8">
          <Avatar client={client} size={64} ring />
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-plum-100">Calendário de conteúdo</p>
            <h1 className="font-display text-3xl">{client.name}</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {pending > 0 && (
          <div className="mb-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
            Você tem <strong>{pending} {pending === 1 ? "post" : "posts"}</strong> aguardando aprovação. Toque em cada um para aprovar ou pedir ajustes.
          </div>
        )}

        <div className="mb-6 flex justify-center">
          <div className="flex rounded-full bg-plum-100 p-1 text-sm">
            {([
              ["calendario", "Calendário", IconCalendar],
              ["feed", "Como vai ficar o feed", IconGrid],
            ] as const).map(([k, label, Icon]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 ${tab === k ? "bg-white text-plum-800 shadow-sm" : "text-plum-600"}`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>

        {tab === "calendario" ? (
          <CalendarView posts={posts} onPostClick={setOpen} />
        ) : (
          <FeedPreview client={client} posts={posts} onPostClick={setOpen} />
        )}
      </main>

      {open && (
        <Modal open onClose={() => setOpen(null)} wide bare>
          <PostView post={open} client={client}>
            <Feedback
              post={open}
              token={token}
              onDone={() => {
                setOpen(null);
                load();
              }}
            />
          </PostView>
        </Modal>
      )}
    </div>
  );
}

function Feedback({ post, token, onDone }: { post: Post; token: string; onDone: () => void }) {
  const [comment, setComment] = useState(post.client_feedback ?? "");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (post.status === "publicado") return null;

  async function send(approve: boolean) {
    setBusy(true);
    try {
      await store.sendFeedback(token, post.id, approve, approve ? "" : comment);
      onDone();
    } catch (e) {
      alert("Não foi possível enviar: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-2">
      {post.client_feedback && post.status === "ajustes" && !asking && (
        <p className="rounded-xl bg-rose-50 p-2 text-xs text-rose-900">Você pediu: “{post.client_feedback}”</p>
      )}
      {asking ? (
        <>
          <textarea
            className="input min-h-20"
            placeholder="O que você gostaria de mudar?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            autoFocus
          />
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => setAsking(false)}>Cancelar</button>
            <button className="btn-primary flex-1" disabled={busy || !comment.trim()} onClick={() => send(false)}>
              Enviar pedido
            </button>
          </div>
        </>
      ) : (
        <div className="flex gap-2">
          <button className="btn-outline flex-1" onClick={() => setAsking(true)}>Pedir ajuste</button>
          {post.status !== "aprovado" && (
            <button className="btn-primary flex-1 bg-emerald-600 hover:bg-emerald-700" disabled={busy} onClick={() => send(true)}>
              <IconCheck className="h-4 w-4" /> Aprovar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
