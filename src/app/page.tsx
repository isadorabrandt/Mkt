"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthGate from "@/components/AuthGate";
import ClientForm from "@/components/ClientForm";
import { Avatar, Spinner } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { store } from "@/lib/store";
import type { Client } from "@/lib/types";

function ClientList() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[] | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    store.listClients().then(setClients).catch((e) => alert(e.message));
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-plum-500">Seus clientes</p>
          <h1 className="font-display text-4xl text-plum-800">Calendários de conteúdo</h1>
        </div>
        <button className="btn-primary" onClick={() => setCreating(true)}>
          <IconPlus className="h-4 w-4" /> Novo cliente
        </button>
      </div>

      {!clients ? (
        <Spinner />
      ) : clients.length === 0 ? (
        <div className="card mt-10 p-10 text-center">
          <p className="font-display text-2xl text-plum-800">Nenhum cliente ainda</p>
          <p className="mt-2 text-sm text-plum-700/70">Cadastre a primeira marca para começar a planejar os posts.</p>
          <button className="btn-primary mt-6" onClick={() => setCreating(true)}>
            <IconPlus className="h-4 w-4" /> Novo cliente
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <Link key={c.id} href={`/clientes/${c.id}`} className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <Avatar client={c} size={56} ring />
              <div className="min-w-0">
                <p className="truncate font-display text-xl text-plum-800">{c.name}</p>
                <p className="truncate text-sm text-plum-700/70">@{c.handle || "sem_usuario"}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {creating && (
        <ClientForm
          open
          onClose={() => setCreating(false)}
          onSaved={(c) => router.push(`/clientes/${c.id}`)}
        />
      )}
    </main>
  );
}

export default function Home() {
  return (
    <AuthGate>
      <ClientList />
    </AuthGate>
  );
}
