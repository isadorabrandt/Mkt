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
        : await auth.signUp({ email, password });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (data.session) router.replace("/");
    else setMsg("Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.");
  }

  return (
    <main className="stripes flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-paper p-8 shadow-xl">
        <h1 className="font-display text-3xl text-plum-800">Planner de Conteúdo</h1>
        <p className="mt-1 text-sm text-plum-700/70">
          {mode === "entrar" ? "Entre para gerenciar seus clientes." : "Crie seu acesso de agência."}
        </p>
        <div className="mt-6 space-y-3">
          <div>
            <label className="label">E-mail</label>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">Senha</label>
            <input className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </div>
        {msg && <p className="mt-4 rounded-xl bg-plum-50 p-3 text-sm text-plum-800">{msg}</p>}
        <button className="btn-primary mt-6 w-full" disabled={busy}>
          {busy ? "Aguarde…" : mode === "entrar" ? "Entrar" : "Criar conta"}
        </button>
        <button
          type="button"
          className="btn-ghost mt-2 w-full"
          onClick={() => setMode(mode === "entrar" ? "criar" : "entrar")}
        >
          {mode === "entrar" ? "Ainda não tenho conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}
