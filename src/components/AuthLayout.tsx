"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";

/** Tela dividida: fundo da marca à esquerda (no computador) e o formulário à direita. */
export default function AuthLayout({
  children,
  headline = "O conteúdo dos seus clientes, do rascunho ao aprovado.",
  sub = "Calendário, prévia do feed e aprovação num lugar só.",
  accent,
}: {
  children: React.ReactNode;
  headline?: string;
  sub?: string;
  accent?: { primary: string; soft: string };
}) {
  const a = accent ?? { primary: "#3a2d4b", soft: "#e8dff2" };
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.1fr_1fr]" style={{ ["--brand" as string]: a.primary, ["--brand-soft" as string]: a.soft }}>
      {/* arte */}
      <aside className="relative hidden overflow-hidden bg-[#141118] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-[480px] w-[480px] rounded-full opacity-60 blur-3xl" style={{ background: a.primary }} />
          <div className="absolute -bottom-32 right-[-10%] h-[520px] w-[520px] rounded-full bg-[#d9789a] opacity-35 blur-3xl" />
          <div className="absolute left-1/3 top-1/2 h-[300px] w-[300px] rounded-full opacity-30 blur-3xl" style={{ background: a.soft }} />
        </div>

        <p className="relative font-display text-[22px]">Estúdio</p>

        <div className="relative max-w-md">
          <h2 className="font-display text-[40px] leading-[1.08]">{headline}</h2>
          <p className="mt-3 text-white/60">{sub}</p>
        </div>
      </aside>

      {/* formulário */}
      <main className="aurora flex items-center justify-center px-5 py-12">
        <motion.div
          initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
          className="w-full max-w-[400px]"
        >
          <p className="mb-8 font-display text-[22px] lg:hidden">Estúdio</p>
          {children}
        </motion.div>
      </main>
    </div>
  );
}

/** campo de senha com botão de mostrar/ocultar */
export function PasswordField({
  value,
  onChange,
  autoComplete = "current-password",
  id = "senha",
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  id?: string;
}) {
  return <PasswordInner value={value} onChange={onChange} autoComplete={autoComplete} id={id} />;
}

function PasswordInner({ value, onChange, autoComplete, id }: { value: string; onChange: (v: string) => void; autoComplete: string; id: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        className="field !py-2.5 pr-11"
        type={show ? "text" : "password"}
        required
        minLength={6}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-fill hover:text-ink"
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
