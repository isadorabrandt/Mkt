"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { BookOpen, EyeOff, LogOut, Plus, Search } from "lucide-react";
import { isDemo, store, supabase } from "@/lib/store";
import { useAuthReady } from "@/lib/useAuth";
import { gridPosts, scheduled } from "@/lib/workspace";
import type { Client, Post } from "@/lib/types";
import { STATUS_COLOR } from "@/lib/types";
import { addDays, relative, todayISO } from "@/lib/dates";
import { brandVars } from "@/lib/colors";
import { Avatar, NailSwatch, Spinner } from "@/components/ui";
import NewClientModal from "@/components/NewClientModal";
import Notifications from "@/components/Notifications";
import { sendableDraft, visibleToClient } from "@/components/DraftsAlert";
import { usePointerFx } from "@/lib/usePointerFx";

export default function Home() {
  const ready = useAuthReady();
  const router = useRouter();
  const [data, setData] = useState<{ clients: Client[]; posts: Post[] } | null>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  usePointerFx();

  useEffect(() => {
    if (!ready) return;
    Promise.all([store.listClients(), store.listAllPosts()])
      .then(([clients, posts]) => setData({ clients, posts }))
      .catch((e) => alert(e.message));
  }, [ready]);

  const totals = useMemo(() => {
    const ps = data?.posts ?? [];
    const today = todayISO();
    return {
      waiting: ps.filter((p) => p.status === "aprovacao").length,
      adjust: ps.filter((p) => p.status === "ajustes").length,
      week: ps.filter((p) => p.date && p.date >= today && p.date <= addDays(today, 7)).length,
    };
  }, [data]);

  if (!data) return <Spinner label="Abrindo o estúdio" />;
  const list = data.clients.filter((c) => !q || (c.name + c.handle).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="aurora min-h-screen" style={{ ["--brand" as string]: "#3a2d4b", ["--brand-soft" as string]: "#e8dff2" }}>
      {isDemo && (
        <div className="flex flex-wrap items-center justify-center gap-2 px-4 pt-3 text-center text-xs text-muted">
          <span className="rounded-full bg-fill px-3 py-1"><strong className="text-ink">Modo demonstração</strong><span className="max-sm:hidden"> · os dados ficam salvos só neste navegador</span></span>
          <button
            className="rounded-full px-2 py-1 font-medium text-ios-blue hover:bg-fill"
            onClick={async () => {
              if (confirm("Apagar tudo e recarregar os dados de exemplo da Sutil?")) {
                await store.resetDemo();
                window.location.reload();
              }
            }}
          >
            Restaurar exemplo
          </button>
        </div>
      )}

      <header className="mx-auto flex max-w-6xl items-center gap-3 px-5 pt-8">
        <span className="font-display text-[20px]">Estúdio</span>
        <Link href="/modo-de-uso" className="btn-line ml-auto text-muted"><BookOpen size={15} /> <span className="max-sm:hidden">Modo de uso</span></Link>
        <Notifications />
        {!isDemo && (
          <button
            className="btn-quiet"
            onClick={async () => {
              await supabase().auth.signOut();
              router.replace("/login");
            }}
          >
            <LogOut size={15} /> Sair
          </button>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <div className="mr-auto">
            <h1 className="font-display text-[48px] leading-[1] md:text-[68px]">Seus clientes</h1>
            <p className="mt-3 text-[15px] text-muted">
              {totals.week} posts nos próximos 7 dias, {totals.waiting} esperando aprovação
              {totals.adjust > 0 && `, ${totals.adjust} com ajuste pedido`}.
            </p>
          </div>
          {data.clients.length > 3 && (
            <label className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input className="field w-60 pl-9" placeholder="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          )}
          <button className="btn-ink" onClick={() => setOpen(true)}><Plus size={16} /> Novo cliente</button>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <ClientCard client={c} posts={data.posts.filter((p) => p.client_id === c.id)} />
            </motion.div>
          ))}
          <button
            onClick={() => setOpen(true)}
            className="press group flex min-h-[340px] flex-col items-center justify-center gap-4 rounded-[26px] border-2 border-dashed border-ink/15 text-muted transition-colors hover:border-ink/30 hover:bg-white/50 hover:text-ink"
          >
            <span className="flex items-end gap-1.5 transition duration-500 [transition-timing-function:var(--ease-spring)] group-hover:-translate-y-1.5 group-hover:scale-110">
              {["#c9b8ff", "#ff9bb8", "#ffd27a", "#9fd9c6"].map((col, k) => (
                <NailSwatch key={col} color={col} w={18 + (k % 2) * 2} h={26 + (k % 2) * 4} />
              ))}
            </span>
            <span className="font-display text-xl">Cadastrar cliente</span>
            <span className="max-w-[220px] text-center text-sm">Ganha calendário, prévia do feed, kit de marca e link de aprovação.</span>
          </button>
        </div>
      </main>

      <NewClientModal open={open} onClose={() => setOpen(false)} onCreated={(c) => router.push(`/clientes/${c.id}?v=marca`)} />
    </div>
  );
}

function ClientCard({ client, posts }: { client: Client; posts: Post[] }) {
  const grid = gridPosts(posts).slice(0, 6);
  const next = scheduled(posts).find((p) => p.date! >= todayISO() && p.status !== "publicado");
  const waiting = posts.filter((p) => p.status === "aprovacao").length;
  const adjust = posts.filter((p) => p.status === "ajustes").length;
  // tudo em rascunho: o link do cliente aparece vazio
  const hidden = posts.some(sendableDraft) && !posts.some(visibleToClient);

  return (
    <Link
      href={`/clientes/${client.id}`}
      style={brandVars(client.brand.primary, client.brand.soft)}
      className="tilt spot zoom-img group block overflow-hidden rounded-[26px] bg-surface shadow-[0_0_0_.5px_rgba(0,0,0,.06),0_10px_30px_-20px_rgba(0,0,0,.25)]"
    >
      <div className="bg-brand p-3 pb-0">
        <div className="grid grid-cols-3 gap-[2px] overflow-hidden rounded-t-xl bg-white/20">
          {Array.from({ length: 6 }, (_, k) => {
            const p = grid[k];
            return (
              <span key={k} className="relative aspect-[3/4] overflow-hidden bg-white/10">
                {p?.media[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.media[0]} alt="" className="h-full w-full object-cover" />
                )}
                {p && p.status !== "publicado" && (
                  <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full ring-2 ring-white" style={{ background: STATUS_COLOR[p.status] }} />
                )}
              </span>
            );
          })}
        </div>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-3">
          <Avatar client={client} size={44} ring />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-semibold leading-tight">{client.name}</p>
            <p className="truncate text-sm text-muted">{client.handle ? `@${client.handle}` : "Sem @ do Instagram"}</p>
          </div>
          <span className="flex shrink-0 items-end gap-0.5">
            {client.brand.palette.slice(0, 4).map((s) => <NailSwatch key={s.hex} color={s.hex} w={9} h={13} />)}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
          {hidden && <span className="chip bg-[#fff1e6] font-medium text-[#8a4b12]"><EyeOff size={12} /> Cliente não vê nenhum post</span>}
          {waiting > 0 && <span className="chip bg-ios-orange/15 text-[#9a5b00]">{waiting} em aprovação</span>}
          {adjust > 0 && <span className="chip bg-ios-red/12 text-[#c2183f]">{adjust} {adjust === 1 ? "ajuste" : "ajustes"}</span>}
          <span className="chip bg-hush text-ink/70">{next ? `Próximo post ${relative(next.date!)}` : "Nada agendado"}</span>
        </div>
      </div>
    </Link>
  );
}
