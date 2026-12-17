"use client";

import { useState } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { MessageCircle, Send } from "lucide-react";
import { useWorkspace, scheduled } from "@/lib/workspace";
import type { Post, PostStatus } from "@/lib/types";
import { FORMAT_LABEL, STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/types";
import { formatDayMonth, relative } from "@/lib/dates";
import DownloadButton from "../DownloadButton";
import { isDemo } from "@/lib/store";

const HINT: Record<PostStatus, string> = {
  rascunho: "Em produção",
  aprovacao: "O cliente já pode ver e aprovar",
  ajustes: "O cliente pediu mudanças",
  aprovado: "Pronto para postar",
  publicado: "Já está no Instagram",
};

export default function Board() {
  const { client, posts, updatePost, setStatusMany, openEditor, shareUrl, toast } = useWorkspace();
  const [dragging, setDragging] = useState<Post | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } })
  );
  const list = scheduled(posts);

  function onDragEnd(e: DragEndEvent) {
    setDragging(null);
    const p = posts.find((x) => x.id === e.active.id);
    const to = e.over?.id as PostStatus | undefined;
    if (p && to && to !== p.status) {
      updatePost(p, { status: to });
      toast(`“${p.title || "Post"}” → ${STATUS_LABEL[to]}`);
    }
  }

  const ready = list.filter((p) => p.status === "rascunho" && p.media.length && p.caption.trim());
  const waiting = list.filter((p) => p.status === "aprovacao").length;

  function sendAll() {
    setStatusMany(ready, "aprovacao", `${ready.length} ${ready.length === 1 ? "post enviado" : "posts enviados"} para aprovação`);
  }

  const firstName = client.name.split(" ")[0];
  const message = `Oi! Os próximos posts da ${client.name} estão prontos para você ver 💜\n\n${waiting} ${waiting === 1 ? "post espera" : "posts esperam"} a sua aprovação. É só abrir o link, ver como fica no feed e aprovar ou pedir ajuste em cada um:\n${shareUrl}`;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="mr-auto">
          <h2 className="font-display text-2xl font-semibold">Aprovações</h2>
          <p className="text-sm text-muted">Arraste os cards entre as colunas para mudar a etapa.</p>
        </div>
        {ready.length > 0 && (
          <button className="btn-line" onClick={sendAll}><Send size={15} /> Enviar {ready.length} prontos para aprovação</button>
        )}
        <DownloadButton client={client} posts={list.filter((p) => p.status === "aprovado" && p.media.length)} zipName="aprovados" label="Baixar aprovados" />
        <a
          className="btn-ink"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          onClick={(e) => {
            // sem link rápido (ou no modo demonstração), abre a tela de acessos para mandar um convite
            if (isDemo || client.public_link === false) {
              e.preventDefault();
              window.dispatchEvent(new Event("abrir-guia-link"));
            }
          }}
          target="_blank"
          rel="noreferrer"
          title={`Abre o WhatsApp com uma mensagem pronta para ${firstName}`}
        >
          <MessageCircle size={15} /> Avisar o cliente no WhatsApp
        </a>
      </div>

      <DndContext sensors={sensors} onDragStart={(e) => setDragging(posts.find((p) => p.id === e.active.id) ?? null)} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-5 md:px-0">
          {STATUS_ORDER.map((s, i) => (
            <Column key={s} index={i} status={s} posts={list.filter((p) => p.status === s)} onOpen={openEditor} />
          ))}
        </div>
        <DragOverlay>{dragging && <div className="w-60 rotate-2"><Card post={dragging} onOpen={() => {}} /></div>}</DragOverlay>
      </DndContext>
    </div>
  );
}

function Column({ status, posts, onOpen, index }: { status: PostStatus; posts: Post[]; onOpen: (p: Post) => void; index: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section ref={setNodeRef} style={{ ["--i" as string]: index }} className={`rise flex w-[78vw] max-w-72 shrink-0 snap-start flex-col rounded-[22px] p-2 transition md:w-auto md:max-w-none ${isOver ? "bg-brand-soft scale-[1.01]" : "bg-fill/50"} duration-300`}>
      <header className="px-2 pb-2.5 pt-1.5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLOR[status] }} />
          {STATUS_LABEL[status]}
          <span className="tabular ml-auto rounded-full bg-surface px-2 text-xs text-muted">{posts.length}</span>
        </p>
        <p className="mt-0.5 text-[11px] text-muted">{HINT[status]}</p>
      </header>
      <div className="flex min-h-24 flex-1 flex-col gap-2">
        {posts.map((p) => <DraggableCard key={p.id} post={p} onOpen={onOpen} />)}
      </div>
    </section>
  );
}

function DraggableCard({ post, onOpen }: { post: Post; onOpen: (p: Post) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: post.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={isDragging ? "opacity-30" : ""}>
      <Card post={post} onOpen={onOpen} />
    </div>
  );
}

function Card({ post, onOpen }: { post: Post; onOpen: (p: Post) => void }) {
  const { client } = useWorkspace();
  const pillar = client.brand.pillars.find((p) => p.id === post.pillar);
  const last = post.comments.at(-1);
  return (
    <button onClick={() => onOpen(post)} className="lift w-full overflow-hidden rounded-[16px] bg-surface text-left shadow-[0_0_0_.5px_rgba(0,0,0,.06),0_1px_3px_rgba(0,0,0,.05)]">
      <div className="flex gap-3 p-2.5">
        <span className="h-16 w-[52px] shrink-0 overflow-hidden rounded-lg bg-hush">
          {post.media[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.media[0]} alt="" draggable={false} className="h-full w-full object-cover" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-medium leading-snug">{post.title || post.caption.slice(0, 40) || "Sem título"}</span>
          <span className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
            {pillar && <span className="nail h-2.5 w-2.5 shrink-0" style={{ background: pillar.color }} />}
            {post.date && <span>{formatDayMonth(post.date)} · {relative(post.date)}</span>}
          </span>
          <span className="text-[11px] text-muted">{FORMAT_LABEL[post.format]}{post.media.length > 1 ? ` · ${post.media.length} artes` : ""}</span>
        </span>
      </div>
      {last && (
        <p className={`mx-2.5 mb-2.5 line-clamp-2 rounded-lg px-2.5 py-1.5 text-xs ${last.author === "cliente" ? "bg-[#fdeef1] text-[#8a2438]" : "bg-hush text-muted"}`}>
          “{last.text}”
        </p>
      )}
    </button>
  );
}
