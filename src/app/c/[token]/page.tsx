"use client";

import { useCallback } from "react";
import { useParams } from "next/navigation";
import { store } from "@/lib/store";
import Portal from "@/components/Portal";

/** Link rápido do cliente, sem login (pode ser desligado pela agência). */
export default function SharedPage() {
  const { token } = useParams<{ token: string }>();
  const load = useCallback(() => store.getShared(token), [token]);
  const feedback = useCallback(
    (postId: string, approve: boolean, text: string) => store.clientFeedback(token, postId, approve, text),
    [token]
  );
  return <Portal load={load} feedback={feedback} />;
}
