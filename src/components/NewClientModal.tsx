"use client";

import { useState } from "react";
import { store } from "@/lib/store";
import { emptyBrand, type Client } from "@/lib/types";
import { Modal, NailSwatch } from "./ui";
import BrandManualImport, { type ManualPick } from "./BrandManualImport";

const PRESETS: [string, string][] = [
  ["#3A2D4B", "#E8DFF2"],
  ["#B3264A", "#F8E1E6"],
  ["#1E5E4E", "#DDEFE8"],
  ["#C8743F", "#F7E6D9"],
  ["#23416E", "#DFE7F4"],
  ["#1F1B26", "#ECEAEF"],
];

export default function NewClientModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (c: Client) => void;
}) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [color, setColor] = useState(PRESETS[0]);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<ManualPick | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      // logos do manual vão para o armazenamento antes de criar a cliente
      const logos = pick ? await Promise.all(pick.logos.map((l) => store.uploadImage(new File([l.blob], "logo.png", { type: "image/png" })))) : [];
      const base = emptyBrand();
      const colors = pick?.palette.length
        ? { primary: pick.primary, soft: pick.soft, palette: pick.palette }
        : { primary: color[0], soft: color[1], palette: [{ name: "Principal", hex: color[0] }, { name: "Apoio", hex: color[1] }] };
      const brand = { ...base, ...colors, fonts: pick?.fonts ?? [], voice: pick?.voice ?? "", logos };
      const c = await store.createClient({
        name: name.trim(),
        handle: handle.trim().replace(/^@/, ""),
        avatar_url: logos[Math.max(0, pick?.logos.findIndex((l) => l.transparent) ?? 0)] ?? null,
        bio: "",
        link: "",
        followers: 0,
        following: 0,
        brand,
      });
      onCreated(c);
    } catch (err) {
      alert("Não foi possível criar: " + (err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} className={pick ? "max-w-xl" : "max-w-lg"}>
      <form onSubmit={create} className="p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold">Novo cliente</h2>
        <p className="mt-1 text-sm text-muted">Depois você completa a bio, a foto e o kit de marca. Com o manual em PDF, o kit já vem preenchido.</p>
        <div className="mt-6 space-y-4">
          <div>
            <label className="field-label" htmlFor="nc-name">Nome da marca</label>
            <input id="nc-name" className="field" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Sutil Nail Studio" />
          </div>
          <div>
            <label className="field-label" htmlFor="nc-handle">@ do Instagram</label>
            <input id="nc-handle" className="field" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="thaynasutil.nails" />
          </div>
          <BrandManualImport onChange={setPick} />
          {!pick?.palette.length && (
          <div>
            <span className="field-label">Cor principal</span>
            <div className="flex items-end gap-2">
              {PRESETS.map((p) => (
                <button
                  type="button"
                  key={p[0]}
                  onClick={() => setColor(p)}
                  aria-label={`Cor ${p[0]}`}
                  className={`rounded-lg p-1 transition ${color[0] === p[0] ? "bg-ink/10 -translate-y-1" : "hover:-translate-y-0.5"}`}
                >
                  <NailSwatch color={p[0]} w={22} h={30} />
                </button>
              ))}
              <label className="ml-1 flex cursor-pointer items-center gap-2 text-xs text-muted">
                <input type="color" value={color[0]} onChange={(e) => setColor([e.target.value, color[1]])} className="h-8 w-8 cursor-pointer rounded-lg border border-line" />
                outra
              </label>
            </div>
          </div>
          )}
        </div>
        <div className="mt-8 flex justify-end gap-2">
          <button type="button" className="btn-quiet" onClick={onClose}>Cancelar</button>
          <button className="btn-ink" disabled={busy || !name.trim()}>{busy ? "Criando…" : "Criar cliente"}</button>
        </div>
      </form>
    </Modal>
  );
}
