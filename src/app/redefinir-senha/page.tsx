"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isDemo, supabase } from "@/lib/store";
import { homeFor } from "@/lib/useAuth";
import AuthLayout, { PasswordField } from "@/components/AuthLayout";
import { authMessage } from "@/lib/authMessage";

/** Página aberta pelo link de recuperação de senha. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isDemo) return; // sem banco no modo demonstração
    const auth = supabase().auth;
    const { data: sub } = auth.onAuthStateChange((event, session) => {
      if (session || event === "PASSWORD_RECOVERY") setReady(true);
    });
    auth.getSession().then(({ data }) => data.session && setReady(true));
    const t = setTimeout(() => setMsg((m) => m ?? "Abra esta página pelo link do e-mail de recuperação."), 4000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg(authMessage(error.message));
    router.replace(await homeFor());
  }

  return (
    <AuthLayout>
      <h1 className="font-display text-[38px] leading-[1.05]">Nova senha</h1>
      <p className="mt-2 text-[15px] text-muted">Escolha uma senha com pelo menos 6 caracteres.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div>
          <label className="field-label" htmlFor="senha">Nova senha</label>
          <PasswordField value={password} onChange={setPassword} autoComplete="new-password" />
        </div>
        {msg && !ready && <p className="rounded-2xl bg-ios-red/10 px-4 py-3 text-sm text-[#b0123a]">{msg}</p>}
        {msg && ready && <p className="rounded-2xl bg-ios-red/10 px-4 py-3 text-sm text-[#b0123a]">{msg}</p>}
        <button className="btn-brand w-full !py-3 text-[15px]" disabled={busy || !ready}>{busy ? "Salvando…" : "Salvar e entrar"}</button>
      </form>
    </AuthLayout>
  );
}
