export type PostFormat = "feed" | "carrossel" | "reels" | "stories";

export type PostStatus =
  | "rascunho" // só a agência vê
  | "aprovacao" // enviado para o cliente aprovar
  | "ajustes" // cliente pediu alterações
  | "aprovado" // cliente aprovou
  | "publicado"; // já está no Instagram

export interface Pillar {
  id: string;
  name: string;
  color: string;
}

export interface Swatch {
  name: string;
  hex: string;
}

export interface HashtagGroup {
  id: string;
  name: string;
  tags: string;
}

export interface Brand {
  primary: string; // cor principal (tinge a interface do cliente)
  soft: string; // cor clara de apoio
  palette: Swatch[];
  fonts: { role: string; name: string }[];
  voice: string; // tom de voz
  logos: string[];
  pillars: Pillar[];
  hashtags: HashtagGroup[];
}

export interface Client {
  id: string;
  name: string;
  handle: string;
  avatar_url: string | null;
  bio: string;
  link: string;
  followers: number;
  following: number;
  brand: Brand;
  share_token: string;
  public_link?: boolean; // link sem login ligado/desligado
  created_at: string;
}

/** resposta do cliente (aprovou ou pediu ajuste), para os avisos da equipe */
export interface ClientEvent {
  id: string;
  client_id: string;
  post_id: string | null;
  kind: "aprovado" | "ajustes";
  comment: string;
  created_at: string;
  client: Pick<Client, "id" | "name" | "avatar_url"> | null;
  post: Pick<Post, "id" | "title" | "caption" | "media" | "date"> | null;
}

export interface Comment {
  id: string;
  author: "agencia" | "cliente";
  text: string;
  at: string;
}

export interface Post {
  id: string;
  client_id: string;
  date: string | null; // AAAA-MM-DD — sem data = banco de ideias
  time: string | null; // HH:MM
  format: PostFormat;
  media: string[];
  title: string; // nome interno curto
  caption: string;
  first_comment: string;
  pillar: string | null; // id do pilar
  status: PostStatus;
  notes: string; // interno
  comments: Comment[];
  created_at: string;
}

export type NewClient = Omit<Client, "id" | "share_token" | "created_at">;
export type PostInput = Omit<Post, "id" | "created_at"> & { id?: string };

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

export const STATUS_ORDER: PostStatus[] = ["rascunho", "aprovacao", "ajustes", "aprovado", "publicado"];

export const STATUS_LABEL: Record<PostStatus, string> = {
  rascunho: "Rascunho",
  aprovacao: "Em aprovação",
  ajustes: "Ajustes pedidos",
  aprovado: "Aprovado",
  publicado: "Publicado",
};

/** cor de cada status (usada em pontos, barras e colunas) */
export const STATUS_COLOR: Record<PostStatus, string> = {
  rascunho: "#8E8E93",
  aprovacao: "#FF9F0A",
  ajustes: "#FF375F",
  aprovado: "#34C759",
  publicado: "#007AFF",
};

export const DEFAULT_PILLARS: Pillar[] = [
  { id: "educativo", name: "Educativo", color: "#8E7CC3" },
  { id: "servicos", name: "Serviços", color: "#D48B6A" },
  { id: "conexao", name: "Conexão", color: "#E07A9A" },
  { id: "bastidores", name: "Bastidores", color: "#5E9C8F" },
  { id: "institucional", name: "Institucional", color: "#5B6475" },
];

export const emptyBrand = (): Brand => ({
  primary: "#3A2D4B",
  soft: "#ECE7F3",
  palette: [],
  fonts: [],
  voice: "",
  logos: [],
  pillars: DEFAULT_PILLARS.map((p) => ({ ...p })),
  hashtags: [],
});

/** o que a pessoa logada pode acessar */
export interface Access {
  admin: boolean;
  clients: Pick<Client, "id" | "name" | "handle" | "avatar_url" | "brand">[];
}

export interface ClientAccess {
  members: { user_id: string; email: string; since: string; last_sign_in: string | null }[];
  invites: { code: string; expires_at: string }[];
}

export interface InviteInfo {
  name: string;
  handle: string;
  avatar_url: string | null;
  primary: string | null;
  soft: string | null;
}

/** @ do Instagram; sem @ cadastrado, um apelido feito do nome ("Sutil Nail Studio" → "sutilnailstudio") */
export function handleOf(c: { handle?: string | null; name: string }) {
  const h = c.handle?.trim().replace(/^@/, "");
  if (h) return h;
  return c.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9._]+/g, "").slice(0, 30) || "perfil";
}
