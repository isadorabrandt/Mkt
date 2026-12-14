"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { store } from "@/lib/store";
import { useSessionReady } from "@/lib/useAuth";
import Portal from "@/components/Portal";
import { Spinner } from "@/components/ui";

/** Portal da marca para o cliente logado. */
export default function ClientBrandPage() {
  const ready = useSessionReady();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const load = useCallback(() => store.memberPortal(id), [id]);
  const feedback = useCallback((postId: string, approve: boolean, text: string) => store.memberFeedback(postId, approve, text), []);

  if (!ready) return <Spinner />;
  return (
    <Portal
      load={load}
      feedback={feedback}
      topBar={
        <>
          <Link href="/cliente" className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur transition hover:bg-white/25">Minhas marcas</Link>
          <button
            onClick={async () => {
              await store.signOut();
              router.replace("/login?como=cliente");
            }}
            className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur transition hover:bg-white/25"
          >
            <LogOut size={13} /> Sair
          </button>
        </>
      }
      unavailable={
        <main className="flex min-h-screen items-center justify-center p-6 text-center">
          <div className="panel max-w-md p-8">
            <p className="font-display text-2xl">Você não tem acesso a esta marca</p>
            <p className="mt-2 text-sm text-muted">Se você deveria ter, peça um novo convite para a sua agência.</p>
            <Link href="/cliente" className="btn-ink mt-6">Ver minhas marcas</Link>
          </div>
        </main>
      }
    />
  );
}
