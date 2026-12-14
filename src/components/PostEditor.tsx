"use client";

import { useRef, useState } from "react";
import { store } from "@/lib/store";
import type { Client, Post, PostFormat, PostStatus } from "@/lib/types";
import { FORMAT_LABEL, STATUS_LABEL } from "@/lib/types";
import { Modal } from "./ui";
import PostView from "./PostView";
import { IconChevronLeft, IconChevronRight, IconClose, IconPlus } from "./icons";

const MAX_CAPTION = 2200; // limite do Instagram
const MAX_TAGS = 30;

export default function PostEditor({
  client,
  post,
  defaultDate,
  onClose,
  onSaved,
  onDeleted,
}: {
  client: Client;
  post: Post | null;
  defaultDate: string;
  onClose: () => void;
  onSaved: (p: Post) => void;
  onDeleted: (id: string) => void;
}) {
  const [date, setDate] = useState(post?.date ?? defaultDate);
  const [time, setTime] = useState(post?.time ?? "");
  const [format, setFormat] = useState<PostFormat>(post?.format ?? "feed");
  const [status, setStatus] = useState<PostStatus>(post?.status ?? "rascunho");
  const [caption, setCaption] = useState(post?.caption ?? "");
  const [notes, setNotes] = useState(post?.notes ?? "");
  const [media, setMedia] = useState<string[]>(post?.media ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"editar" | "previa">("editar");
  const fileRef = useRef<HTMLInputElement>(null);

  const tags = (caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).length;

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push(await store.uploadImage(f));
      setMedia((m) => {
        const next = [...m, ...urls];
        if (next.length > 1 && format === "feed") setFormat("carrossel");
        return next;
      });
    } catch (e) {
      alert("Erro ao enviar imagem: " + (e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  const move = (i: number, d: number) =>
    setMedia((m) => {
      const a = [...m];
      [a[i], a[i + d]] = [a[i + d], a[i]];
      return a;
    });

  const draft = (): Post => ({
    id: post?.id ?? "novo",
    client_id: client.id,
    date,
    time: time || null,
    format,
    media,
    caption,
    status,
    notes,
    client_feedback: post?.client_feedback ?? "",
    created_at: post?.created_at ?? new Date().toISOString(),
  });

  async function save() {
    setSaving(true);
    try {
      const saved = await store.savePost({
        id: post?.id,
        client_id: client.id,
        date,
        time: time || null,
        format,
        media,
        caption,
        status,
        notes,
      });
      onSaved(saved);
    } catch (e) {
      alert("Não foi possível salvar: " + (e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!post || !confirm("Excluir este post?")) return;
    await store.deletePost(post.id);
    onDeleted(post.id);
  }

  return (
    <Modal open onClose={onClose} wide>
      <div className="p-5 sm:p-8">
        <div className="flex items-center gap-3 pr-10">
          <h2 className="font-display text-2xl text-plum-800">{post ? "Editar post" : "Novo post"}</h2>
          <div className="ml-auto flex rounded-full bg-plum-100 p-0.5 text-sm">
            {(["editar", "previa"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-full px-3 py-1 ${tab === t ? "bg-white text-plum-800 shadow-sm" : "text-plum-600"}`}
              >
                {t === "editar" ? "Editar" : "Prévia"}
              </button>
            ))}
          </div>
        </div>

        {post?.client_feedback && (
          <div className="mt-4 rounded-2xl bg-rose-50 p-4 text-sm text-rose-900">
            <p className="text-xs font-semibold uppercase tracking-wide">Comentário do cliente</p>
            <p className="mt-1 whitespace-pre-wrap">{post.client_feedback}</p>
          </div>
        )}

        {tab === "previa" ? (
          <div className="mx-auto mt-6 max-w-3xl overflow-hidden rounded-3xl border border-plum-100">
            <PostView post={draft()} client={client} />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-[260px_1fr]">
            {/* imagens */}
            <div>
              <label className="label">Arte {media.length > 1 && `· ${media.length} imagens`}</label>
              <div className="grid grid-cols-3 gap-2 md:grid-cols-2">
                {media.map((src, i) => (
                  <div key={src + i} className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-plum-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-full w-full object-cover" />
                    <span className="absolute left-1 top-1 rounded-full bg-black/60 px-1.5 text-[10px] text-white">{i + 1}</span>
                    <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/60 p-1 opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
                      <button disabled={i === 0} onClick={() => move(i, -1)} className="rounded-full bg-white/90 p-0.5 disabled:opacity-30" aria-label="Mover para a esquerda">
                        <IconChevronLeft className="h-4 w-4" />
                      </button>
                      <button onClick={() => setMedia(media.filter((_, k) => k !== i))} className="rounded-full bg-white/90 p-0.5" aria-label="Remover">
                        <IconClose className="h-4 w-4" />
                      </button>
                      <button disabled={i === media.length - 1} onClick={() => move(i, 1)} className="rounded-full bg-white/90 p-0.5 disabled:opacity-30" aria-label="Mover para a direita">
                        <IconChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-plum-200 text-xs text-plum-500 hover:border-plum-400 hover:bg-plum-50"
                >
                  {uploading ? "Enviando…" : (<><IconPlus /> Adicionar</>)}
                </button>
              </div>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              <p className="mt-2 text-xs text-plum-700/60">Para Reels, envie a capa do vídeo.</p>
            </div>

            {/* campos */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="col-span-1">
                  <label className="label">Data</label>
                  <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Horário</label>
                  <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
                </div>
                <div>
                  <label className="label">Formato</label>
                  <select className="input" value={format} onChange={(e) => setFormat(e.target.value as PostFormat)}>
                    {Object.entries(FORMAT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={status} onChange={(e) => setStatus(e.target.value as PostStatus)}>
                    {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-end justify-between">
                  <label className="label">Legenda</label>
                  <span className={`mb-1 text-xs ${caption.length > MAX_CAPTION || tags > MAX_TAGS ? "text-rose-600" : "text-plum-500"}`}>
                    {caption.length}/{MAX_CAPTION} · {tags}/{MAX_TAGS} hashtags
                  </span>
                </div>
                <textarea
                  className="input min-h-48 leading-relaxed"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Escreva a legenda como vai aparecer no Instagram…"
                />
              </div>

              <div>
                <label className="label">Anotações internas <span className="normal-case tracking-normal text-plum-400">(o cliente não vê)</span></label>
                <textarea className="input min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Referências, pendências, música do reels…" />
              </div>

              <p className="rounded-xl bg-plum-50 p-3 text-xs text-plum-700">
                Dica: posts em <strong>Rascunho</strong> não aparecem para o cliente. Mude para <strong>Aguardando aprovação</strong> quando quiser que ele aprove.
              </p>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-2">
          {post ? (
            <button onClick={remove} className="btn-ghost text-rose-700 hover:bg-rose-50">Excluir</button>
          ) : <span />}
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn-primary" onClick={save} disabled={saving || uploading || !date}>
              {saving ? "Salvando…" : "Salvar post"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
