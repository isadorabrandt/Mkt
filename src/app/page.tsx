"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { store } from "@/lib/store";
import { useAuthReady } from "@/lib/useAuth";
import { Spinner } from "@/components/ui";
import { Logo } from "@/components/AppShell";
import NewClientModal from "@/components/NewClientModal";

export default function Home() {
  const ready = useAuthReady();
  const router = useRouter();
  const [empty, setEmpty] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    store.listClients().then((cs) => {
      if (cs.length) router.replace(`/clientes/${cs[0].id}`);
      else setEmpty(true);
    }).catch((e) => alert(e.message));
  }, [ready, router]);

  if (!empty) return <Spinner label="Abrindo o estúdio" />;
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink p-6 text-white">
      <div className="max-w-md text-center">
        <div className="mb-8 flex justify-center scale-[2]"><Logo /></div>
        <h1 className="font-display text-4xl font-semibold">Comece pelo primeiro cliente</h1>
        <p className="mt-3 text-white/70">Cada cliente ganha um calendário, uma prévia do feed, um kit de marca e um link para aprovar os posts.</p>
        <button className="btn mt-8 bg-white text-ink" onClick={() => setOpen(true)}>Criar cliente</button>
      </div>
      <NewClientModal open={open} onClose={() => setOpen(false)} onCreated={(c) => router.replace(`/clientes/${c.id}?v=marca`)} />
    </main>
  );
}
