"use client";

import { useRef, useState } from "react";
import { store } from "@/lib/store";
import type { Client } from "@/lib/types";
import { Avatar, Modal } from "./ui";

export default function ClientForm({
  open,
  client,
  onClose,
  onSaved,
  onDeleted,
}: {
  open: boolean;
  client?: Client | null;
  onClose: () => void;
  onSaved: (c: Client) => void;
  onDeleted?: () => void;
}) {
  const [name, setName] = useState(client?.name ?? "");
  const [handle, setHandle] = useState(client?.handle ?? "");
  const [bio, setBio] = useState(client?.bio ?? "");
  const [followers, setFollowers] = useState(client?.followers ?? 0);
  const [following, setFollowing] = useState(client?.following ?? 0);
  const [avatar, setAvatar] = useState<string | null>(client?.avatar_url ?? null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pickAvatar(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      setAvatar(await store.uploadImage(f));
    } finally {
      setBusy(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const data = {
      name: name.trim(),
      handle: handle.trim().replace(/^@/, ""),
      bio,
      followers: Number(followers) || 0,
      following: Number(following) || 0,
      avatar_url: avatar,
    };
    try {
      if (client) {
        await store.updateClient(client.id, data);
        onSaved({ ...client, ...data });
      } else {
        onSaved(await store.createClient(data));
      }
    } catch (err) {
      alert("Não foi possível salvar: " + (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!client || !confirm(`Excluir "${client.name}" e todos os posts dele? Isso não pode ser desfeito.`)) return;
    await store.deleteClient(client.id);
    onDeleted?.();
  }

  return (
    <Modal open={open} onClose={onClose}>
      <form onSubmit={save} className="p-6 sm:p-8">
        <h2 className="font-display text-2xl text-plum-800">{client ? "Editar cliente" : "Novo cliente"}</h2>
        <p className="mt-1 text-sm text-plum-700/70">Esses dados aparecem no topo da prévia do perfil.</p>

        <div className="mt-6 flex items-center gap-4">
          <button type="button" onClick={() => fileRef.current?.click()} title="Trocar foto de perfil">
            <Avatar client={{ name: name || "?", avatar_url: avatar }} size={72} ring />
          </button>
          <div className="text-sm">
            <button type="button" className="btn-outline" onClick={() => fileRef.current?.click()}>
              {avatar ? "Trocar foto" : "Enviar foto de perfil"}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickAvatar(e.target.files?.[0])} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label className="label">Nome da marca</label>
            <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Café Aurora" />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="label">@ do Instagram</label>
            <input className="input" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="cafeaurora" />
          </div>
          <div className="col-span-2">
            <label className="label">Bio</label>
            <textarea className="input min-h-20" value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          <div>
            <label className="label">Seguidores</label>
            <input className="input" type="number" min={0} value={followers} onChange={(e) => setFollowers(+e.target.value)} />
          </div>
          <div>
            <label className="label">Seguindo</label>
            <input className="input" type="number" min={0} value={following} onChange={(e) => setFollowing(+e.target.value)} />
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between gap-2">
          {client ? (
            <button type="button" onClick={remove} className="btn-ghost text-rose-700 hover:bg-rose-50">
              Excluir cliente
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn-primary" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
