"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Link2, MessageCircle, Plus, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { store } from "@/lib/store";
import { useWorkspace } from "@/lib/workspace";
import type { ClientAccess } from "@/lib/types";
import { Modal, Switch } from "./ui";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });

/** Contas de acesso do cliente (convites) e link rápido sem login. */
export default function AccessModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { client, updateClient, toast, shareUrl } = useWorkspace();
  const [data, setData] = useState<ClientAccess | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const inviteUrl = (code: string) => `${origin}/convite/${code}`;
  const publicOn = client.public_link !== false;

  const refresh = useCallback(() => {
    store.clientAccess(client.id).then(setData).catch((e) => toast("Erro: " + e.message));
  }, [client.id, toast]);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      window.prompt("Copie o link:", text);
    }
  }

  async function newInvite() {
    setBusy(true);
    try {
      const code = await store.createInvite(client.id);
      await copy(code, inviteUrl(code));
      toast("Convite criado e copiado");
      refresh();
    } catch (e) {
      toast("Erro ao criar convite: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const whatsapp = (code: string) =>
    `https://wa.me/?text=${encodeURIComponent(
      `Oi! Criei seu acesso ao planejamento de conteúdo da ${client.name} 💜\n\nPor este link você cria sua senha, vê como o feed vai ficar, aprova os posts e baixa as artes:\n${inviteUrl(code)}\n\n(O link vale por 14 dias e só para uma conta.)`
    )}`;

  return (
    <Modal open={open} onClose={onClose} className="max-w-xl">
      <div className="p-6 sm:p-8">
        <h2 className="pr-8 font-display text-[28px] leading-tight">Acesso de {client.name}</h2>
        <p className="mt-1 text-sm text-muted">Quem pode ver o planejamento e aprovar os posts desta marca.</p>

        {/* contas */}
        <section className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Contas do cliente</h3>
            <button className="btn-brand !py-1.5 text-xs" onClick={newInvite} disabled={busy}>
              <Plus size={14} /> {busy ? "Criando…" : "Gerar convite"}
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {data?.members.map((m) => (
              <div key={m.user_id} className="flex items-center gap-3 rounded-2xl bg-fill/60 px-3 py-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-muted"><UserRound size={15} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.email}</p>
                  <p className="text-xs text-muted">{m.last_sign_in ? `Último acesso em ${fmtDate(m.last_sign_in)}` : "Ainda não entrou"}</p>
                </div>
                <button
                  className="btn-quiet !p-2 text-muted hover:text-ios-red"
                  title="Remover acesso"
                  aria-label={`Remover acesso de ${m.email}`}
                  onClick={async () => {
                    if (!confirm(`Remover o acesso de ${m.email} a ${client.name}?`)) return;
                    await store.removeMember(client.id, m.user_id);
                    toast("Acesso removido");
                    refresh();
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            {data?.invites.map((i) => (
              <div key={i.code} className="rounded-2xl border border-dashed border-ink/15 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Link2 size={14} className="shrink-0 text-muted" />
                  <p className="min-w-0 flex-1 truncate font-mono text-xs text-muted">{inviteUrl(i.code)}</p>
                  <span className="shrink-0 text-[11px] text-muted">até {fmtDate(i.expires_at)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button className="btn-line !py-1 text-xs" onClick={() => copy(i.code, inviteUrl(i.code))}>
                    {copied === i.code ? <Check size={13} className="text-ios-green" /> : <Copy size={13} />} {copied === i.code ? "Copiado" : "Copiar convite"}
                  </button>
                  <a className="btn-line !py-1 text-xs" href={whatsapp(i.code)} target="_blank" rel="noreferrer">
                    <MessageCircle size={13} /> Enviar no WhatsApp
                  </a>
                  <button
                    className="btn-quiet !py-1 text-xs text-muted hover:text-ios-red"
                    onClick={async () => {
                      await store.revokeInvite(i.code);
                      refresh();
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ))}

            {data && data.members.length === 0 && data.invites.length === 0 && (
              <p className="rounded-2xl bg-fill/60 px-4 py-4 text-sm text-muted">
                Ninguém tem acesso ainda. Gere um convite e envie para o cliente: ele cria a própria senha e passa a ver só esta marca.
              </p>
            )}
          </div>
        </section>

        {/* link rápido */}
        <section className="mt-7 rounded-[20px] bg-fill/60 p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Link rápido, sem login</h3>
              <p className="mt-0.5 text-xs text-muted">Qualquer pessoa com o link vê e aprova os posts liberados. Desligue se preferir exigir conta.</p>
            </div>
            <Switch
              checked={publicOn}
              onChange={(v) => {
                updateClient({ public_link: v });
                toast(v ? "Link rápido ligado" : "Link rápido desligado");
              }}
              label="Link rápido sem login"
            />
          </div>
          {publicOn && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button className="btn-line !py-1 text-xs" onClick={() => copy("public", shareUrl)}>
                {copied === "public" ? <Check size={13} className="text-ios-green" /> : <Copy size={13} />} {copied === "public" ? "Copiado" : "Copiar link"}
              </button>
              <a className="btn-line !py-1 text-xs" href={shareUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Abrir</a>
            </div>
          )}
        </section>

        <p className="mt-6 flex items-start gap-2 text-xs text-muted">
          <ShieldCheck size={15} className="mt-px shrink-0 text-ios-green" />
          Contas de cliente só veem esta marca, sem rascunhos nem anotações internas, e não conseguem editar nada nem criar acesso de equipe.
        </p>
      </div>
    </Modal>
  );
}
