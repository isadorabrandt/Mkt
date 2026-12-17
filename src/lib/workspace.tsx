"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { store } from "./store";
import type { Client, Post, PostInput, PostStatus } from "./types";

export type View = "geral" | "calendario" | "feed" | "quadro" | "ideias" | "marca";

type Toast = { id: number; text: string; undo?: () => void };

type EditorTarget = { post: Post | null; defaults?: Partial<Post> } | null;

interface Ctx {
  client: Client;
  clients: Client[];
  posts: Post[];
  view: View;
  setView: (v: View) => void;
  editor: EditorTarget;
  importing: boolean | File; // File: abre a importação já com este PDF
  setImporting: (v: boolean | File) => void;
  openEditor: (post: Post | null, defaults?: Partial<Post>) => void;
  closeEditor: () => void;
  savePost: (p: PostInput) => Promise<Post>;
  addPosts: (inputs: PostInput[]) => Promise<Post[]>;
  deletePost: (p: Post) => Promise<void>;
  /** exclui vários de uma vez, com um único "desfazer" */
  deletePosts: (list: Post[], message: string) => Promise<void>;
  /** muda a etapa de vários posts, com um único "desfazer" */
  setStatusMany: (list: Post[], status: PostStatus, message: string) => Promise<void>;
  patchPosts: (patches: { id: string; date: string | null; time: string | null }[]) => Promise<void>;
  updatePost: (p: Post, patch: Partial<Post>) => Promise<void>;
  updateClient: (patch: Partial<Client>) => Promise<boolean>;
  toast: (text: string, undo?: () => void) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  shareUrl: string;
}

const WorkspaceContext = createContext<Ctx | null>(null);

export function useWorkspace() {
  const c = useContext(WorkspaceContext);
  if (!c) throw new Error("useWorkspace fora do provider");
  return c;
}

export function WorkspaceProvider({
  initialClient,
  clients,
  initialPosts,
  initialView,
  onClientChange,
  children,
}: {
  initialClient: Client;
  clients: Client[];
  initialPosts: Post[];
  initialView: View;
  onClientChange?: (c: Client) => void;
  children: React.ReactNode;
}) {
  const [client, setClient] = useState(initialClient);
  const [posts, setPosts] = useState(initialPosts);
  const [view, setViewState] = useState<View>(initialView);
  const [editor, setEditor] = useState<EditorTarget>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [importing, setImporting] = useState<boolean | File>(false);

  useEffect(() => setClient(initialClient), [initialClient]);
  useEffect(() => setPosts(initialPosts), [initialPosts]);

  const setView = useCallback((v: View) => {
    setViewState(v);
    const url = new URL(window.location.href);
    url.searchParams.set("v", v);
    window.history.replaceState(null, "", url);
  }, []);

  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (text: string, undo?: () => void) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-2), { id, text, undo }]);
      setTimeout(() => dismissToast(id), undo ? 6000 : 3200);
    },
    [dismissToast]
  );

  const fail = useCallback((e: unknown) => toast("Não foi possível salvar: " + (e as Error).message), [toast]);

  const savePost = useCallback(
    async (input: PostInput) => {
      const saved = await store.savePost(input);
      setPosts((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved]));
      return saved;
    },
    []
  );

  const addPosts = useCallback(async (inputs: PostInput[]) => {
    const created = await store.createPosts(inputs);
    setPosts((list) => [...list, ...created]);
    return created;
  }, []);

  const updatePost = useCallback(
    async (p: Post, patch: Partial<Post>) => {
      const next = { ...p, ...patch };
      setPosts((list) => list.map((x) => (x.id === p.id ? next : x)));
      try {
        await store.savePost(next);
      } catch (e) {
        setPosts((list) => list.map((x) => (x.id === p.id ? p : x)));
        fail(e);
      }
    },
    [fail]
  );

  const deletePost = useCallback(
    async (p: Post) => {
      setPosts((list) => list.filter((x) => x.id !== p.id));
      try {
        await store.deletePost(p.id);
        toast(`“${p.title || "Post"}” excluído`, async () => {
          const restored = await store.savePost({ ...p, id: undefined });
          setPosts((list) => [...list, restored]);
        });
      } catch (e) {
        setPosts((list) => [...list, p]);
        fail(e);
      }
    },
    [toast, fail]
  );

  const setStatusMany = useCallback(
    async (list: Post[], status: PostStatus, message: string) => {
      if (!list.length) return;
      const before = new Map(list.map((p) => [p.id, p.status]));
      const apply = (fn: (p: Post) => Post) => setPosts((all) => all.map((x) => (before.has(x.id) ? fn(x) : x)));
      apply((x) => ({ ...x, status }));
      try {
        await store.setStatus([...before.keys()], status);
        toast(message, async () => {
          apply((x) => ({ ...x, status: before.get(x.id)! }));
          // volta cada um para a etapa que tinha
          const groups = new Map<PostStatus, string[]>();
          before.forEach((st, id) => groups.set(st, [...(groups.get(st) ?? []), id]));
          for (const [st, ids] of groups) await store.setStatus(ids, st);
        });
      } catch (e) {
        apply((x) => ({ ...x, status: before.get(x.id)! }));
        fail(e);
      }
    },
    [toast, fail]
  );

  const deletePosts = useCallback(
    async (list: Post[], message: string) => {
      if (!list.length) return;
      const ids = new Set(list.map((p) => p.id));
      setPosts((all) => all.filter((x) => !ids.has(x.id)));
      try {
        for (const p of list) await store.deletePost(p.id);
        toast(message, async () => {
          const restored = await store.createPosts(list.map(({ id: _id, created_at: _c, ...rest }) => rest));
          setPosts((all) => [...all, ...restored]);
        });
      } catch (e) {
        // devolve à tela os que continuam no banco
        const still = new Set((await store.listPosts(client.id).catch(() => [] as Post[])).map((p) => p.id));
        setPosts((all) => [...all, ...list.filter((p) => still.has(p.id))]);
        fail(e);
      }
    },
    [client.id, toast, fail]
  );

  const patchPosts = useCallback(
    async (patches: { id: string; date: string | null; time: string | null }[]) => {
      const before = posts;
      const map = new Map(patches.map((p) => [p.id, p]));
      setPosts((list) => list.map((x) => (map.has(x.id) ? { ...x, ...map.get(x.id)! } : x)));
      try {
        await store.patchPosts(patches);
      } catch (e) {
        setPosts(before);
        fail(e);
      }
    },
    [posts, fail]
  );

  const updateClient = useCallback(
    async (patch: Partial<Client>) => {
      const next = { ...client, ...patch };
      setClient(next);
      onClientChange?.(next);
      try {
        await store.updateClient(client.id, patch);
        return true;
      } catch (e) {
        fail(e);
        return false;
      }
    },
    [client, onClientChange, fail]
  );

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/c/${client.share_token}` : "";

  const value = useMemo<Ctx>(
    () => ({
      client, clients, posts, view, setView, editor, importing, setImporting,
      openEditor: (post, defaults) => setEditor({ post, defaults }),
      closeEditor: () => setEditor(null),
      savePost, addPosts, deletePost, deletePosts, setStatusMany, patchPosts, updatePost, updateClient,
      toast, toasts, dismissToast, shareUrl,
    }),
    [client, clients, posts, view, setView, editor, importing, savePost, addPosts, deletePost, deletePosts, setStatusMany, patchPosts, updatePost, updateClient, toast, toasts, dismissToast, shareUrl]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

/* ---------- utilidades de posts ---------- */

export const byDate = (a: Post, b: Post) =>
  (a.date ?? "9999").localeCompare(b.date ?? "9999") || (a.time ?? "").localeCompare(b.time ?? "");

export const scheduled = (posts: Post[]) => posts.filter((p) => p.date).sort(byDate);
export const ideas = (posts: Post[]) => posts.filter((p) => !p.date);

/** posts que aparecem no grid do perfil (mais recente primeiro) */
export const gridPosts = (posts: Post[]) =>
  posts.filter((p) => p.date && p.format !== "stories").sort((a, b) => -byDate(a, b));
