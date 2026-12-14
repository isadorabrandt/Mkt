"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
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
      <span className="nail h-2.5 w-2 shrink-0" style={{ background: pillar.color }} />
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

/** amostra de cor em formato de unha */
export function NailSwatch({ color, w = 22, h = 30, title }: { color: string; w?: number; h?: number; title?: string }) {
  return <span title={title} className="nail nail-gloss inline-block shrink-0" style={{ width: w, height: h, background: color }} />;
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
            className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal
            className="absolute inset-y-0 right-0 flex w-full flex-col bg-canvas shadow-2xl"
            style={{ maxWidth: width }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal
            className={`relative max-h-[94vh] w-full overflow-y-auto rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl ${className}`}
            initial={{ y: 30, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            <button onClick={onClose} aria-label="Fechar" className="btn-quiet absolute right-3 top-3 z-10 !p-2">
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Toaster({ toasts, onDismiss }: { toasts: { id: number; text: string; undo?: () => void }[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-ink px-4 py-2.5 text-sm text-white shadow-xl"
          >
            {t.text}
            {t.undo && (
              <button
                className="font-semibold text-[#c9b8ff] hover:text-white"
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

export function Spinner({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-muted" role="status">
      <span className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="nail h-5 w-3.5 animate-bounce bg-brand" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </span>
      <span className="text-xs">{label}…</span>
    </div>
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
    <div className="inline-flex rounded-xl bg-ink/[.06] p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`relative rounded-[10px] ${size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"} font-medium transition ${
            value === o.value ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${options.map((x) => x.value).join("")}`} className="absolute inset-0 rounded-[10px] bg-surface shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
          )}
          <span className="relative flex items-center gap-1.5">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
