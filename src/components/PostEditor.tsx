"use client";

import { useEffect, useRef, useState } from "react";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarOff, Copy, Hash, ImagePlus, Layers, Lightbulb, MessageSquare, Send, Smile, Trash2, X } from "lucide-react";
import { useWorkspace, gridPosts } from "@/lib/workspace";
import { store, uid } from "@/lib/store";
import type { Comment, Post, PostFormat, PostStatus } from "@/lib/types";
import { FORMAT_LABEL, STATUS_COLOR, STATUS_LABEL, STATUS_ORDER } from "@/lib/types";
import { formatLong, relative, todayISO } from "@/lib/dates";
import { Phone, ProfileHeader, GridTile } from "./PhoneProfile";
import InstaPost from "./InstaPost";
import { Segmented, Sheet } from "./ui";
import DownloadButton from "./DownloadButton";
import PickPostsModal from "./PickPostsModal";

const MAX_CAPTION = 2200;
const MAX_TAGS = 30;
const EMOJIS = ["💜", "✨", "💅", "🤍", "⭐️", "📌", "👀", "🗓️", "☕", "🔥", "😍", "👇"];
const TIMES = ["09:00", "12:00", "18:00", "19:30"];

export default function PostEditor() {
  const { editor, closeEditor } = useWorkspace();
  return (
    <Sheet open={!!editor} onClose={closeEditor} width={1120}>
      {editor && <EditorBody key={editor.post?.id ?? "novo"} post={editor.post} defaults={editor.defaults} />}
    </Sheet>
  );
}

function EditorBody({ post, defaults }: { post: Post | null; defaults?: Partial<Post> }) {
  const { client, posts, savePost, deletePost, deletePosts, closeEditor, toast, setImporting } = useWorkspace();
  const base: Post = {
    id: "",
    client_id: client.id,
    date: todayISO(),
    time: "18:00",
    format: "feed",
    media: [],
    title: "",
    caption: "",
    first_comment: "",
    pillar: client.brand.pillars[0]?.id ?? null,
    status: "rascunho",
    notes: "",
    comments: [],
    created_at: new Date().toISOString(),
    ...defaults,
    ...post,
  };
  const [d, setD] = useState<Post>(base);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<"post" | "grid">("post");
  const [reply, setReply] = useState("");
  const [dropping, setDropping] = useState(false);
  const [picking, setPicking] = useState(false);
  /** posts cujas artes vieram para este carrossel e saem do planejamento ao salvar */
  const [absorb, setAbsorb] = useState<Post[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const captionRef = useRef<HTMLTextAreaElement>(null);
  const set = (patch: Partial<Post>) => setD((x) => ({ ...x, ...patch }));

  const tags = (d.caption + " " + d.first_comment).match(/#[\p{L}\p{N}_]+/gu)?.length ?? 0;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  async function addFiles(files: FileList | File[] | null) {
    // PDF: cada página vira um post, pela importação em lote
    const pdf = Array.from(files ?? []).find((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (pdf && !post) {
      closeEditor();
      setImporting(pdf);
      return;
    }
    if (pdf) toast("Para importar um PDF, use “Importar PDF” no topo: cada página vira um post.");
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of list) urls.push(await store.uploadImage(f));
      setD((x) => {
        const media = [...x.media, ...urls];
        return { ...x, media, format: media.length > 1 && x.format === "feed" ? "carrossel" : x.format };
      });
    } catch (e) {
      toast("Erro ao enviar imagem: " + (e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function pickPosts(chosen: Post[], removeOriginals: boolean) {
    setD((x) => {
      const media = [...x.media];
      for (const p of chosen) for (const m of p.media) if (!media.includes(m)) media.push(m);
      const firstCaption = chosen.find((p) => p.caption.trim())?.caption ?? "";
      return {
        ...x,
        media,
        format: media.length > 1 && x.format === "feed" ? "carrossel" : x.format,
        caption: x.caption.trim() ? x.caption : firstCaption,
      };
    });
    if (removeOriginals) setAbsorb((a) => [...a, ...chosen.filter((p) => !a.some((x) => x.id === p.id))]);
    const n = chosen.reduce((k, p) => k + p.media.length, 0);
    toast(`${n} ${n === 1 ? "arte adicionada" : "artes adicionadas"} ao carrossel`);
  }

  // só sai do planejamento quem ainda tem arte neste carrossel
  const absorbing = absorb.filter((p) => p.media.some((m) => d.media.includes(m)));

  function insertAtCursor(text: string) {
    const el = captionRef.current;
    const start = el?.selectionStart ?? d.caption.length;
    const end = el?.selectionEnd ?? d.caption.length;
    const next = d.caption.slice(0, start) + text + d.caption.slice(end);
    set({ caption: next });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  }

  async function save(close = true) {
    setSaving(true);
    try {
      const { id, ...rest } = d;
      const saved = await savePost({ ...rest, id: id || undefined });
      toast(post ? "Post salvo" : "Post criado");
      if (absorbing.length) {
        await deletePosts(absorbing, `Carrossel salvo · ${absorbing.length} ${absorbing.length === 1 ? "post juntado" : "posts juntados"} nele`);
        setAbsorb([]);
      }
      if (close) closeEditor();
      else setD(saved);
    } catch (e) {
      toast("Não foi possível salvar: " + (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function duplicate() {
    const { id: _id, ...rest } = d;
    await savePost({ ...rest, title: (d.title || "Post") + " (cópia)", status: "rascunho", comments: [], date: null });
    toast("Cópia criada no banco de ideias");
    closeEditor();
  }

  function addReply() {
    if (!reply.trim()) return;
    const c: Comment = { id: uid(), author: "agencia", text: reply.trim(), at: new Date().toISOString() };
    set({ comments: [...d.comments, c] });
    setReply("");
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") save();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // grid simulado com este post no lugar certo
  const simulated = gridPosts([...posts.filter((p) => p.id !== d.id), { ...d, id: d.id || "__draft" }]);

  return (
    <>
      <PickPostsModal open={picking} onClose={() => setPicking(false)} posts={posts.filter((p) => p.id !== d.id)} onPick={pickPosts} />
      {/* topo */}
      <div className="flex items-center gap-3 border-b border-line bg-surface px-5 py-3">
        <input
          value={d.title}
          onChange={(e) => set({ title: e.target.value })}
          placeholder="Nome do post (só você vê)"
          className="min-w-0 flex-1 bg-transparent font-display text-xl font-semibold outline-none placeholder:text-muted/50"
        />
        {post && (
          <>
            <DownloadButton client={client} post={d} className="btn-quiet !px-2.5 text-sm" label="Baixar" />
            <button className="btn-quiet !px-2.5" onClick={duplicate} title="Duplicar"><Copy size={16} /></button>
            <button className="btn-quiet !px-2.5 text-ios-red" onClick={() => { deletePost(post); closeEditor(); }} title="Excluir"><Trash2 size={16} /></button>
          </>
        )}
        <button className="btn-quiet !px-2.5" onClick={closeEditor} aria-label="Fechar"><X size={18} /></button>
      </div>

      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_420px] lg:overflow-hidden">
        {/* formulário */}
        <div className="space-y-6 p-5 lg:overflow-y-auto lg:p-7">
          {/* status como etapas */}
          <section>
            <span className="field-label">Etapa</span>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_ORDER.map((s) => (
                <button
                  key={s}
                  onClick={() => set({ status: s as PostStatus })}
                  className="chip border transition"
                  style={
                    d.status === s
                      ? { background: STATUS_COLOR[s], color: "#fff", borderColor: STATUS_COLOR[s] }
                      : { borderColor: "var(--color-line)", background: "#fff", color: "var(--color-muted)" }
                  }
                >
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
            {d.status === "rascunho" && <p className="mt-2 text-xs text-muted">Rascunhos ficam escondidos do cliente. Mude para “Em aprovação” quando quiser o ok dele.</p>}
          </section>

          {/* artes */}
          <section
            onDragOver={(e) => { e.preventDefault(); setDropping(true); }}
            onDragLeave={() => setDropping(false)}
            onDrop={(e) => { e.preventDefault(); setDropping(false); addFiles(e.dataTransfer.files); }}
            className={`rounded-2xl border-2 border-dashed p-3 transition ${dropping ? "border-brand bg-brand-soft" : "border-transparent"}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="field-label !mb-0">Artes {d.media.length > 1 && `(${d.media.length}) · arraste para reordenar`}</span>
              <Segmented<PostFormat>
                size="sm"
                value={d.format}
                onChange={(format) => set({ format })}
                options={(Object.keys(FORMAT_LABEL) as PostFormat[]).map((f) => ({ value: f, label: FORMAT_LABEL[f] }))}
              />
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={(e: DragEndEvent) => {
                if (!e.over || e.active.id === e.over.id) return;
                const from = d.media.indexOf(e.active.id as string);
                const to = d.media.indexOf(e.over.id as string);
                set({ media: arrayMove(d.media, from, to) });
              }}
            >
              <SortableContext items={d.media} strategy={horizontalListSortingStrategy}>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {d.media.map((src, i) => (
                    <SortableThumb key={src} src={src} index={i} onRemove={() => set({ media: d.media.filter((m) => m !== src) })} />
                  ))}
                  <button
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex aspect-[4/5] w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/20 bg-surface text-xs text-muted transition hover:border-brand hover:text-brand"
                  >
                    <ImagePlus size={20} />
                    {uploading ? "Enviando…" : d.media.length ? "Adicionar" : "Enviar artes"}
                    <span className="text-[10px] opacity-70">{post ? "ou solte aqui" : "imagens ou PDF"}</span>
                  </button>
                  <button
                    onClick={() => setPicking(true)}
                    className="flex aspect-[4/5] w-28 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink/20 bg-surface px-2 text-center text-xs text-muted transition hover:border-brand hover:text-brand"
                  >
                    <Layers size={20} />
                    Usar posts já adicionados
                  </button>
                </div>
              </SortableContext>
            </DndContext>
            <input ref={fileRef} type="file" accept={post ? "image/*" : "image/*,application/pdf,.pdf"} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            {absorbing.length > 0 && (
              <p className="mt-2 flex flex-wrap items-center gap-x-2 rounded-xl bg-brand-soft px-3 py-2 text-xs text-brand">
                <Layers size={13} />
                Ao salvar, {absorbing.length === 1 ? "1 post usado sai" : `${absorbing.length} posts usados saem`} do planejamento (as artes ficam aqui).
                <button className="font-semibold underline-offset-2 hover:underline" onClick={() => setAbsorb([])}>Manter os originais</button>
              </p>
            )}
            {!post && (
              <p className="mt-2 text-xs text-muted">
                Tem um PDF com vários posts? Envie ou solte o PDF acima (cada página vira um post) ou{" "}
                <button className="font-medium text-brand underline-offset-2 hover:underline" onClick={() => { closeEditor(); setImporting(true); }}>
                  abra a importação
                </button>
              </p>
            )}
          </section>

          {/* quando */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="field-label">Quando</span>
              {d.date ? (
                <div className="flex gap-2">
                  <input type="date" className="field" value={d.date} onChange={(e) => set({ date: e.target.value || null })} />
                  <input type="time" className="field w-32" value={d.time ?? ""} onChange={(e) => set({ time: e.target.value || null })} />
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-surface px-3 py-2 text-sm text-muted">
                  <Lightbulb size={15} /> No banco de ideias, sem data
                </div>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {d.date ? (
                  <>
                    {TIMES.map((t) => (
                      <button key={t} onClick={() => set({ time: t })} className={`chip border ${d.time === t ? "border-brand bg-brand-soft text-brand" : "border-line text-muted hover:text-ink"}`}>{t}</button>
                    ))}
                    <button onClick={() => set({ date: null, time: null })} className="chip text-muted hover:text-ink"><CalendarOff size={12} /> Tirar data</button>
                  </>
                ) : (
                  <button onClick={() => set({ date: todayISO(), time: "18:00" })} className="chip border border-line text-ink">Agendar</button>
                )}
              </div>
              {d.date && <p className="mt-1.5 text-xs text-muted">{formatLong(d.date)} · {relative(d.date)}</p>}
            </div>
            <div>
              <span className="field-label">Pilar de conteúdo</span>
              <div className="flex flex-wrap gap-1.5">
                {client.brand.pillars.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => set({ pillar: d.pillar === p.id ? null : p.id })}
                    className={`chip border transition ${d.pillar === p.id ? "border-ink/30 bg-surface text-ink shadow-sm" : "border-transparent bg-ink/[.04] text-muted hover:text-ink"}`}
                  >
                    <span className="nail h-2.5 w-2.5" style={{ background: p.color }} />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* legenda */}
          <section>
            <div className="mb-1.5 flex items-end justify-between">
              <label className="field-label !mb-0" htmlFor="caption">Legenda</label>
              <span className={`tabular text-xs ${d.caption.length > MAX_CAPTION || tags > MAX_TAGS ? "font-semibold text-ios-red" : "text-muted"}`}>
                {d.caption.length}/{MAX_CAPTION} · {tags}/{MAX_TAGS} hashtags
              </span>
            </div>
            <div className="rounded-xl border border-line bg-surface focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
              <textarea
                id="caption"
                ref={captionRef}
                value={d.caption}
                onChange={(e) => set({ caption: e.target.value })}
                placeholder="Escreva como vai aparecer no Instagram…"
                className="block min-h-44 w-full resize-y rounded-t-xl bg-transparent px-3 py-2.5 text-sm leading-relaxed outline-none"
              />
              <div className="flex flex-wrap items-center gap-1 border-t border-line px-2 py-1.5">
                <Smile size={14} className="mx-1 text-muted" />
                {EMOJIS.map((e) => (
                  <button key={e} onClick={() => insertAtCursor(e)} className="rounded-md px-1 py-0.5 text-base transition hover:scale-125 hover:bg-hush" aria-label={`Inserir ${e}`}>{e}</button>
                ))}
              </div>
            </div>
            {client.brand.hashtags.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Hash size={13} className="text-muted" />
                {client.brand.hashtags.map((h) => (
                  <button
                    key={h.id}
                    title={h.tags}
                    onClick={() => set({ first_comment: (d.first_comment ? d.first_comment + " " : "") + h.tags })}
                    className="chip border border-line bg-surface text-ink/80 hover:border-brand hover:text-brand"
                  >
                    + {h.name}
                  </button>
                ))}
                <span className="text-xs text-muted">vão para o 1º comentário</span>
              </div>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="fc">Primeiro comentário</label>
              <textarea id="fc" className="field min-h-20" value={d.first_comment} onChange={(e) => set({ first_comment: e.target.value })} placeholder="Hashtags ou um complemento da legenda" />
            </div>
            <div>
              <label className="field-label" htmlFor="notes">Anotações internas <span className="font-normal">(o cliente não vê)</span></label>
              <textarea id="notes" className="field min-h-20 bg-[#fffbea]" value={d.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Referências, áudio do reels, pendências…" />
            </div>
          </section>

          {/* conversa */}
          <section>
            <span className="field-label flex items-center gap-1.5"><MessageSquare size={13} /> Conversa com o cliente</span>
            <div className="space-y-2">
              {d.comments.length === 0 && <p className="text-xs text-muted">Quando o cliente pedir um ajuste, o comentário aparece aqui.</p>}
              {d.comments.map((c) => (
                <div key={c.id} className={`flex ${c.author === "agencia" ? "justify-end" : ""}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${c.author === "agencia" ? "rounded-br-md bg-brand text-brand-ink" : "rounded-bl-md bg-surface ring-1 ring-line"}`}>
                    <p className="whitespace-pre-wrap">{c.text}</p>
                    <p className="mt-0.5 text-[10px] opacity-60">{c.author === "agencia" ? "Você" : client.name} · {new Date(c.at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                </div>
              ))}
              <div className="flex gap-2">
                <input className="field" value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addReply()} placeholder="Responder (salva junto com o post)" />
                <button className="btn-line !px-3" onClick={addReply} aria-label="Enviar resposta"><Send size={15} /></button>
              </div>
            </div>
          </section>
        </div>

        {/* prévia */}
        <aside className="border-t border-line bg-[#e6e3ea] p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="mb-4 flex justify-center">
            <Segmented value={preview} onChange={setPreview} options={[{ value: "post", label: "No feed" }, { value: "grid", label: "No perfil" }]} />
          </div>
          <div className="mx-auto max-w-[360px] scale-[.97]">
            <Phone>
              {preview === "post" ? (
                <InstaPost post={d} client={client} />
              ) : (
                <>
                  <ProfileHeader client={client} count={simulated.length} />
                  <div className="grid grid-cols-3 gap-[2px]">
                    {simulated.map((p) => (
                      <GridTile key={p.id} post={p} ghost={p.id === (d.id || "__draft")} />
                    ))}
                  </div>
                  {!d.date && <p className="p-6 text-center text-xs text-black/50">Ideias sem data não aparecem no perfil. Agende para ver a posição no grid.</p>}
                </>
              )}
            </Phone>
          </div>
        </aside>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-5 py-3">
        <span className="hidden text-xs text-muted sm:block">⌘/Ctrl + Enter salva</span>
        <div className="ml-auto flex gap-2">
          <button className="btn-quiet" onClick={closeEditor}>Cancelar</button>
          <button className="btn-brand min-w-28" onClick={() => save()} disabled={saving || uploading}>
            {saving ? "Salvando…" : post ? "Salvar" : "Criar post"}
          </button>
        </div>
      </div>
    </>
  );
}

function SortableThumb({ src, index, onRemove }: { src: string; index: number; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: src });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group relative aspect-[4/5] w-28 shrink-0 cursor-grab touch-none overflow-hidden rounded-xl bg-hush active:cursor-grabbing ${isDragging ? "z-10 shadow-xl ring-2 ring-brand" : ""}`}
      {...attributes}
      {...listeners}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
      <span className="tabular absolute left-1.5 top-1.5 rounded-full bg-black/60 px-1.5 text-[10px] font-medium text-white">{index + 1}</span>
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onRemove}
        aria-label="Remover imagem"
        className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-0.5 text-ink opacity-0 shadow transition group-hover:opacity-100 max-md:opacity-100"
      >
        <X size={13} />
      </button>
    </div>
  );
}
