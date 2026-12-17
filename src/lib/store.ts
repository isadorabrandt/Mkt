"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Access, Client, ClientAccess, ClientEvent, Comment, InviteInfo, NewClient, Post, PostInput, SharedView } from "./types";
import { sutilSeed } from "./seed";

/**
 * Camada de dados.
 * - Sem as variáveis do Supabase → "modo demonstração": tudo fica no navegador (localStorage).
 * - Com NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY → dados na nuvem,
 *   login da agência e link do cliente funcionando de qualquer lugar.
 */

/*
 * Banco de dados do projeto (Supabase "Mkt-Nath").
 * A chave abaixo é a chave PÚBLICA (publishable): ela vai para o navegador de qualquer forma
 * e não dá acesso a nada sozinha. Quem protege os dados são as regras do banco (supabase/schema.sql).
 * As variáveis de ambiente da Vercel, se existirem, têm prioridade.
 * Para testar sem banco (modo demonstração), defina NEXT_PUBLIC_DEMO=1.
 */
const DEFAULT_URL = "https://dplubklhjvymxrnvbjgf.supabase.co";
const DEFAULT_KEY = "sb_publishable_8Hdw4jQh3TFwSk6gBOR8-w_wPKsJO7c";

const FORCE_DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
const SUPABASE_URL = FORCE_DEMO ? "" : process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
const SUPABASE_KEY = FORCE_DEMO ? "" : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_KEY;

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

/* ---------------- Modo demonstração ----------------
 * Os dados ficam no IndexedDB do navegador (cabe bem mais que o localStorage,
 * o que permite importar PDFs com dezenas de artes).
 */

const KEY = "planner-conteudo:v3";
type DemoEvent = Omit<ClientEvent, "client" | "post">;
type DemoDB = { clients: Client[]; posts: Post[]; events?: DemoEvent[] };
let cache: DemoDB | null = null;

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("estudio-planner", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const r = db.transaction("kv").objectStore("kv").get(key);
    r.onsuccess = () => resolve(r.result as T | undefined);
    r.onerror = () => reject(r.error);
  });
}

async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Não foi possível salvar no navegador."));
  });
}

let loading: Promise<DemoDB> | null = null;

function readDB(): Promise<DemoDB> {
  if (typeof window === "undefined") return Promise.resolve({ clients: [], posts: [] });
  if (cache) return Promise.resolve(cache);
  // uma única leitura mesmo com várias chamadas ao mesmo tempo
  loading ??= (async () => {
    const saved = await idbGet<DemoDB>(KEY);
    if (saved) return (cache = saved);
    const { client, posts } = sutilSeed(uid, token);
    const db = { clients: [client], posts };
    await writeDB(db);
    return db;
  })().finally(() => {
    loading = null;
  });
  return loading;
}

async function writeDB(db: DemoDB) {
  cache = db;
  try {
    await idbSet(KEY, db);
  } catch {
    throw new Error("O navegador ficou sem espaço. Conecte o Supabase para guardar as artes na nuvem.");
  }
}

/** só para os testes automatizados e o botão “restaurar exemplo” */
export async function demoSnapshot() {
  return readDB();
}

/* ---------------- API usada pelas telas ---------------- */

export const store = {
  async resetDemo() {
    cache = null;
    loading = null;
    const db = await idb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").delete(KEY);
      tx.oncomplete = () => resolve();
    });
  },

  async listAllPosts(): Promise<Post[]> {
    if (isDemo) return (await readDB()).posts;
    const { data, error } = await supabase().from("posts").select("*");
    if (error) throw error;
    return data as Post[];
  },

  /** cria vários posts de uma vez (importação de PDF) */
  async createPosts(inputs: PostInput[]): Promise<Post[]> {
    if (isDemo) {
      const db = await readDB();
      const now = new Date().toISOString();
      const created = inputs.map((p) => ({ ...p, id: uid(), created_at: now }) as Post);
      await writeDB({ ...db, posts: [...db.posts, ...created] });
      return created;
    }
    const rows = inputs.map(({ id: _id, ...rest }) => rest);
    const { data, error } = await supabase().from("posts").insert(rows).select();
    if (error) throw error;
    return data as Post[];
  },

  async listClients(): Promise<Client[]> {
    if (isDemo) return [...(await readDB()).clients].sort((a, b) => a.name.localeCompare(b.name));
    const { data, error } = await supabase().from("clients").select("*").order("name");
    if (error) throw error;
    return data as Client[];
  },

  async getClient(id: string): Promise<Client | null> {
    if (isDemo) return (await readDB()).clients.find((c) => c.id === id) ?? null;
    const { data, error } = await supabase().from("clients").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data as Client | null;
  },

  async createClient(input: NewClient): Promise<Client> {
    if (isDemo) {
      const db = await readDB();
      const c: Client = { ...input, id: uid(), share_token: token(), created_at: new Date().toISOString() };
      db.clients.push(c);
      await writeDB(db);
      return c;
    }
    const { data, error } = await supabase().from("clients").insert(input).select().single();
    if (error) throw error;
    return data as Client;
  },

  async updateClient(id: string, patch: Partial<Client>): Promise<void> {
    if (isDemo) {
      const db = await readDB();
      db.clients = db.clients.map((c) => (c.id === id ? { ...c, ...patch } : c));
      await writeDB(db);
      return;
    }
    const rest = { ...patch } as Record<string, unknown>;
    delete rest.id;
    delete rest.share_token;
    delete rest.created_at;
    const { data, error } = await supabase().from("clients").update(rest).eq("id", id).select("id");
    if (error) throw error;
    // sem linha devolvida = o banco recusou em silêncio (permissão)
    if (!data?.length) throw new Error("sem permissão para alterar este cliente");
  },

  async deleteClient(id: string): Promise<void> {
    if (isDemo) {
      const db = await readDB();
      db.clients = db.clients.filter((c) => c.id !== id);
      db.posts = db.posts.filter((p) => p.client_id !== id);
      await writeDB(db);
      return;
    }
    const { error } = await supabase().from("clients").delete().eq("id", id);
    if (error) throw error;
  },

  async listPosts(clientId: string): Promise<Post[]> {
    if (isDemo) return (await readDB()).posts.filter((p) => p.client_id === clientId);
    const { data, error } = await supabase().from("posts").select("*").eq("client_id", clientId);
    if (error) throw error;
    return data as Post[];
  },

  /** cria ou atualiza; devolve o post salvo */
  async savePost(input: PostInput): Promise<Post> {
    if (isDemo) {
      const db = await readDB();
      const existing = input.id ? db.posts.find((p) => p.id === input.id) : undefined;
      const post: Post = existing
        ? ({ ...existing, ...input } as Post)
        : ({ ...input, id: uid(), created_at: new Date().toISOString() } as Post);
      db.posts = existing ? db.posts.map((p) => (p.id === post.id ? post : p)) : [...db.posts, post];
      await writeDB(db);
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
      const db = await readDB();
      const map = new Map(patches.map((p) => [p.id, p]));
      db.posts = db.posts.map((p) => (map.has(p.id) ? { ...p, ...map.get(p.id)! } : p));
      await writeDB(db);
      return;
    }
    const results = await Promise.all(
      patches.map(({ id, date, time }) => supabase().from("posts").update({ date, time }).eq("id", id))
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  },

  /** muda a etapa de vários posts de uma vez */
  async setStatus(ids: string[], status: Post["status"]): Promise<void> {
    if (!ids.length) return;
    if (isDemo) {
      const db = await readDB();
      const set = new Set(ids);
      db.posts = db.posts.map((p) => (set.has(p.id) ? { ...p, status } : p));
      await writeDB(db);
      return;
    }
    const { data, error } = await supabase().from("posts").update({ status }).in("id", ids).select("id");
    if (error) throw error;
    if ((data?.length ?? 0) < ids.length) throw new Error("alguns posts não puderam ser alterados");
  },

  /* ---------- Avisos da equipe ---------- */

  /** últimas respostas dos clientes, mais novas primeiro */
  async listEvents(limit = 40): Promise<ClientEvent[]> {
    if (isDemo) {
      const db = await readDB();
      return (db.events ?? []).slice(0, limit).map((e) => {
        const c = db.clients.find((x) => x.id === e.client_id);
        const p = db.posts.find((x) => x.id === e.post_id);
        return {
          ...e,
          client: c ? { id: c.id, name: c.name, avatar_url: c.avatar_url } : null,
          post: p ? { id: p.id, title: p.title, caption: p.caption, media: p.media, date: p.date } : null,
        };
      });
    }
    const { data, error } = await supabase()
      .from("client_events")
      .select("*, client:clients(id, name, avatar_url), post:posts(id, title, caption, media, date)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as ClientEvent[];
  },

  /** até quando a pessoa já viu os avisos (fica na conta, vale em qualquer aparelho) */
  async eventsSeenAt(): Promise<string> {
    if (isDemo) return localStorage.getItem("estudio-avisos-vistos") ?? "1970-01-01T00:00:00Z";
    const { data } = await supabase().auth.getUser();
    return (data.user?.user_metadata?.avisos_vistos as string) ?? "1970-01-01T00:00:00Z";
  },

  async markEventsSeen(at: string): Promise<void> {
    if (isDemo) {
      localStorage.setItem("estudio-avisos-vistos", at);
      return;
    }
    await supabase().auth.updateUser({ data: { avisos_vistos: at } });
  },

  async deletePost(id: string): Promise<void> {
    if (isDemo) {
      const db = await readDB();
      db.posts = db.posts.filter((p) => p.id !== id);
      await writeDB(db);
      return;
    }
    const { error } = await supabase().from("posts").delete().eq("id", id);
    if (error) throw error;
  },

  /** salva uma imagem já pronta (ex.: página de PDF renderizada) */
  async uploadBlob(blob: Blob): Promise<string> {
    if (isDemo) return blobToDataUrl(blob);
    const { data: auth } = await supabase().auth.getUser();
    const path = `${auth.user?.id}/${uid()}.jpg`;
    const { error } = await supabase().storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    return supabase().storage.from("media").getPublicUrl(path).data.publicUrl;
  },

  /**
   * Salva a imagem enviada. Arquivos de até 8 MB em JPG/PNG/WebP ficam como estão
   * (qualidade original, para o cliente baixar em alta). Maiores são reduzidos para 2160 px.
   */
  async uploadImage(file: File): Promise<string> {
    const keepOriginal = /image\/(jpeg|png|webp)/.test(file.type) && file.size <= 8 * 1024 * 1024;
    const blob: Blob = keepOriginal ? file : await compressImage(file, 2160, 0.92);
    if (isDemo) return blobToDataUrl(blob);
    const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : "jpg";
    const { data: auth } = await supabase().auth.getUser();
    const path = `${auth.user?.id}/${uid()}.${ext}`;
    const { error } = await supabase().storage.from("media").upload(path, blob, { contentType: blob.type || "image/jpeg" });
    if (error) throw error;
    return supabase().storage.from("media").getPublicUrl(path).data.publicUrl;
  },

  /* ---------- Contas e acessos ---------- */

  async myAccess(): Promise<Access> {
    if (isDemo) return { admin: true, clients: [] };
    const { data, error } = await supabase().rpc("my_access");
    if (error) throw error;
    return data as Access;
  },

  async signOut() {
    if (!isDemo) await supabase().auth.signOut();
  },

  async inviteInfo(code: string): Promise<InviteInfo | null> {
    if (isDemo) return null;
    const { data, error } = await supabase().rpc("invite_info", { p_code: code });
    if (error) throw error;
    return (data as InviteInfo) ?? null;
  },

  async acceptInvite(code: string): Promise<string | null> {
    if (isDemo) return null;
    const { data, error } = await supabase().rpc("accept_invite", { p_code: code });
    if (error) throw error;
    return (data as string) ?? null;
  },

  async createInvite(clientId: string): Promise<string> {
    if (isDemo) return "convite-de-demonstracao";
    const { data, error } = await supabase().rpc("create_client_invite", { p_client_id: clientId });
    if (error) throw error;
    return data as string;
  },

  async clientAccess(clientId: string): Promise<ClientAccess> {
    if (isDemo) return { members: [], invites: [] };
    const { data, error } = await supabase().rpc("client_access", { p_client_id: clientId });
    if (error) throw error;
    return (data as ClientAccess) ?? { members: [], invites: [] };
  },

  async removeMember(clientId: string, userId: string) {
    if (isDemo) return;
    const { error } = await supabase().rpc("remove_client_member", { p_client_id: clientId, p_user_id: userId });
    if (error) throw error;
  },

  async revokeInvite(code: string) {
    if (isDemo) return;
    const { error } = await supabase().rpc("revoke_client_invite", { p_code: code });
    if (error) throw error;
  },

  /** portal do cliente logado */
  async memberPortal(clientId: string): Promise<SharedView | null> {
    if (isDemo) {
      const db = await readDB();
      const c = db.clients.find((x) => x.id === clientId);
      return c ? this.getShared(c.share_token) : null;
    }
    const { data, error } = await supabase().rpc("member_portal", { p_client_id: clientId });
    if (error) throw error;
    return (data as SharedView) ?? null;
  },

  async memberFeedback(postId: string, approve: boolean, text: string): Promise<void> {
    if (isDemo) {
      const db = await readDB();
      const p = db.posts.find((x) => x.id === postId);
      const c = db.clients.find((x) => x.id === p?.client_id);
      if (c) return this.clientFeedback(c.share_token, postId, approve, text);
      return;
    }
    const { error } = await supabase().rpc("member_post_feedback", { p_post_id: postId, p_approve: approve, p_comment: text });
    if (error) throw error;
  },

  /* ---------- Link do cliente ---------- */

  async getShared(shareToken: string): Promise<SharedView | null> {
    if (isDemo) {
      const db = await readDB();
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
      const db = await readDB();
      const client = db.clients.find((c) => c.share_token === shareToken);
      db.posts = db.posts.map((p) => {
        if (p.id !== postId || p.client_id !== client?.id) return p;
        const comments: Comment[] = text.trim()
          ? [...p.comments, { id: uid(), author: "cliente", text: text.trim(), at: new Date().toISOString() }]
          : p.comments;
        return { ...p, status: approve ? "aprovado" : "ajustes", comments };
      });
      const post = db.posts.find((p) => p.id === postId && p.client_id === client?.id);
      if (post && client) {
        const ev: DemoEvent = { id: uid(), client_id: client.id, post_id: post.id, kind: post.status as DemoEvent["kind"], comment: text.trim(), created_at: new Date().toISOString() };
        db.events = [ev, ...(db.events ?? [])].slice(0, 200);
      }
      await writeDB(db);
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
