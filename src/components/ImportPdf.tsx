"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { CalendarDays, FileUp, Lightbulb, Link2, RotateCcw, Scissors, X } from "lucide-react";
import { useWorkspace, byDate } from "@/lib/workspace";
import { store } from "@/lib/store";
import { readPdf, titleFromText, type PdfPage } from "@/lib/pdf";
import type { PostInput, PostStatus } from "@/lib/types";
import { addDays, fromISO, todayISO } from "@/lib/dates";
import { Segmented, Sheet, Switch } from "./ui";

export default function ImportPdf() {
  const { importing, setImporting } = useWorkspace();
  return (
    <Sheet open={!!importing} onClose={() => setImporting(false)} width={1240}>
      {importing && <Importer initialFile={importing instanceof File ? importing : undefined} onClose={() => setImporting(false)} />}
    </Sheet>
  );
}

type Phase = "escolher" | "lendo" | "pronto" | "salvando";

function Importer({ initialFile, onClose }: { initialFile?: File; onClose: () => void }) {
  const { client, posts, addPosts, toast, setView } = useWorkspace();
  const [phase, setPhase] = useState<Phase>("escolher");
  const [fileName, setFileName] = useState("");
  const [pages, setPages] = useState<PdfPage[]>([]);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [joinNext, setJoinNext] = useState<boolean[]>([]);
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [dropping, setDropping] = useState(false);
  const signal = useRef({ cancelled: false });
  const inputRef = useRef<HTMLInputElement>(null);

  // configurações
  const lastDate = [...posts].filter((p) => p.date).sort(byDate).at(-1)?.date;
  const [dest, setDest] = useState<"agendar" | "ideias">("agendar");
  const [start, setStart] = useState(addDays(lastDate && lastDate >= todayISO() ? lastDate : todayISO(), 1));
  const [every, setEvery] = useState(2);
  const [time, setTime] = useState("18:00");
  const [skipSunday, setSkipSunday] = useState(true);
  const [status, setStatus] = useState<PostStatus>("rascunho");
  const [pillar, setPillar] = useState<string | null>(null);
  const [useText, setUseText] = useState(false);
  const [saved, setSaved] = useState(0);

  useEffect(() => () => {
    signal.current.cancelled = true;
  }, []);

  // PDF solto no editor de post: já começa a ler
  useEffect(() => {
    if (initialFile) load(initialFile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFile]);

  async function load(file?: File) {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast("Escolha um arquivo PDF");
      return;
    }
    const sig = { cancelled: false };
    signal.current = sig;
    setFileName(file.name);
    setPhase("lendo");
    setPages([]);
    try {
      const all = await readPdf(file, (done, total) => setProgress({ done, total }), sig, (p) => { if (!sig.cancelled) setPages((list) => [...list, p]); });
      if (sig.cancelled) return;
      setJoinNext(all.map(() => false));
      setPhase("pronto");
    } catch (e) {
      toast("Não foi possível ler o PDF: " + (e as Error).message);
      setPhase("escolher");
    }
  }

  // agrupa as páginas incluídas em posts
  const groups = useMemo(() => {
    const out: PdfPage[][] = [];
    let prev = -2;
    for (const p of pages) {
      if (skip.has(p.index)) {
        prev = -2;
        continue;
      }
      if (prev === p.index - 1 && joinNext[prev] && out.length) out[out.length - 1].push(p);
      else out.push([p]);
      prev = p.index;
    }
    return out;
  }, [pages, skip, joinNext]);

  const dates = useMemo(() => {
    const list: string[] = [];
    let d = start;
    for (let i = 0; i < groups.length; i++) {
      if (skipSunday) while (fromISO(d).getDay() === 0) d = addDays(d, 1);
      list.push(d);
      d = addDays(d, every);
    }
    return list;
  }, [groups.length, start, every, skipSunday]);

  const setJoin = (i: number, v: boolean) => setJoinNext((j) => j.map((x, k) => (k === i ? v : x)));
  const groupEvery = (n: number) => setJoinNext(pages.map((_, i) => n > 1 && (i + 1) % n !== 0));
  const toggleSkip = (i: number) =>
    setSkip((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  async function create() {
    setPhase("salvando");
    setSaved(0);
    try {
      const inputs: PostInput[] = [];
      let done = 0;
      for (let g = 0; g < groups.length; g++) {
        const group = groups[g];
        const media: string[] = [];
        for (const p of group) {
          media.push(await store.uploadBlob(p.blob));
          setSaved(++done);
        }
        const text = group.map((p) => p.text).filter(Boolean).join("\n\n");
        inputs.push({
          client_id: client.id,
          date: dest === "agendar" ? dates[g] : null,
          time: dest === "agendar" ? time : null,
          format: group.length > 1 ? "carrossel" : "feed",
          media,
          title: titleFromText(group[0].text, `${fileName.replace(/\.pdf$/i, "")} · ${g + 1}`),
          caption: useText ? text : "",
          first_comment: "",
          pillar,
          status,
          notes: `Importado de ${fileName} (página${group.length > 1 ? "s" : ""} ${group.map((p) => p.index + 1).join(", ")})`,
          comments: [],
        });
      }
      await addPosts(inputs);
      toast(`${inputs.length} posts criados a partir do PDF`);
      setView(dest === "agendar" ? "calendario" : "ideias");
      onClose();
    } catch (e) {
      toast("Erro ao salvar: " + (e as Error).message);
      setPhase("pronto");
    }
  }

  const totalPages = groups.reduce((a, g) => a + g.length, 0);
  const carousels = groups.filter((g) => g.length > 1).length;
  const fmt = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line bg-surface px-5 py-3">
        <FileUp size={20} className="text-brand" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold leading-tight">Importar posts de um PDF</h2>
          <p className="truncate text-xs text-muted">{fileName || `Cada página vira uma arte de ${client.name}. Depois você junta as que formam um carrossel.`}</p>
        </div>
        <button className="btn-quiet !px-2.5" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
      </div>

      {phase === "escolher" && (
        <div className="flex flex-1 items-center justify-center p-6">
          <label
            onDragOver={(e) => { e.preventDefault(); setDropping(true); }}
            onDragLeave={() => setDropping(false)}
            onDrop={(e) => { e.preventDefault(); setDropping(false); load(e.dataTransfer.files[0]); }}
            className={`group flex w-full max-w-xl cursor-pointer flex-col items-center gap-4 rounded-[28px] border-2 border-dashed p-12 text-center transition duration-300 ${dropping ? "scale-[1.02] border-brand bg-brand-soft" : "border-ink/15 bg-white/70 hover:border-brand/50 hover:bg-white"}`}
          >
            <span className="flex items-end gap-1.5">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="rounded-lg bg-white shadow-[0_4px_10px_-4px_rgba(0,0,0,.2),0_0_0_.5px_rgba(0,0,0,.08)] transition duration-500 [transition-timing-function:var(--ease-spring)] group-hover:-translate-y-2" style={{ width: 36, height: 45, transform: `rotate(${(i - 1.5) * 8}deg)`, transitionDelay: `${i * 40}ms` }} />
              ))}
            </span>
            <span className="font-display text-2xl font-semibold">Solte o PDF aqui</span>
            <span className="max-w-sm text-sm text-muted">
              Exporte os posts do Canva em PDF (Compartilhar → Baixar → PDF). O arquivo é lido aqui no seu navegador; só as artes que você confirmar são salvas.
            </span>
            <span className="btn-brand">Escolher arquivo</span>
            <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
          </label>
        </div>
      )}

      {(phase === "lendo" || phase === "pronto" || phase === "salvando") && (
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_340px] lg:overflow-hidden">
          {/* páginas */}
          <div className="p-5 lg:overflow-y-auto lg:p-6">
            {phase === "lendo" ? (
              <div className="mb-5">
                <p className="text-sm font-medium">Lendo página {progress.done} de {progress.total || "…"}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-hush">
                  <motion.div className="h-full rounded-full bg-brand" animate={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 3}%` }} />
                </div>
              </div>
            ) : (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <p className="mr-auto text-sm text-muted">
                  Toque em <Link2 size={13} className="inline" /> entre dois posts para juntar num carrossel, ou em <Scissors size={13} className="inline" /> para separar.
                </p>
                <button className="chip border border-line bg-surface hover:border-brand" onClick={() => groupEvery(1)}>Uma página por post</button>
                {[2, 3, 4, 5].map((n) => (
                  <button key={n} className="chip border border-line bg-surface hover:border-brand" onClick={() => groupEvery(n)}>Juntar de {n} em {n}</button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-start gap-x-1 gap-y-5">
              {(phase === "lendo" ? pages.map((p) => [p]) : groups).map((group, g) => {
                const last = group[group.length - 1];
                const next = groups[g + 1];
                const canJoin = phase !== "lendo" && next && next[0].index === last.index + 1;
                return (
                  <div key={group[0].index} className="flex items-start">
                    <div className={`rounded-[18px] p-2 transition duration-300 [transition-timing-function:var(--ease-spring)] hover:-translate-y-0.5 ${group.length > 1 ? "bg-brand-soft shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-brand)_25%,transparent)]" : "bg-surface shadow-[0_0_0_.5px_rgba(0,0,0,.07),0_2px_6px_-2px_rgba(0,0,0,.06)]"}`}>
                      <div className="flex items-center">
                        {group.map((p, k) => (
                          <div key={p.index} className="flex items-center">
                            <figure className="group relative w-[92px]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={p.url} alt={`Página ${p.index + 1}`} className="aspect-[4/5] w-full rounded-lg bg-hush object-cover" />
                              <span className="tabular absolute left-1 top-1 rounded-full bg-black/60 px-1.5 text-[10px] text-white">{p.index + 1}</span>
                              {phase === "pronto" && (
                                <button onClick={() => toggleSkip(p.index)} className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 opacity-0 shadow transition group-hover:opacity-100 max-md:opacity-100" title="Não importar esta página" aria-label={`Pular página ${p.index + 1}`}>
                                  <X size={12} />
                                </button>
                              )}
                            </figure>
                            {k < group.length - 1 && phase === "pronto" && (
                              <button onClick={() => setJoin(p.index, false)} className="mx-0.5 rounded-full p-1 text-brand hover:bg-white" title="Separar" aria-label="Separar em dois posts">
                                <Scissors size={13} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      {phase !== "lendo" && (
                        <p className="mt-1.5 flex items-center justify-between gap-2 px-0.5 text-[11px]">
                          <span className="font-medium">{group.length > 1 ? `Carrossel · ${group.length}` : "Post"}</span>
                          <span className="text-muted">{dest === "agendar" ? fmt(dates[g]) : "ideia"}</span>
                        </p>
                      )}
                    </div>
                    {canJoin ? (
                      <button onClick={() => setJoin(last.index, true)} className="mx-0.5 mt-[52px] rounded-full p-1 text-muted transition hover:bg-brand-soft hover:text-brand" title="Juntar com o próximo" aria-label="Juntar com o próximo post">
                        <Link2 size={14} />
                      </button>
                    ) : (
                      <span className="w-2" />
                    )}
                  </div>
                );
              })}
            </div>

            {skip.size > 0 && (
              <div className="mt-8">
                <p className="mb-2 text-sm font-medium">Páginas que não serão importadas</p>
                <div className="flex flex-wrap gap-2">
                  {pages.filter((p) => skip.has(p.index)).map((p) => (
                    <button key={p.index} onClick={() => toggleSkip(p.index)} className="group relative w-16" title="Trazer de volta">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt="" className="aspect-[4/5] w-full rounded-md object-cover opacity-40 grayscale" />
                      <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100"><RotateCcw size={16} /></span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* configurações */}
          <aside className="space-y-5 border-t border-line bg-surface p-5 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <div>
              <span className="field-label">Onde colocar</span>
              <Segmented<"agendar" | "ideias">
                value={dest}
                onChange={setDest}
                options={[{ value: "agendar", label: <><CalendarDays size={14} /> No calendário</> }, { value: "ideias", label: <><Lightbulb size={14} /> Nas ideias</> }]}
              />
            </div>
            {dest === "agendar" && (
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2">
                  <span className="field-label">Primeiro post em</span>
                  <input type="date" className="field" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
                </label>
                <label>
                  <span className="field-label">Um post a cada</span>
                  <select className="field" value={every} onChange={(e) => setEvery(+e.target.value)}>
                    {[1, 2, 3, 4, 5, 7].map((n) => <option key={n} value={n}>{n === 1 ? "1 dia" : `${n} dias`}</option>)}
                  </select>
                </label>
                <label>
                  <span className="field-label">Horário</span>
                  <input type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
                </label>
                <div className="col-span-2 flex items-center justify-between gap-3 rounded-2xl bg-fill/60 px-3 py-2 text-sm">
                  Não postar aos domingos
                  <Switch checked={skipSunday} onChange={setSkipSunday} label="Não postar aos domingos" />
                </div>
              </div>
            )}
            <div>
              <span className="field-label">Etapa</span>
              <Segmented<PostStatus> size="sm" value={status} onChange={setStatus} options={[{ value: "rascunho", label: "Rascunho" }, { value: "aprovacao", label: "Em aprovação" }]} />
            </div>
            <div>
              <span className="field-label">Pilar (opcional)</span>
              <div className="flex flex-wrap gap-1.5">
                {client.brand.pillars.map((p) => (
                  <button key={p.id} onClick={() => setPillar(pillar === p.id ? null : p.id)} className={`chip border ${pillar === p.id ? "border-ink/30 bg-surface shadow-sm" : "border-transparent bg-ink/[.04] text-muted"}`}>
                    <span className="nail h-2.5 w-2.5" style={{ background: p.color }} />{p.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-fill/60 px-3 py-2.5 text-sm">
              <span>Usar o texto das artes como rascunho da legenda<span className="block text-xs text-muted">Útil para não começar do zero. Revise antes de enviar.</span></span>
              <Switch checked={useText} onChange={setUseText} label="Usar o texto das artes como legenda" />
            </div>

            <div className="rounded-2xl bg-hush p-4">
              {phase === "lendo" ? (
                <p className="text-sm text-muted">Aguarde a leitura terminar…</p>
              ) : (
                <>
                  <p className="font-display text-3xl font-semibold leading-none">{groups.length} posts</p>
                  <p className="mt-1.5 text-sm text-muted">
                    {totalPages} artes{carousels > 0 && `, ${carousels} ${carousels === 1 ? "carrossel" : "carrosséis"}`}
                    {dest === "agendar" && groups.length > 0 && <> · de {fmt(dates[0])} a {fmt(dates[dates.length - 1])}</>}
                  </p>
                </>
              )}
              {phase === "salvando" && (
                <div className="mt-3">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white">
                    <div className="h-full bg-brand transition-all" style={{ width: `${(saved / Math.max(1, totalPages)) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">Salvando arte {saved} de {totalPages}</p>
                </div>
              )}
              <button className="btn-brand mt-4 w-full" disabled={phase !== "pronto" || groups.length === 0} onClick={create}>
                {phase === "salvando" ? "Criando…" : `Criar ${groups.length} posts`}
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
