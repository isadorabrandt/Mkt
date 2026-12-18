"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { store } from "@/lib/store";
import { useSessionReady } from "@/lib/useAuth";
import type { Access } from "@/lib/types";
import { Avatar, Spinner } from "@/components/ui";
import { brandVars } from "@/lib/colors";

/** Área do cliente: escolhe a marca (ou abre direto quando há só uma). */
export default function ClientHome() {
  const ready = useSessionReady();
  const router = useRouter();
  const [access, setAccess] = useState<Access | null>(null);

  useEffect(() => {
    if (!ready) return;
    store.myAccess().then((a) => {
      if (!a.admin && a.clients.length === 1) router.replace(`/cliente/${a.clients[0].id}`);
      else setAccess(a);
    });
  }, [ready, router]);

  async function logout() {
    await store.signOut();
    router.replace("/login?como=cliente");
  }

  if (!access) return <Spinner />;
  return (
    <main className="aurora min-h-screen px-5 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <span className="font-display text-[20px]">Estúdio</span>
          <button className="btn-quiet text-sm" onClick={logout}><LogOut size={15} /> Sair</button>
        </div>
        <h1 className="mt-10 font-display text-[44px] leading-tight">Suas marcas</h1>
        {access.admin && (
          <p className="mt-2 text-sm text-muted">
            Você é da equipe. <Link href="/" className="font-medium text-brand hover:underline">Abrir o estúdio</Link>
          </p>
        )}
        {access.clients.length === 0 ? (
          <div className="panel mt-8 p-8">
            <p className="font-display text-xl">Sua conta ainda não está ligada a nenhuma marca</p>
            <p className="mt-2 text-sm text-muted">Peça um novo link de convite para a sua agência e abra-o com esta conta.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {access.clients.map((c) => (
              <Link key={c.id} href={`/cliente/${c.id}`} style={brandVars(c.brand?.primary ?? "#3a2d4b", c.brand?.soft ?? "#ece7f3")} className="panel tilt flex items-center gap-4 p-5">
                <Avatar client={c} size={52} ring />
                <span className="min-w-0">
                  <span className="block truncate font-display text-xl">{c.name}</span>
                  {c.handle && <span className="text-sm text-muted">@{c.handle}</span>}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
