"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Mail } from "lucide-react";
import { store, supabase } from "@/lib/store";
import type { InviteInfo } from "@/lib/types";
import AuthLayout, { PasswordField } from "@/components/AuthLayout";
import { Avatar, Segmented, Spinner } from "@/components/ui";
import { authMessage } from "@/lib/authMessage";

/** Convite: o cliente cria o acesso dele (ou usa uma conta que já tem). */
export default function InvitePage() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [info, setInfo] = useState<InviteInfo | null | undefined>(undefined);
  const [mode, setMode] = useState<"criar" | "entrar">("criar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ kind: "erro" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    store.inviteInfo(code).then(setInfo).catch(() => setInfo(null));
  }, [code]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const auth = supabase().auth;
    try {
      if (mode === "criar") {
        const { data, error } = await auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/cliente`, data: { invite: code } },
        });
        if (error) throw error;
        if (!data.session) {
          setMsg({ kind: "ok", text: "Acesso criado! Confirme pelo link enviado ao seu e-mail para entrar." });
          return;
        }
      } else {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
        await store.acceptInvite(code);
      }
      router.replace("/cliente");
    } catch (err) {
      setMsg({ kind: "erro", text: authMessage((err as Error).message) });
    } finally {
      setBusy(false);
    }
  }

  if (info === undefined) return <Spinner />;
  if (info === null)
    return (
      <AuthLayout headline="Convite indisponível" sub="Este link já foi usado ou expirou.">
        <h1 className="font-display text-[34px] leading-tight">Este convite não vale mais</h1>
        <p className="mt-2 text-muted">Convites valem por 14 dias e só para uma conta. Peça um novo link para a sua agência.</p>
        <button className="btn-ink mt-8" onClick={() => router.push("/login?como=cliente")}>Já tenho acesso</button>
      </AuthLayout>
    );

  const accent = { primary: info.primary ?? "#3a2d4b", soft: info.soft ?? "#e8dff2" };
  return (
    <AuthLayout accent={accent} headline={`O planejamento de ${info.name} num lugar só.`} sub="Veja como o feed vai ficar, aprove os posts e baixe as artes.">
      <div className="mb-6 flex items-center gap-3">
        <Avatar client={{ name: info.name, avatar_url: info.avatar_url }} size={52} ring />
        <div>
          <p className="text-sm text-muted">Convite para acompanhar</p>
          <p className="font-display text-xl">{info.name}</p>
        </div>
      </div>
      <Segmented<"criar" | "entrar">
        value={mode}
        onChange={(v) => {
          setMode(v);
          setMsg(null);
        }}
        options={[{ value: "criar", label: "Criar meu acesso" }, { value: "entrar", label: "Já tenho conta" }]}
      />
      <form onSubmit={submit} className="mt-7 space-y-4">
        <div>
          <label className="field-label" htmlFor="email">E-mail</label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input id="email" className="field !py-2.5 pl-9" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="senha">{mode === "criar" ? "Crie uma senha" : "Senha"}</label>
          <PasswordField value={password} onChange={setPassword} autoComplete={mode === "criar" ? "new-password" : "current-password"} />
        </div>
        <AnimatePresence>
          {msg && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`overflow-hidden rounded-2xl px-4 py-3 text-sm ${msg.kind === "ok" ? "bg-ios-green/12 text-[#1d7a3a]" : "bg-ios-red/10 text-[#b0123a]"}`}
            >
              {msg.text}
            </motion.p>
          )}
        </AnimatePresence>
        <button className="btn-brand w-full !py-3 text-[15px]" disabled={busy}>
          {busy ? "Aguarde…" : mode === "criar" ? "Criar acesso e entrar" : "Entrar e aceitar convite"}
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-muted">Este acesso é só de visualização e aprovação. Você não consegue editar nem ver outras marcas.</p>
    </AuthLayout>
  );
}
