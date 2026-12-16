"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, animate, motion, useDragControls, useInView } from "motion/react";
import { Check, X } from "lucide-react";
import type { Client, Pillar, PostStatus } from "@/lib/types";
import { STATUS_COLOR, STATUS_LABEL } from "@/lib/types";

export function Avatar({
  client,
  size = 36,
  ring = false,
  className = "",
}: {
  client: Pick<Client, "name" | "avatar_url">;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const initials = client.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const inner = client.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={client.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
  ) : (
    <span
      className="flex h-full w-full items-center justify-center rounded-full bg-brand-soft font-display font-semibold text-brand"
      style={{ fontSize: size * 0.36 }}
    >
      {initials || "?"}
    </span>
  );
  return (
    <span
      style={{ width: size, height: size }}
      className={`block shrink-0 rounded-full ${ring ? "bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] p-[2px]" : ""} ${className}`}
    >
      {ring ? <span className="block h-full w-full rounded-full bg-white p-[2px]">{inner}</span> : inner}
    </span>
  );
}

export function StatusDot({ status, size = 8 }: { status: PostStatus; size?: number }) {
  return <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: STATUS_COLOR[status] }} />;
}

export function StatusChip({ status }: { status: PostStatus }) {
  return (
    <span className="chip" style={{ background: STATUS_COLOR[status] + "1f", color: shade(STATUS_COLOR[status]) }}>
      <StatusDot status={status} size={6} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function PillarTag({ pillar }: { pillar?: Pillar | null }) {
  if (!pillar) return null;
  return (
    <span className="chip bg-hush text-ink/80">
      <span className="nail h-2.5 w-2.5 shrink-0" style={{ background: pillar.color }} />
      {pillar.name}
    </span>
  );
}

/** escurece um pouco a cor para texto legível sobre o fundo claro */
function shade(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.round(v * 0.62));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

/** amostra de cor redonda, como no seletor de cores do iOS */
export function NailSwatch({ color, w = 22, title }: { color: string; w?: number; h?: number; title?: string }) {
  return (
    <span
      title={title}
      className="inline-block shrink-0 rounded-full shadow-[inset_0_0_0_.5px_rgba(0,0,0,.18)]"
      style={{ width: w, height: w, background: color }}
    />
  );
}

export function Sheet({
  open,
  onClose,
  children,
  width = 980,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-black/25 backdrop-blur-[6px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal
            className="absolute inset-x-0 bottom-0 top-3 flex flex-col overflow-hidden rounded-t-[28px] bg-canvas shadow-[0_30px_80px_-20px_rgba(0,0,0,.45)] sm:inset-y-3 sm:left-auto sm:right-3 sm:w-[calc(100%-24px)] sm:rounded-[28px]"
            style={{ maxWidth: width }}
            initial={{ x: "105%", opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "105%", opacity: 0.6 }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Modal({
  open,
  onClose,
  children,
  className = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const drag = useDragControls();
  useEffect(() => {
    if (!open) return;
    // captura antes da gaveta de baixo: o Esc fecha só esta janela
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-black/30 backdrop-blur-[6px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal
            className={`relative max-h-[94vh] w-full overflow-y-auto rounded-t-[28px] bg-surface/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,.45)] backdrop-blur-2xl sm:rounded-[28px] ${className}`}
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
          >
            <span onPointerDown={(e) => drag.start(e)} className="flex cursor-grab touch-none justify-center pb-1 pt-2 sm:hidden" aria-hidden>
              <span className="h-1.5 w-10 rounded-full bg-black/15" />
            </span>
            <button onClick={onClose} aria-label="Fechar" className="press absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-fill text-muted hover:text-ink">
              <X size={16} strokeWidth={2.4} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** avisos no estilo da Dynamic Island do iPhone */
export function Toaster({ toasts, onDismiss }: { toasts: { id: number; text: string; undo?: () => void }[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ y: -24, scaleX: 0.4, scaleY: 0.7, opacity: 0 }}
            animate={{ y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
            exit={{ y: -16, scaleX: 0.5, opacity: 0 }}
            transition={{ type: "spring", stiffness: 520, damping: 30 }}
            className="pointer-events-auto flex max-w-[92vw] items-center gap-3 rounded-full bg-black py-2.5 pl-3 pr-4 text-[13px] font-medium text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,.5)]"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ios-green text-black">
              <Check size={14} strokeWidth={3} />
            </span>
            <span className="truncate">{t.text}</span>
            {t.undo && (
              <button
                className="shrink-0 font-semibold text-[#64d2ff] hover:text-white"
                onClick={() => {
                  t.undo!();
                  onDismiss(t.id);
                }}
              >
                Desfazer
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** indicador de atividade no estilo do iOS */
export function Spinner({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-28 text-muted" role="status" aria-label={label}>
      <span className="relative h-7 w-7 animate-[spin_1s_steps(8)_infinite]">
        {Array.from({ length: 8 }, (_, i) => (
          <span
            key={i}
            className="absolute left-[45.5%] top-0 h-[30%] w-[9%] rounded-full bg-muted"
            style={{ transform: `rotate(${i * 45}deg)`, transformOrigin: "50% 166%", opacity: 0.25 + (i / 8) * 0.75 }}
          />
        ))}
      </span>
      <span className="text-xs">{label}…</span>
    </div>
  );
}

/** chave liga/desliga do iOS */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-300 ${checked ? "bg-ios-green" : "bg-[rgba(120,120,128,.24)]"}`}
    >
      <motion.span
        className="absolute top-[2px] h-[26px] w-[26px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,.15),0_1px_1px_rgba(0,0,0,.16)]"
        animate={{ left: checked ? 22 : 2 }}
        transition={{ type: "spring", stiffness: 600, damping: 34 }}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode }[];
  size?: "sm" | "md";
}) {
  return (
    <div className="inline-flex rounded-[10px] bg-fill p-[2px]">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`relative rounded-[8px] ${size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]"} font-medium transition active:scale-95 ${
            value === o.value ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${options.map((x) => x.value).join("")}`} className="absolute inset-0 rounded-[8px] bg-surface shadow-[0_3px_8px_rgba(0,0,0,.12),0_0_0_.5px_rgba(0,0,0,.04)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          )}
          <span className="relative flex items-center gap-1.5">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/** número que conta até o valor final quando aparece na tela */
export function AnimatedNumber({ value, suffix = "", className = "" }: { value: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const last = useRef(0);
  useEffect(() => {
    if (!inView || !ref.current) return;
    const controls = animate(last.current, value, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = Math.round(v).toLocaleString("pt-BR") + suffix;
      },
    });
    last.current = value;
    return () => controls.stop();
  }, [inView, value, suffix]);
  return <span ref={ref} className={`tabular ${className}`}>0{suffix}</span>;
}

/** estilo da entrada em sequência: style={rise(2)} */
export const rise = (i: number) => ({ ["--i" as string]: i }) as React.CSSProperties;
