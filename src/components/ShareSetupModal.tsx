"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Modal } from "./ui";

const STEPS = [
  {
    title: "Crie um projeto grátis no Supabase",
    body: "Entre em supabase.com, faça login com o GitHub e clique em New project. Escolha uma senha para o banco e a região São Paulo.",
    link: { href: "https://supabase.com/dashboard/new", label: "Abrir o Supabase" },
  },
  {
    title: "Crie as tabelas",
    body: "No projeto, abra SQL Editor → New query, cole o SQL e clique em Run.",
    copySql: true,
  },
  {
    title: "Copie as duas chaves",
    body: "Em Project Settings → API (ou Data API), copie a Project URL e a chave anon public.",
  },
  {
    title: "Cole as chaves na Vercel",
    body: "No projeto da Vercel: Settings → Environment Variables. Crie as duas variáveis abaixo com os valores copiados e depois faça Redeploy em Deployments.",
    vars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
  },
  {
    title: "Entre e cadastre os clientes",
    body: "Abra o site, crie sua conta na tela de login e cadastre os clientes. A partir daí o link do cliente abre em qualquer celular ou computador.",
  },
];

export default function ShareSetupModal({ open, onClose, shareUrl }: { open: boolean; onClose: () => void; shareUrl: string }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(key: string, text: string | (() => Promise<string>)) {
    try {
      const value = typeof text === "string" ? text : await text();
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      if (typeof text === "string") window.prompt("Copie:", text);
    }
  }

  return (
    <Modal open={open} onClose={onClose} className="max-w-xl">
      <div className="p-6 sm:p-8">
        <h2 className="pr-8 font-display text-2xl leading-tight">Para o link abrir em outro aparelho, falta conectar o banco de dados</h2>
        <p className="mt-2 text-sm text-muted">
          Agora o sistema está em modo demonstração: tudo fica guardado só neste navegador, então quem abre o link em outro celular não encontra os posts.
          Conectar o Supabase (grátis) leva uns 5 minutos e só precisa ser feito uma vez.
        </p>

        <ol className="mt-6 space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3 rounded-[18px] bg-fill/60 p-3.5">
              <span className="tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="mt-0.5 text-[13px] text-muted">{s.body}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {s.link && (
                    <a href={s.link.href} target="_blank" rel="noreferrer" className="btn-line !py-1.5 text-xs">
                      <ExternalLink size={13} /> {s.link.label}
                    </a>
                  )}
                  {s.copySql && (
                    <button className="btn-line !py-1.5 text-xs" onClick={() => copy("sql", () => fetch("/vendor/schema.sql").then((r) => r.text()))}>
                      {copied === "sql" ? <Check size={13} className="text-ios-green" /> : <Copy size={13} />} {copied === "sql" ? "SQL copiado" : "Copiar o SQL"}
                    </button>
                  )}
                  {s.vars?.map((v) => (
                    <button key={v} className="btn-line !py-1.5 font-mono text-[11px]" onClick={() => copy(v, v)}>
                      {copied === v ? <Check size={12} className="text-ios-green" /> : <Copy size={12} />} {v}
                    </button>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <a href={shareUrl} target="_blank" rel="noreferrer" className="btn-quiet text-sm">Ver a página do cliente aqui</a>
          <button className="btn-ink" onClick={onClose}>Entendi</button>
        </div>
      </div>
    </Modal>
  );
}
