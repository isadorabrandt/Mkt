"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isDemo, supabase } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isDemo) router.replace("/");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const auth = supabase().auth;
    const { data, error } =
      mode === "entrar"
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      return setMsg(
        m.includes("invalid login") ? "E-mail ou senha incorretos."
        : m.includes("not confirmed") ? "Falta confirmar o e-mail: abra o link que o Supabase enviou para a sua caixa de entrada."
        : m.includes("already registered") ? "Este e-mail já tem conta. Use “Já tenho conta” para entrar."
        : m.includes("password") ? "A senha precisa ter pelo menos 6 caracteres."
        : m.includes("rate limit") ? "Muitas tentativas seguidas. Espere um minuto e tente de novo."
        : error.message
      );
    }
    if (data.session) router.replace("/");
    else setMsg("Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-surface p-8 shadow-xl">
        <h1 className="font-display text-3xl font-semibold">Estúdio</h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "entrar" ? "Entre para gerenciar seus clientes." : "Crie seu acesso de agência."}
        </p>
        <div className="mt-6 space-y-3">
          <div>
            <label className="field-label">E-mail</label>
            <input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="field-label">Senha</label>
            <input className="field" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </div>
        {msg && <p className="mt-4 rounded-xl bg-hush p-3 text-sm">{msg}</p>}
        <button className="btn-ink mt-6 w-full" disabled={busy}>
          {busy ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Criar conta"}
        </button>
        <button
          type="button"
          className="btn-quiet mt-2 w-full"
          onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")}
        >
          {mode === "entrar" ? "Ainda não tenho conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}
