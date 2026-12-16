"use client";

import { useEffect, useRef, useState } from "react";
import { Check, FileText, RotateCcw, Star, X } from "lucide-react";
import { readBrandManual, pickBrandColors, type BrandManual, type ManualLogo } from "@/lib/brandPdf";
import { readableOn } from "@/lib/colors";
import type { Swatch } from "@/lib/types";

/** o que foi escolhido do manual para entrar no kit de marca */
export interface ManualPick {
  palette: Swatch[];
  primary: string;
  soft: string;
  fonts: { role: string; name: string }[];
  voice: string;
  logos: ManualLogo[];
}

/** Envio do manual de marca (PDF) com revisão do que foi encontrado. */
export default function BrandManualImport({ onChange }: { onChange: (pick: ManualPick | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [error, setError] = useState("");
  const [manual, setManual] = useState<BrandManual | null>(null);
  const [palette, setPalette] = useState<Swatch[]>([]);
  const [primary, setPrimary] = useState("");
  const [fonts, setFonts] = useState<ManualPick["fonts"]>([]);
  const [useVoice, setUseVoice] = useState(true);
  const [logoIds, setLogoIds] = useState<Set<string>>(new Set());

  async function load(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setError("");
    setManual(null);
    setProgress([0, 0]);
    try {
      const m = await readBrandManual(f, (d, t) => setProgress([d, t]));
      setManual(m);
      setPalette(m.palette);
      setPrimary(pickBrandColors(m.palette).primary);
      setFonts(m.fonts);
      setUseVoice(!!m.voice);
      setLogoIds(new Set(m.logos.filter((l) => l.transparent).map((l) => l.id)));
    } catch (e) {
      setError("Não consegui ler este PDF: " + (e as Error).message);
    } finally {
      setProgress(null);
    }
  }

  function reset() {
    setFile(null);
    setManual(null);
    setError("");
    onChange(null);
  }

  useEffect(() => {
    if (!manual) return;
    const { primary: main, soft } = pickBrandColors(palette, primary);
    onChange({
      palette,
      primary: main,
      soft,
      fonts,
      voice: useVoice ? manual.voice : "",
      logos: manual.logos.filter((l) => logoIds.has(l.id)).sort((a, b) => Number(b.transparent) - Number(a.transparent)),
    });
  }, [manual, palette, primary, fonts, useVoice, logoIds, onChange]);

  if (!file)
    return (
      <div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            load(e.dataTransfer.files[0]);
          }}
          className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-ink/20 bg-surface px-4 py-3.5 text-left transition hover:border-brand"
        >
          <FileText size={20} className="shrink-0 text-brand" />
          <span className="min-w-0">
            <span className="block text-sm font-medium">Importar manual de marca (PDF)</span>
            <span className="block text-xs text-muted">Puxa as fontes, a paleta de cores, os logos e o tom de voz. Opcional.</span>
          </span>
        </button>
        <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
      </div>
    );

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2">
        <FileText size={16} className="shrink-0 text-brand" />
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{file.name}</p>
        <button type="button" onClick={reset} className="btn-quiet !px-2 !py-1 text-xs"><RotateCcw size={13} /> Trocar</button>
      </div>

      {progress && (
        <div className="mt-3">
          <p className="text-xs text-muted">Lendo o manual… {progress[1] ? `página ${progress[0]} de ${progress[1]}` : ""}</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-fill">
            <div className="h-full bg-brand transition-all" style={{ width: progress[1] ? `${(progress[0] / progress[1]) * 100}%` : "8%" }} />
          </div>
        </div>
      )}
      {error && <p className="mt-3 rounded-xl bg-ios-red/10 px-3 py-2 text-xs text-[#b0123a]">{error}</p>}

      {manual && (
        <div className="mt-4 space-y-4">
          <div>
            <p className="field-label">
              Paleta {manual.paletteFrom === "amostras" && <span className="font-normal">(tirada das amostras de cor; o manual não traz os códigos)</span>}
            </p>
            {palette.length ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {palette.map((s) => (
                    <div key={s.hex} className="group relative">
                      <button
                        type="button"
                        onClick={() => setPrimary(s.hex)}
                        title={`${s.name} · ${s.hex} — toque para usar como cor principal`}
                        className={`flex h-14 w-16 flex-col items-start justify-end rounded-xl p-1.5 text-left ring-1 ring-black/10 transition ${primary === s.hex ? "ring-2 ring-offset-2 ring-offset-surface" : ""}`}
                        style={{ background: s.hex, color: readableOn(s.hex), ["--tw-ring-color" as string]: primary === s.hex ? s.hex : undefined }}
                      >
                        {primary === s.hex && <Star size={11} className="absolute left-1.5 top-1.5" fill="currentColor" />}
                        <span className="w-full truncate text-[10px] font-semibold leading-tight">{s.name}</span>
                        <span className="text-[9px] opacity-80">{s.hex}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPalette(palette.filter((x) => x.hex !== s.hex))}
                        className="absolute -right-1.5 -top-1.5 hidden rounded-full bg-white p-0.5 shadow ring-1 ring-line group-hover:block max-md:block"
                        aria-label={`Tirar ${s.name}`}
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-muted">A estrela marca a cor principal, que tinge a interface. Toque em outra cor para trocar.</p>
              </>
            ) : (
              <p className="text-xs text-muted">Nenhuma cor encontrada. Você escolhe a cor abaixo e completa a paleta no kit de marca.</p>
            )}
          </div>

          <div>
            <p className="field-label">Fontes</p>
            {fonts.length ? (
              <div className="flex flex-wrap gap-1.5">
                {fonts.map((f, i) => (
                  <span key={f.name} className="chip border border-line bg-white">
                    <span className="text-muted">{f.role}:</span> {f.name}
                    <button type="button" onClick={() => setFonts(fonts.filter((_, k) => k !== i))} aria-label={`Tirar ${f.name}`}><X size={11} /></button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">Nenhuma fonte encontrada (o texto pode ter sido convertido em curvas no PDF).</p>
            )}
          </div>

          {manual.logos.length > 0 && (
            <div>
              <p className="field-label">Logos <span className="font-normal">(toque para escolher)</span></p>
              <div className="flex flex-wrap gap-2">
                {manual.logos.map((l) => {
                  const on = logoIds.has(l.id);
                  return (
                    <button
                      type="button"
                      key={l.id}
                      onClick={() => setLogoIds((s) => { const n = new Set(s); if (on) n.delete(l.id); else n.add(l.id); return n; })}
                      className={`relative h-16 w-16 overflow-hidden rounded-xl bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:12px_12px] ring-1 transition ${on ? "ring-2 ring-brand" : "ring-line opacity-60"}`}
                      aria-pressed={on}
                      aria-label={`Logo da página ${l.page}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={l.url} alt="" className="h-full w-full object-contain p-1" />
                      {on && <span className="absolute right-1 top-1 rounded-full bg-brand p-0.5 text-white"><Check size={10} strokeWidth={3} /></span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {manual.voice && (
            <label className="flex cursor-pointer gap-2.5">
              <input type="checkbox" checked={useVoice} onChange={(e) => setUseVoice(e.target.checked)} className="mt-0.5 accent-[var(--brand)]" />
              <span className="min-w-0">
                <span className="block text-xs font-medium">Tom de voz</span>
                <span className="line-clamp-3 text-xs text-muted">{manual.voice}</span>
              </span>
            </label>
          )}
        </div>
      )}
    </div>
  );
}
