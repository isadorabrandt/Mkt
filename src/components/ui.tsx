"use client";

import { useEffect } from "react";
import type { Client, PostStatus } from "@/lib/types";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/types";
import { IconClose } from "./icons";

export function Modal({
  open,
  onClose,
  children,
  wide,
  bare,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  bare?: boolean;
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

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`relative max-h-[94vh] w-full overflow-y-auto ${
          bare ? "" : "rounded-t-3xl bg-paper shadow-xl sm:rounded-3xl"
        } ${wide ? "sm:max-w-4xl" : "sm:max-w-lg"}`}
      >
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-1.5 text-ink hover:bg-white"
        >
          <IconClose className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>
  );
}

export function Avatar({ client, size = 40, ring }: { client: Pick<Client, "name" | "avatar_url">; size?: number; ring?: boolean }) {
  const initials = client.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const inner = client.avatar_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={client.avatar_url} alt="" className="h-full w-full rounded-full object-cover" />
  ) : (
    <div
      className="flex h-full w-full items-center justify-center rounded-full bg-plum-200 font-display text-plum-800"
      style={{ fontSize: size * 0.38 }}
    >
      {initials}
    </div>
  );
  if (!ring) return <div style={{ width: size, height: size }} className="shrink-0">{inner}</div>;
  return (
    <div
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 p-[2px]"
    >
      <div className="h-full w-full rounded-full bg-white p-[2px]">{inner}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: PostStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function DemoBanner() {
  return (
    <div className="bg-plum-800 px-4 py-2 text-center text-xs text-plum-100">
      <strong className="font-semibold text-white">Modo demonstração</strong> — os dados ficam salvos só neste navegador.
      Conecte o Supabase (veja o README) para salvar na nuvem e enviar o link ao cliente.
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-20">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-plum-200 border-t-plum-600" />
    </div>
  );
}
