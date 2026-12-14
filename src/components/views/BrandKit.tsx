"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { useWorkspace } from "@/lib/workspace";
import { store, uid } from "@/lib/store";
import type { Brand, Client } from "@/lib/types";
import { Avatar, NailSwatch } from "../ui";

export default function BrandKit() {
  const { client, updateClient, toast } = useWorkspace();
  const router = useRouter();
  const [d, setD] = useState<Client>(client);
  const [copied, setCopied] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(d) !== JSON.stringify(client);

  const setB = (patch: Partial<Brand>) => setD((x) => ({ ...x, brand: { ...x.brand, ...patch } }));

  async function upload(files: FileList | null, to: "logo" | "avatar") {
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls = await Promise.all(Array.from(files).map((f) => store.uploadImage(f)));
      if (to === "avatar") setD((x) => ({ ...x, avatar_url: urls[0] }));
      else setB({ logos: [...d.brand.logos, ...urls] });
    } catch (e) {
      toast("Erro ao enviar: " + (e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function copy(hex: string) {
    await navigator.clipboard.writeText(hex).catch(() => {});
    setCopied(hex);
    setTimeout(() => setCopied(null), 1200);
  }

  async function save() {
    await updateClient(d);
    toast("Marca salva");
  }

  async function remove() {
    if (!confirm(`Excluir ${client.name} e todos os posts? Isso não pode ser desfeito.`)) return;
    await store.deleteClient(client.id);
    router.replace("/");
  }

  return (
    <div className="grid gap-5 pb-20 lg:grid-cols-12">
      {/* perfil */}
      <section className="panel p-6 lg:col-span-5">
        <h2 className="font-display text-lg font-semibold">Perfil do Instagram</h2>
        <p className="text-sm text-muted">Aparece no topo da prévia do feed.</p>
        <div className="mt-5 flex items-center gap-4">
          <button onClick={() => avatarRef.current?.click()} className="rounded-full" title="Trocar foto">
            <Avatar client={d} size={76} ring />
          </button>
          <div className="flex flex-wrap gap-2">
            <button className="btn-line" onClick={() => avatarRef.current?.click()} disabled={uploading}>Trocar foto</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files, "avatar")} />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Field label="Nome" className="col-span-2 sm:col-span-1"><input className="field" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></Field>
          <Field label="@ do Instagram" className="col-span-2 sm:col-span-1"><input className="field" value={d.handle} onChange={(e) => setD({ ...d, handle: e.target.value.replace(/^@/, "") })} /></Field>
          <Field label="Bio" className="col-span-2"><textarea className="field min-h-24" value={d.bio} onChange={(e) => setD({ ...d, bio: e.target.value })} /></Field>
          <Field label="Link na bio" className="col-span-2"><input className="field" value={d.link} onChange={(e) => setD({ ...d, link: e.target.value })} placeholder="linktr.ee/…" /></Field>
          <Field label="Seguidores"><input type="number" min={0} className="field" value={d.followers} onChange={(e) => setD({ ...d, followers: +e.target.value })} /></Field>
          <Field label="Seguindo"><input type="number" min={0} className="field" value={d.following} onChange={(e) => setD({ ...d, following: +e.target.value })} /></Field>
        </div>
      </section>

      {/* paleta */}
      <section className="panel p-6 lg:col-span-7">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Paleta</h2>
          <span className="text-xs text-muted">Clique para copiar o código</span>
        </div>
        <div className="mt-5 flex flex-wrap gap-4">
          {d.brand.palette.map((s, i) => (
            <div key={i} className="group flex w-24 flex-col items-center gap-2">
              <button onClick={() => copy(s.hex)} className="relative transition hover:-translate-y-1" aria-label={`Copiar ${s.hex}`}>
                <NailSwatch color={s.hex} w={56} h={76} />
                <span className="absolute inset-0 flex items-center justify-center text-white opacity-0 mix-blend-difference transition group-hover:opacity-100">
                  {copied === s.hex ? <Check size={18} /> : <Copy size={16} />}
                </span>
              </button>
              <input className="w-full bg-transparent text-center text-sm font-medium outline-none" value={s.name} onChange={(e) => setB({ palette: d.brand.palette.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
              <label className="flex cursor-pointer items-center gap-1 text-xs uppercase text-muted">
                <input type="color" value={s.hex} className="sr-only" onChange={(e) => setB({ palette: d.brand.palette.map((x, k) => (k === i ? { ...x, hex: e.target.value.toUpperCase() } : x)) })} />
                {s.hex}
              </label>
              <div className="flex gap-1 text-[10px]">
                <button onClick={() => setB({ primary: s.hex })} className={`rounded px-1.5 py-0.5 ${d.brand.primary === s.hex ? "bg-ink text-white" : "bg-hush text-muted hover:text-ink"}`}>principal</button>
                <button onClick={() => setB({ soft: s.hex })} className={`rounded px-1.5 py-0.5 ${d.brand.soft === s.hex ? "bg-ink text-white" : "bg-hush text-muted hover:text-ink"}`}>apoio</button>
              </div>
              <button onClick={() => setB({ palette: d.brand.palette.filter((_, k) => k !== i) })} className="text-muted opacity-0 transition hover:text-ios-red group-hover:opacity-100" aria-label="Remover cor"><X size={14} /></button>
            </div>
          ))}
          <button onClick={() => setB({ palette: [...d.brand.palette, { name: "Nova cor", hex: "#CCCCCC" }] })} className="flex h-[76px] w-14 items-center justify-center rounded-t-full border border-dashed border-ink/20 text-muted hover:border-brand hover:text-brand" aria-label="Adicionar cor">
            <Plus size={18} />
          </button>
        </div>
        <p className="mt-5 text-xs text-muted">A cor principal tinge a interface deste cliente e o link de aprovação.</p>
      </section>

      {/* logos */}
      <section className="panel p-6 lg:col-span-7">
        <h2 className="font-display text-lg font-semibold">Logos e variações</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {d.brand.logos.map((src) => (
            <div key={src} className="group relative aspect-square overflow-hidden rounded-xl ring-1 ring-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 p-1.5 opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
                <button onClick={() => setD({ ...d, avatar_url: src })} className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-medium">usar como foto</button>
                <button onClick={() => setB({ logos: d.brand.logos.filter((l) => l !== src) })} className="rounded-md bg-white/90 p-1" aria-label="Remover logo"><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
          <button onClick={() => logoRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ink/20 text-xs text-muted hover:border-brand hover:text-brand">
            <ImagePlus size={20} /> {uploading ? "Enviando…" : "Enviar logo"}
          </button>
          <input ref={logoRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files, "logo")} />
        </div>
      </section>

      {/* tom de voz e fontes */}
      <section className="panel p-6 lg:col-span-5">
        <h2 className="font-display text-lg font-semibold">Tom de voz</h2>
        <textarea className="field mt-3 min-h-28 leading-relaxed" value={d.brand.voice} onChange={(e) => setB({ voice: e.target.value })} placeholder="Como a marca fala com o público?" />
        <h3 className="mt-5 text-sm font-semibold">Fontes</h3>
        <div className="mt-2 space-y-2">
          {d.brand.fonts.map((f, i) => (
            <div key={i} className="flex gap-2">
              <input className="field w-32" value={f.role} onChange={(e) => setB({ fonts: d.brand.fonts.map((x, k) => (k === i ? { ...x, role: e.target.value } : x)) })} />
              <input className="field" value={f.name} onChange={(e) => setB({ fonts: d.brand.fonts.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
              <button className="btn-quiet !px-2" onClick={() => setB({ fonts: d.brand.fonts.filter((_, k) => k !== i) })} aria-label="Remover fonte"><X size={14} /></button>
            </div>
          ))}
          <button className="btn-quiet text-xs" onClick={() => setB({ fonts: [...d.brand.fonts, { role: "Uso", name: "" }] })}><Plus size={13} /> Adicionar fonte</button>
        </div>
      </section>

      {/* pilares */}
      <section className="panel p-6 lg:col-span-6">
        <h2 className="font-display text-lg font-semibold">Pilares de conteúdo</h2>
        <p className="text-sm text-muted">Organizam o calendário por cor e alimentam o mix da visão geral.</p>
        <div className="mt-4 space-y-2">
          {d.brand.pillars.map((p, i) => (
            <div key={p.id} className="flex items-center gap-2">
              <label className="cursor-pointer" title="Trocar cor">
                <NailSwatch color={p.color} w={18} h={24} />
                <input type="color" className="sr-only" value={p.color} onChange={(e) => setB({ pillars: d.brand.pillars.map((x, k) => (k === i ? { ...x, color: e.target.value } : x)) })} />
              </label>
              <input className="field" value={p.name} onChange={(e) => setB({ pillars: d.brand.pillars.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
              <button className="btn-quiet !px-2" onClick={() => setB({ pillars: d.brand.pillars.filter((_, k) => k !== i) })} aria-label="Remover pilar"><X size={14} /></button>
            </div>
          ))}
          <button className="btn-quiet text-xs" onClick={() => setB({ pillars: [...d.brand.pillars, { id: uid(), name: "Novo pilar", color: "#9A8FB0" }] })}><Plus size={13} /> Adicionar pilar</button>
        </div>
      </section>

      {/* hashtags */}
      <section className="panel p-6 lg:col-span-6">
        <h2 className="font-display text-lg font-semibold">Grupos de hashtags</h2>
        <p className="text-sm text-muted">Inseridos com um clique no editor de post.</p>
        <div className="mt-4 space-y-3">
          {d.brand.hashtags.map((h, i) => (
            <div key={h.id} className="rounded-xl bg-hush p-2.5">
              <div className="flex gap-2">
                <input className="field !py-1.5 font-medium" value={h.name} onChange={(e) => setB({ hashtags: d.brand.hashtags.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
                <button className="btn-quiet !px-2" onClick={() => setB({ hashtags: d.brand.hashtags.filter((_, k) => k !== i) })} aria-label="Remover grupo"><X size={14} /></button>
              </div>
              <textarea className="field mt-2 min-h-14 text-[#00376b]" value={h.tags} onChange={(e) => setB({ hashtags: d.brand.hashtags.map((x, k) => (k === i ? { ...x, tags: e.target.value } : x)) })} />
            </div>
          ))}
          <button className="btn-quiet text-xs" onClick={() => setB({ hashtags: [...d.brand.hashtags, { id: uid(), name: "Novo grupo", tags: "#" }] })}><Plus size={13} /> Adicionar grupo</button>
        </div>
      </section>

      <section className="lg:col-span-12">
        <button className="btn-quiet text-ios-red" onClick={remove}><Trash2 size={15} /> Excluir cliente</button>
      </section>

      {/* barra de salvar */}
      <div className={`fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 transition md:bottom-6 ${dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}>
        <div className="flex items-center gap-3 rounded-2xl bg-ink py-2 pl-4 pr-2 text-sm text-white shadow-2xl">
          Alterações não salvas
          <button className="btn !py-1.5 text-white/70 hover:text-white" onClick={() => setD(client)}>Descartar</button>
          <button className="btn !py-1.5 bg-white text-ink" onClick={save}>Salvar marca</button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}
