"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isDemo, store, supabase } from "./store";

/**
 * Telas da equipe: exige login E papel de administradora.
 * Clientes logados são levados para a área deles (/cliente).
 */
export function useAuthReady() {
  const router = useRouter();
  const [ready, setReady] = useState(isDemo);
  useEffect(() => {
    if (isDemo) return;
    (async () => {
      const { data } = await supabase().auth.getSession();
      if (!data.session) return router.replace("/login");
      const access = await store.myAccess().catch(() => null);
      if (!access?.admin) return router.replace("/cliente");
      setReady(true);
    })();
  }, [router]);
  return ready;
}

/** Área do cliente: exige apenas login. */
export function useSessionReady() {
  const router = useRouter();
  const [ready, setReady] = useState(isDemo);
  useEffect(() => {
    if (isDemo) return;
    supabase().auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login?como=cliente");
      else setReady(true);
    });
  }, [router]);
  return ready;
}

/** para onde ir depois de entrar */
export async function homeFor(): Promise<string> {
  const access = await store.myAccess();
  return access.admin ? "/" : "/cliente";
}
