"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Client, NewClient, NewPost, Post, SharedView } from "./types";

/**
 * Camada de dados.
 * - Sem variáveis do Supabase → "modo demonstração": tudo fica salvo no navegador (localStorage).
 * - Com NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY → dados na nuvem,
 *   login da agência e link público funcionando para o cliente.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isDemo = !SUPABASE_URL || !SUPABASE_KEY;

let _sb: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!_sb) _sb = createClient(SUPABASE_URL!, SUPABASE_KEY!);
  return _sb;
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

const token = () => uid().replace(/-/g, "").slice(0, 24);

/* ---------------- Imagens ---------------- */

/** Reduz a imagem no navegador antes de salvar (economiza espaço e deixa o carregamento rápido). */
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

/* ---------------- Modo demonstração (localStorage) ---------------- */

const KEY = "mkt-planner:v1";
type DemoDB = { clients: Client[]; posts: Post[] };

function readDB(): DemoDB {
  if (typeof window === "undefined") return { clients: [], posts: [] };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const seeded = seed();
  writeDB(seeded);
  return seeded;
}

function writeDB(db: DemoDB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    alert(
      "O armazenamento do navegador encheu. No modo demonstração as imagens ficam salvas no próprio navegador — conecte o Supabase para guardar na nuvem."
    );
    throw new Error("localStorage cheio");
  }
}

/** Dados de exemplo para a primeira visita. */
function seed(): DemoDB {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = (day: number) =>
    `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const c: Client = {
    id: uid(),
    name: "Café Aurora",
    handle: "cafeaurora",
    avatar_url: null,
    bio: "☕ Cafeteria artesanal\n📍 Porto Alegre · RS\nPedidos pelo link 👇",
    followers: 4820,
    following: 312,
    share_token: token(),
    created_at: now.toISOString(),
  };
  const img = (name: string) => `/demo/${name}.svg`;
  const base = { client_id: c.id, notes: "", client_feedback: "", created_at: now.toISOString() };
  const posts: Post[] = [
    { ...base, id: uid(), date: d(2), time: "11:00", format: "feed", media: [img("aurora1")], caption: "Começando o mês com o nosso blend da casa ☕✨\n\n#cafeespecial #portoalegre", status: "publicado" },
    { ...base, id: uid(), date: d(6), time: "18:30", format: "carrossel", media: [img("aurora2"), img("aurora3"), img("aurora4")], caption: "3 jeitos de tomar o seu café gelado neste verão 🧊 Arrasta pro lado!", status: "publicado" },
    { ...base, id: uid(), date: d(10), time: "12:00", format: "reels", media: [img("aurora5")], caption: "Bastidores da torra 🔥 Do grão à xícara.", status: "aprovado" },
    { ...base, id: uid(), date: d(15), time: "09:00", format: "feed", media: [img("aurora6")], caption: "Novidade no cardápio: croissant de pistache 🥐💚", status: "aprovacao" },
    { ...base, id: uid(), date: d(19), time: "17:00", format: "carrossel", media: [img("aurora7"), img("aurora8")], caption: "Agenda de fim de ano: confira nossos horários especiais 🎄", status: "aprovacao" },
    { ...base, id: uid(), date: d(23), time: "10:00", format: "feed", media: [img("aurora9")], caption: "Rascunho: post de Natal (aguardando fotos do cliente)", status: "rascunho", notes: "Pedir fotos da vitrine decorada" },
  ];
  return { clients: [c], posts };
}

/* ---------------- API usada pelas telas ---------------- */

export const store = {
  /* Clientes */
  async listClients(): Promise<Client[]> {
    if (isDemo) return readDB().clients.sort((a, b) => a.name.localeCompare(b.name));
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
    const { error } = await supabase().from("clients").update(patch).eq("id", id);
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

  /* Posts */
  async listPosts(clientId: string): Promise<Post[]> {
    if (isDemo) return readDB().posts.filter((p) => p.client_id === clientId);
    const { data, error } = await supabase().from("posts").select("*").eq("client_id", clientId);
    if (error) throw error;
    return data as Post[];
  },

  async savePost(post: NewPost & { id?: string }): Promise<Post> {
    if (isDemo) {
      const db = readDB();
      if (post.id) {
        let saved!: Post;
        db.posts = db.posts.map((p) => (p.id === post.id ? (saved = { ...p, ...post } as Post) : p));
        writeDB(db);
        return saved;
      }
      const p: Post = { client_feedback: "", ...post, id: uid(), created_at: new Date().toISOString() };
      db.posts.push(p);
      writeDB(db);
      return p;
    }
    const { id, ...rest } = post;
    const q = id
      ? supabase().from("posts").update(rest).eq("id", id)
      : supabase().from("posts").insert(rest);
    const { data, error } = await q.select().single();
    if (error) throw error;
    return data as Post;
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

  /* Imagens */
  async uploadImage(file: File): Promise<string> {
    if (isDemo) return blobToDataUrl(await compressImage(file, 1080, 0.8));
    const blob = await compressImage(file, 1440, 0.86);
    const { data: auth } = await supabase().auth.getUser();
    const path = `${auth.user?.id}/${uid()}.jpg`;
    const { error } = await supabase().storage.from("media").upload(path, blob, {
      contentType: "image/jpeg",
    });
    if (error) throw error;
    return supabase().storage.from("media").getPublicUrl(path).data.publicUrl;
  },

  /* Link público do cliente */
  async getShared(shareToken: string): Promise<SharedView | null> {
    if (isDemo) {
      const db = readDB();
      const client = db.clients.find((c) => c.share_token === shareToken);
      if (!client) return null;
      const posts = db.posts
        .filter((p) => p.client_id === client.id && p.status !== "rascunho")
        .map((p) => ({ ...p, notes: "" }));
      return { client, posts };
    }
    const { data, error } = await supabase().rpc("get_shared_calendar", { p_token: shareToken });
    if (error) throw error;
    return (data as SharedView) ?? null;
  },

  async sendFeedback(shareToken: string, postId: string, approve: boolean, comment: string) {
    if (isDemo) {
      const db = readDB();
      const client = db.clients.find((c) => c.share_token === shareToken);
      db.posts = db.posts.map((p) =>
        p.id === postId && p.client_id === client?.id
          ? { ...p, status: approve ? "aprovado" : "ajustes", client_feedback: comment }
          : p
      );
      writeDB(db);
      return;
    }
    const { error } = await supabase().rpc("client_post_feedback", {
      p_token: shareToken,
      p_post_id: postId,
      p_approve: approve,
      p_comment: comment,
    });
    if (error) throw error;
  },
};
