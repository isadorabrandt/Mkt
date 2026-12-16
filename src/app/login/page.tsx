"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, BookOpen, KeyRound, Mail } from "lucide-react";
import { isDemo, supabase } from "@/lib/store";
import { homeFor } from "@/lib/useAuth";
import AuthLayout, { PasswordField } from "@/components/AuthLayout";
import { Segmented } from "@/components/ui";
import { authMessage } from "@/lib/authMessage";

type Who = "equipe" | "cliente";
type Mode = "entrar" | "ativar" | "esqueci";

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const [who, setWho] = useState<Who>(params.get("como") === "cliente" ? "cliente" : "equipe");
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ kind: "erro" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isDemo) {
      router.replace("/");
      return;
    }
    supabase().auth.getSession().then(async ({ data }) => {
      if (data.session) router.replace(await homeFor());
    });
  }, [router]);

  function go(m: Mode) {
    setMode(m);
    setMsg(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const auth = supabase().auth;
    try {
      if (mode === "esqueci") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/redefinir-senha` });
        if (error) throw error;
        setMsg({ kind: "ok", text: "Se o e-mail tiver conta, você vai receber um link para criar uma nova senha." });
        return;
      }
      if (mode === "ativar") {
        const { data, error } = await auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { admin_code: code.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          setMsg({ kind: "ok", text: "Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre." });
          return;
        }
        const home = await homeFor();
        if (home !== "/") {
          await auth.signOut();
          setMsg({ kind: "erro", text: "Código de ativação inválido ou já usado. A conta foi criada sem acesso de equipe." });
          return;
        }
        router.replace("/");
        return;
      }
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.replace(await homeFor());
    } catch (err) {
      setMsg({ kind: "erro", text: authMessage((err as Error).message) });
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === "esqueci" ? "Recuperar senha" : mode === "ativar" ? "Ativar acesso da equipe" : who === "equipe" ? "Entrar no estúdio" : "Área do cliente";
  const subtitle =
    mode === "esqueci"
      ? "Enviaremos um link para você criar uma nova senha."
      : mode === "ativar"
        ? "Use o código de ativação que você recebeu. Cada código vale para uma única conta."
        : who === "equipe"
          ? "Planeje, organize e envie os posts para aprovação."
          : "Veja o planejamento da sua marca, aprove os posts e baixe as artes.";

  return (
    <AuthLayout>
      {mode === "entrar" ? (
        <div className="mb-7">
          <Segmented<Who>
            value={who}
            onChange={(v) => {
              setWho(v);
              setMsg(null);
            }}
            options={[
              { value: "equipe", label: "Equipe" },
              { value: "cliente", label: "Sou cliente" },
            ]}
          />
        </div>
      ) : (
        <button onClick={() => go("entrar")} className="btn-quiet -ml-3 mb-5 text-sm text-muted">
          <ArrowLeft size={15} /> Voltar para o login
        </button>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={mode + who}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
        >
          <h1 className="font-display text-[38px] leading-[1.05]">{title}</h1>
          <p className="mt-2 text-[15px] text-muted">{subtitle}</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            <div>
              <label className="field-label" htmlFor="email">E-mail</label>
              <div className="relative">
                <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input id="email" className="field !py-2.5 pl-9" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
              </div>
            </div>

            {mode !== "esqueci" && (
              <div>
                <div className="flex items-end justify-between">
                  <label className="field-label" htmlFor="senha">{mode === "ativar" ? "Crie uma senha" : "Senha"}</label>
                  {mode === "entrar" && (
                    <button type="button" onClick={() => go("esqueci")} className="mb-1.5 text-xs font-medium text-brand hover:underline">
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <PasswordField value={password} onChange={setPassword} autoComplete={mode === "ativar" ? "new-password" : "current-password"} />
              </div>
            )}

            {mode === "ativar" && (
              <div>
                <label className="field-label" htmlFor="codigo">Código de ativação</label>
                <div className="relative">
                  <KeyRound size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input id="codigo" className="field !py-2.5 pl-9 font-mono" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="dona-…" autoComplete="off" />
                </div>
              </div>
            )}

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
              {busy ? "Aguarde…" : mode === "esqueci" ? "Enviar link" : mode === "ativar" ? "Ativar e entrar" : "Entrar"}
            </button>
          </form>

          {mode === "entrar" && (
            <p className="mt-6 text-center text-sm text-muted">
              {who === "equipe" ? (
                <>
                  Primeiro acesso da equipe?{" "}
                  <button onClick={() => go("ativar")} className="font-medium text-brand hover:underline">Ativar com código</button>
                </>
              ) : (
                <>Ainda não tem acesso? Abra o link de convite que você recebeu da sua agência.</>
              )}
            </p>
          )}
          {who === "equipe" && (
            <p className="mt-3 text-center text-sm">
              <a href="/modo-de-uso" className="inline-flex items-center gap-1.5 font-medium text-muted hover:text-ink"><BookOpen size={14} /> Modo de uso do sistema</a>
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </AuthLayout>
  );
}
