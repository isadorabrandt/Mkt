"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isDemo, supabase } from "./store";

/** No modo demonstração libera direto; com Supabase exige login. */
export function useAuthReady() {
  const router = useRouter();
  const [ready, setReady] = useState(isDemo);
  useEffect(() => {
    if (isDemo) return;
    supabase().auth.getSession().then(({ data }) => {
      if (!data.session) router.replace("/login");
      else setReady(true);
    });
  }, [router]);
  return ready;
}
