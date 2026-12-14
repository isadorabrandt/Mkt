"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Client, Comment, NewClient, Post, PostInput, SharedView } from "./types";
import { sutilSeed } from "./seed";

/**
 * Camada de dados.
 * - Sem as variáveis do Supabase → "modo demonstração": tudo fica no navegador (localStorage).
 * - Com NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY → dados na nuvem,
 *   login da agência e link do cliente funcionando de qualquer lugar.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isDemo = !SUPABASE_URL || !SUPABASE_KEY;

let _sb: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!_sb) _sb = createClient(SUPABASE_URL!, SUPABASE_KEY!);
  return _sb;
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

const token = () => uid().replace(/-/g, "").slice(0, 24);

/* ---------------- Imagens ---------------- */

async function compressImage(file: File, maxSide: number, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  return new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", quality));
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.readAsDataURL(b);
  });

/* ---------------- Modo demonstração ---------------- */

const KEY = "planner-conteudo:v2";
type DemoDB = { clients: Client[]; posts: Post[] };

function readDB(): DemoDB {
  if (typeof window === "undefined") return { clients: [], posts: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const { client, posts } = sutilSeed(uid, token);
  const db = { clients: [client], posts };
  writeDB(db);
  return db;
}

function writeDB(db: DemoDB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error(
      "O armazenamento do navegador encheu. No modo demonstração as imagens ficam no próprio navegador; conecte o Supabase para guardar na nuvem."
    );
  }
}

/* ---------------- API usada pelas telas ---------------- */

export const store = {
  resetDemo() {
    localStorage.removeItem(KEY);
  },

  async listClients(): Promise<Client[]> {
    if (isDemo) return [...readDB().clients].sort((a, b) => a.name.localeCompare(b.name));
    const { data, error } = await supabase().from("clients").select("*").order("name");
    if (error) throw error;
    return data as Client[];
  },

  async getClient(id: string): Promise<Client | null> {
    if (isDemo) return readDB().clients.find((c) => c.id === id) ?? null;
    const { data, error } = await supabase().from("clients").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data as Client | null;
  },

  async createClient(input: NewClient): Promise<Client> {
    if (isDemo) {
      const db = readDB();
      const c: Client = { ...input, id: uid(), share_token: token(), created_at: new Date().toISOString() };
      db.clients.push(c);
      writeDB(db);
      return c;
    }
    const { data, error } = await supabase().from("clients").insert(input).select().single();
    if (error) throw error;
    return data as Client;
  },

  async updateClient(id: string, patch: Partial<Client>): Promise<void> {
    if (isDemo) {
      const db = readDB();
      db.clients = db.clients.map((c) => (c.id === id ? { ...c, ...patch } : c));
      writeDB(db);
      return;
    }
    const rest = { ...patch } as Record<string, unknown>;
    delete rest.id;
    delete rest.share_token;
    delete rest.created_at;
    const { error } = await supabase().from("clients").update(rest).eq("id", id);
    if (error) throw error;
  },

  async deleteClient(id: string): Promise<void> {
    if (isDemo) {
      const db = readDB();
      db.clients = db.clients.filter((c) => c.id !== id);
      db.posts = db.posts.filter((p) => p.client_id !== id);
      writeDB(db);
      return;
    }
    const { error } = await supabase().from("clients").delete().eq("id", id);
    if (error) throw error;
  },

  async listPosts(clientId: string): Promise<Post[]> {
    if (isDemo) return readDB().posts.filter((p) => p.client_id === clientId);
    const { data, error } = await supabase().from("posts").select("*").eq("client_id", clientId);
    if (error) throw error;
    return data as Post[];
  },

  /** cria ou atualiza; devolve o post salvo */
  async savePost(input: PostInput): Promise<Post> {
    if (isDemo) {
      const db = readDB();
      const existing = input.id ? db.posts.find((p) => p.id === input.id) : undefined;
      const post: Post = existing
        ? ({ ...existing, ...input } as Post)
        : ({ ...input, id: uid(), created_at: new Date().toISOString() } as Post);
      db.posts = existing ? db.posts.map((p) => (p.id === post.id ? post : p)) : [...db.posts, post];
      writeDB(db);
      return post;
    }
    const { id, ...rest } = input;
    const clean = { ...rest } as Record<string, unknown>;
    delete clean.created_at;
    const q = id ? supabase().from("posts").update(clean).eq("id", id) : supabase().from("posts").insert(clean);
    const { data, error } = await q.select().single();
    if (error) throw error;
    return data as Post;
  },

  /** atualiza data/horário de vários posts de uma vez (ex.: reordenar o feed) */
  async patchPosts(patches: { id: string; date: string | null; time: string | null }[]): Promise<void> {
    if (isDemo) {
      const db = readDB();
      const map = new Map(patches.map((p) => [p.id, p]));
      db.posts = db.posts.map((p) => (map.has(p.id) ? { ...p, ...map.get(p.id)! } : p));
      writeDB(db);
      return;
    }
    const results = await Promise.all(
      patches.map(({ id, date, time }) => supabase().from("posts").update({ date, time }).eq("id", id))
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  },

  async deletePost(id: string): Promise<void> {
    if (isDemo) {
      const db = readDB();
      db.posts = db.posts.filter((p) => p.id !== id);
      writeDB(db);
      return;
    }
    const { error } = await supabase().from("posts").delete().eq("id", id);
    if (error) throw error;
  },

  async uploadImage(file: File): Promise<string> {
    if (isDemo) return blobToDataUrl(await compressImage(file, 1080, 0.8));
    const blob = await compressImage(file, 1440, 0.86);
    const { data: auth } = await supabase().auth.getUser();
    const path = `${auth.user?.id}/${uid()}.jpg`;
    const { error } = await supabase().storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    return supabase().storage.from("media").getPublicUrl(path).data.publicUrl;
  },

  /* ---------- Link do cliente ---------- */

  async getShared(shareToken: string): Promise<SharedView | null> {
    if (isDemo) {
      const db = readDB();
      const client = db.clients.find((c) => c.share_token === shareToken);
      if (!client) return null;
      const posts = db.posts
        .filter((p) => p.client_id === client.id && p.status !== "rascunho" && p.date)
        .map((p) => ({ ...p, notes: "" }));
      return { client, posts };
    }
    const { data, error } = await supabase().rpc("get_shared_calendar", { p_token: shareToken });
    if (error) throw error;
    return (data as SharedView) ?? null;
  },

  /** cliente aprova (approve=true) ou pede ajuste; o comentário entra no histórico do post */
  async clientFeedback(shareToken: string, postId: string, approve: boolean, text: string): Promise<void> {
    if (isDemo) {
      const db = readDB();
      const client = db.clients.find((c) => c.share_token === shareToken);
      db.posts = db.posts.map((p) => {
        if (p.id !== postId || p.client_id !== client?.id) return p;
        const comments: Comment[] = text.trim()
          ? [...p.comments, { id: uid(), author: "cliente", text: text.trim(), at: new Date().toISOString() }]
          : p.comments;
        return { ...p, status: approve ? "aprovado" : "ajustes", comments };
      });
      writeDB(db);
      return;
    }
    const { error } = await supabase().rpc("client_post_feedback", {
      p_token: shareToken,
      p_post_id: postId,
      p_approve: approve,
      p_comment: text,
    });
    if (error) throw error;
  },
};
