"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { isDemo, supabase } from "@/lib/store";
import { DemoBanner, Spinner } from "./ui";
import { IconLogout } from "./icons";

/** Protege as telas da agência. No modo demonstração não pede login. */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(isDemo);

  useEffect(() => {
    if (isDemo) return;
    supabase()
      .auth.getSession()
      .then(({ data }) => {
        if (!data.session) router.replace("/login");
        else setReady(true);
      });
  }, [router]);

  async function logout() {
    await supabase().auth.signOut();
    router.replace("/login");
  }

  return (
    <div className="min-h-screen">
      {isDemo && <DemoBanner />}
      <header className="border-b border-plum-100 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="stripes inline-block h-7 w-7 rounded-lg" />
            <span className="font-display text-lg text-plum-800">Planner de Conteúdo</span>
          </Link>
          {!isDemo && (
            <button onClick={logout} className="btn-ghost">
              <IconLogout className="h-4 w-4" /> Sair
            </button>
          )}
        </div>
      </header>
      {ready ? children : <Spinner />}
    </div>
  );
}
