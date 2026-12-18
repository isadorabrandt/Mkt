-- 005 · Índices nas chaves estrangeiras (recomendação do Supabase)
create index if not exists client_events_client_idx on public.client_events (client_id);
create index if not exists client_events_post_idx on public.client_events (post_id);
create index if not exists client_invites_created_by_idx on public.client_invites (created_by);
create index if not exists client_invites_used_by_idx on public.client_invites (used_by);
create index if not exists admin_codes_used_by_idx on public.admin_codes (used_by);
