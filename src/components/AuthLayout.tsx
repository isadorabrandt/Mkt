"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Check, Eye, EyeOff } from "lucide-react";

/** Tela dividida: arte animada à esquerda (no computador) e o formulário à direita. */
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

        <div className="relative mx-auto h-[360px] w-full max-w-[460px]">
          <Float className="left-0 top-6" delay={0}>
            <div className="w-56 rounded-[22px] bg-white/10 p-4 backdrop-blur-xl ring-1 ring-white/15">
              <p className="text-xs text-white/60">Semana</p>
              <div className="mt-3 grid grid-cols-7 gap-1.5">
                {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => (
                  <div key={i} className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] text-white/50">{d}</span>
                    <span className={`h-8 w-6 rounded-md ${[1, 3, 5].includes(i) ? "bg-white/80" : "bg-white/10"}`} style={[1, 3, 5].includes(i) ? { background: i === 3 ? a.soft : undefined } : undefined} />
                  </div>
                ))}
              </div>
            </div>
          </Float>
          <Float className="right-0 top-0" delay={0.6}>
            <div className="grid w-40 grid-cols-3 gap-[3px] overflow-hidden rounded-[18px] bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur-xl">
              {[a.primary, "#d9789a", a.soft, "#c9a27e", "#f7f4ef", a.primary, "#5e9c8f", a.soft, "#343039"].map((c, i) => (
                <span key={i} className="aspect-[3/4] rounded-[4px]" style={{ background: c, opacity: 0.9 }} />
              ))}
            </div>
          </Float>
          <Float className="bottom-10 left-10" delay={1.1}>
            <div className="flex items-center gap-3 rounded-full bg-black/70 py-2.5 pl-2.5 pr-5 text-sm font-medium shadow-2xl ring-1 ring-white/10 backdrop-blur-xl">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ios-green text-black"><Check size={15} strokeWidth={3} /></span>
              Post aprovado pelo cliente
            </div>
          </Float>
          <Float className="bottom-0 right-4" delay={1.6}>
            <div className="flex gap-1.5 rounded-full bg-white/10 p-2 ring-1 ring-white/15 backdrop-blur-xl">
              {[a.primary, a.soft, "#d8c8b9", "#f7f4ef", "#343039"].map((c) => (
                <span key={c} className="h-6 w-6 rounded-full ring-1 ring-white/20" style={{ background: c }} />
              ))}
            </div>
          </Float>
        </div>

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

function Float({ children, className, delay }: { children: React.ReactNode; className: string; delay: number }) {
  return (
    <motion.div
      className={`absolute ${className}`}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: [0, -10, 0], scale: 1 }}
      transition={{
        opacity: { delay: 0.2 + delay * 0.3, duration: 0.6 },
        scale: { delay: 0.2 + delay * 0.3, duration: 0.6 },
        y: { delay: 0.2 + delay * 0.3, duration: 6, repeat: Infinity, ease: "easeInOut" },
      }}
    >
      {children}
    </motion.div>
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
