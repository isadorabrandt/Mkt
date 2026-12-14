export type PostFormat = "feed" | "carrossel" | "reels" | "stories";

export type PostStatus =
  | "rascunho" // só a agência vê
  | "aprovacao" // enviado para o cliente aprovar
  | "ajustes" // cliente pediu alterações
  | "aprovado" // cliente aprovou
  | "publicado"; // já está no Instagram

export interface Client {
  id: string;
  name: string;
  handle: string; // @ do Instagram, sem o @
  avatar_url: string | null;
  bio: string;
  followers: number;
  following: number;
  share_token: string;
  created_at: string;
}

export interface Post {
  id: string;
  client_id: string;
  date: string; // AAAA-MM-DD
  time: string | null; // HH:MM
  format: PostFormat;
  media: string[]; // URLs das imagens (1 = post simples; várias = carrossel)
  caption: string;
  status: PostStatus;
  notes: string; // anotações internas — o cliente não vê
  client_feedback: string; // comentário do cliente ao aprovar/pedir ajuste
  created_at: string;
}

export type NewClient = Omit<Client, "id" | "share_token" | "created_at">;
export type NewPost = Omit<Post, "id" | "created_at" | "client_feedback"> & {
  client_feedback?: string;
};

export interface SharedView {
  client: Client;
  posts: Post[];
}

export const FORMAT_LABEL: Record<PostFormat, string> = {
  feed: "Post",
  carrossel: "Carrossel",
  reels: "Reels",
  stories: "Stories",
};

export const STATUS_LABEL: Record<PostStatus, string> = {
  rascunho: "Rascunho",
  aprovacao: "Aguardando aprovação",
  ajustes: "Ajustes pedidos",
  aprovado: "Aprovado",
  publicado: "Publicado",
};

export const STATUS_STYLE: Record<PostStatus, string> = {
  rascunho: "bg-stone-200 text-stone-700",
  aprovacao: "bg-amber-100 text-amber-800",
  ajustes: "bg-rose-100 text-rose-800",
  aprovado: "bg-emerald-100 text-emerald-800",
  publicado: "bg-plum-100 text-plum-800",
};

export const STATUS_DOT: Record<PostStatus, string> = {
  rascunho: "bg-stone-400",
  aprovacao: "bg-amber-500",
  ajustes: "bg-rose-500",
  aprovado: "bg-emerald-500",
  publicado: "bg-plum-600",
};
