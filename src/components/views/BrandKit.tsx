"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleDot, Copy, FileText, ImagePlus, Pipette, Plus, Star, Trash2, X } from "lucide-react";
import { readableOn } from "@/lib/colors";
import { useWorkspace } from "@/lib/workspace";
import { store, uid } from "@/lib/store";
import type { Brand, Client } from "@/lib/types";
import { Avatar, Modal, NailSwatch, rise } from "../ui";
import BrandManualImport, { type ManualPick } from "../BrandManualImport";

export default function BrandKit() {
  const { client, updateClient, toast } = useWorkspace();
  const router = useRouter();
  const [d, setD] = useState<Client>(client);
  const [copied, setCopied] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(d) !== JSON.stringify(client);

  const setB = (patch: Partial<Brand>) => setD((x) => ({ ...x, brand: { ...x.brand, ...patch } }));

  async function upload(files: FileList | File[] | null, to: "logo" | "avatar") {
    if (!files?.length) return;
    setUploading(true);
    try {
      const urls = await Promise.all(Array.from(files).map((f) => store.uploadImage(f)));
      if (to === "avatar") await setAvatar(urls[0]);
      else setB({ logos: [...d.brand.logos, ...urls] });
    } catch (e) {
      toast("Erro ao enviar: " + (e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  /** a foto do perfil é salva na hora, sem depender do "Salvar marca" */
  async function setAvatar(url: string) {
    setD((x) => ({ ...x, avatar_url: url }));
    if (await updateClient({ avatar_url: url })) toast("Foto do perfil atualizada");
  }

  // avisa antes de sair (ou dar F5) com alterações não salvas
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function copy(hex: string) {
    await navigator.clipboard.writeText(hex).catch(() => {});
    setCopied(hex);
    setTimeout(() => setCopied(null), 1200);
  }

  async function save() {
    if (await updateClient(d)) toast("Marca salva");
  }

  async function remove() {
    if (!confirm(`Excluir ${client.name} e todos os posts? Isso não pode ser desfeito.`)) return;
    await store.deleteClient(client.id);
    router.replace("/");
  }

  return (
    <div className="grid gap-5 pb-20 lg:grid-cols-12">
      {/* manual de marca */}
      <section style={rise(0)} className="rise panel flex flex-wrap items-center gap-4 p-5 lg:col-span-12">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"><FileText size={20} /></span>
        <div className="mr-auto min-w-0">
          <h2 className="font-display text-lg font-semibold">Manual de marca</h2>
          <p className="text-sm text-muted">Envie o PDF do manual e o kit é preenchido com a paleta, as fontes, os logos e o tom de voz. Você revisa antes de salvar.</p>
        </div>
        <button className="btn-brand" onClick={() => setManualOpen(true)}><FileText size={15} /> Importar manual (PDF)</button>
      </section>

      {/* perfil */}
      <section style={rise(0)} className="rise panel p-6 lg:col-span-5">
        <h2 className="font-display text-lg font-semibold">Perfil do Instagram</h2>
        <p className="text-sm text-muted">Aparece no topo da prévia do feed.</p>
        <div className="mt-5 flex items-center gap-4">
          <button onClick={() => avatarRef.current?.click()} className="rounded-full" title="Trocar foto">
            <Avatar client={d} size={76} ring />
          </button>
          <div className="flex flex-wrap gap-2">
            <button className="btn-line" onClick={() => avatarRef.current?.click()} disabled={uploading}>Trocar foto</button>
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files; upload(f ? Array.from(f) : null, "avatar"); e.target.value = ""; }} />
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
      <section style={rise(1)} className="rise panel p-6 lg:col-span-7">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold">Paleta</h2>
          <span className="text-xs text-muted">Passe o mouse para editar · clique no código para copiar</span>
        </div>
        <div className="mt-5 flex flex-col gap-1.5 md:h-64 md:flex-row md:gap-0 md:overflow-hidden md:rounded-[20px] md:shadow-[0_0_0_.5px_rgba(0,0,0,.08)]">
          {d.brand.palette.map((sw, i) => {
            const fg = readableOn(sw.hex);
            const isPrimary = d.brand.primary.toUpperCase() === sw.hex.toUpperCase();
            const isSoft = d.brand.soft.toUpperCase() === sw.hex.toUpperCase();
            const update = (patch: Partial<typeof sw>) => setB({ palette: d.brand.palette.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
            return (
              <div
                key={i}
                className="group relative flex h-24 min-w-0 flex-col justify-between rounded-2xl p-3.5 transition-[flex-grow,transform] duration-500 [transition-timing-function:var(--ease-spring)] md:h-auto md:flex-1 md:rounded-none md:hover:flex-[1.9]"
                style={{ background: sw.hex, color: fg }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {isPrimary && <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: fg, color: sw.hex }}>Principal</span>}
                    {isSoft && <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: fg, color: sw.hex }}>Apoio</span>}
                  </div>
                  <div className="flex gap-1 opacity-100 transition md:pointer-events-none md:opacity-0 md:group-hover:pointer-events-auto md:group-hover:opacity-100">
                    <SwatchAction fg={fg} bg={sw.hex} title="Usar como cor principal" active={isPrimary} onClick={() => setB({ primary: sw.hex })}><Star size={13} /></SwatchAction>
                    <SwatchAction fg={fg} bg={sw.hex} title="Usar como cor de apoio" active={isSoft} onClick={() => setB({ soft: sw.hex })}><CircleDot size={13} /></SwatchAction>
                    <label className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition hover:scale-110" style={{ background: fg + "22" }} title="Trocar a cor">
                      <Pipette size={13} />
                      <input type="color" value={sw.hex} className="sr-only" onChange={(e) => update({ hex: e.target.value.toUpperCase() })} />
                    </label>
                    <SwatchAction fg={fg} bg={sw.hex} title="Remover cor" onClick={() => setB({ palette: d.brand.palette.filter((_, k) => k !== i) })}><Trash2 size={13} /></SwatchAction>
                  </div>
                </div>
                <div className="min-w-0">
                  <input
                    size={1}
                    className="w-full min-w-0 truncate bg-transparent text-[15px] font-semibold outline-none placeholder:opacity-50"
                    style={{ color: fg }}
                    value={sw.name}
                    onChange={(e) => update({ name: e.target.value })}
                    aria-label="Nome da cor"
                  />
                  <button onClick={() => copy(sw.hex)} className="tabular mt-0.5 flex items-center gap-1.5 text-xs font-medium opacity-75 transition hover:opacity-100" title="Copiar código">
                    {sw.hex.toUpperCase()}
                    {copied === sw.hex ? <Check size={12} /> : <Copy size={11} className="opacity-0 transition group-hover:opacity-100" />}
                  </button>
                </div>
              </div>
            );
          })}
          <button
            onClick={() => setB({ palette: [...d.brand.palette, { name: "Nova cor", hex: "#C7C7CC" }] })}
            className="flex h-14 shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 text-sm text-muted transition hover:border-brand hover:text-brand md:h-auto md:w-16 md:rounded-none md:border-0 md:border-l md:bg-white/60"
            aria-label="Adicionar cor"
          >
            <Plus size={18} /> <span className="md:hidden">Adicionar cor</span>
          </button>
        </div>
        <p className="mt-5 text-xs text-muted">A cor principal tinge a interface deste cliente e o link de aprovação.</p>
      </section>

      {/* logos */}
      <section style={rise(2)} className="rise panel p-6 lg:col-span-7">
        <h2 className="font-display text-lg font-semibold">Logos e variações</h2>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {d.brand.logos.map((src) => (
            <div key={src} className="group relative aspect-square overflow-hidden rounded-xl ring-1 ring-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 p-1.5 opacity-0 transition group-hover:opacity-100 max-md:opacity-100">
                <button onClick={() => setAvatar(src)} className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-medium">usar como foto</button>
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
      <section style={rise(3)} className="rise panel p-6 lg:col-span-5">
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
      <section style={rise(4)} className="rise panel p-6 lg:col-span-6">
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
      <section style={rise(5)} className="rise panel p-6 lg:col-span-6">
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

      <ManualModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onApply={async (pick, useAvatar) => {
          const urls = await Promise.all(pick.logos.map((l) => store.uploadImage(new File([l.blob], "logo.png", { type: "image/png" }))));
          const avatarAt = pick.logos.findIndex((l) => l.transparent);
          setD((x) => ({
            ...x,
            avatar_url: useAvatar && urls.length ? urls[Math.max(0, avatarAt)] : x.avatar_url,
            brand: {
              ...x.brand,
              ...(pick.palette.length ? { palette: pick.palette, primary: pick.primary, soft: pick.soft } : {}),
              ...(pick.fonts.length ? { fonts: pick.fonts } : {}),
              ...(pick.voice ? { voice: pick.voice } : {}),
              logos: [...x.brand.logos, ...urls.filter((u) => !x.brand.logos.includes(u))],
            },
          }));
          setManualOpen(false);
          toast("Manual aplicado. Confira e toque em Salvar marca.");
        }}
      />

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

function SwatchAction({ fg, bg, title, active, onClick, children }: { fg: string; bg: string; title: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className="flex h-7 w-7 items-center justify-center rounded-full transition hover:scale-110 active:scale-95"
      style={active ? { background: fg, color: bg } : { background: fg + "22", color: fg }}
    >
      {children}
    </button>
  );
}

/** Importação do manual de marca para um cliente que já existe. */
function ManualModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (pick: ManualPick, useAvatar: boolean) => Promise<void>;
}) {
  const [pick, setPick] = useState<ManualPick | null>(null);
  const [useAvatar, setUseAvatar] = useState(true);
  const [busy, setBusy] = useState(false);
  const found = !!pick && (pick.palette.length > 0 || pick.fonts.length > 0 || pick.logos.length > 0 || !!pick.voice);

  return (
    <Modal open={open} onClose={onClose} className="max-w-xl">
      {open && (
        <div className="p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold">Importar manual de marca</h2>
          <p className="mt-1 text-sm text-muted">O que vier do manual substitui a paleta, as fontes e o tom de voz atuais. Os logos escolhidos são somados aos que já existem.</p>
          <div className="mt-6">
            <BrandManualImport onChange={setPick} />
          </div>
          {pick && pick.logos.length > 0 && (
            <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" checked={useAvatar} onChange={(e) => setUseAvatar(e.target.checked)} className="accent-[var(--brand)]" />
              Usar o logo como foto do perfil
            </label>
          )}
          <div className="mt-8 flex justify-end gap-2">
            <button type="button" className="btn-quiet" onClick={onClose}>Cancelar</button>
            <button
              className="btn-ink"
              disabled={!found || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onApply(pick!, useAvatar);
                } catch (e) {
                  alert("Não foi possível aplicar: " + (e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Aplicando…" : "Aplicar ao kit"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
