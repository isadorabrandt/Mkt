-- =============================================================
-- Planner de Conteúdo — estrutura do banco (Supabase)
-- Cole tudo no SQL Editor do Supabase e clique em "Run".
-- =============================================================

-- Clientes (marcas atendidas)
create table if not exists public.clients (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name         text not null,
  handle       text not null default '',
  avatar_url   text,
  bio          text not null default '',
  followers    integer not null default 0,
  following    integer not null default 0,
  share_token  text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at   timestamptz not null default now()
);

-- Posts planejados
create table if not exists public.posts (
  id               uuid primary key default gen_random_uuid(),
  client_id        uuid not null references public.clients on delete cascade,
  owner_id         uuid not null default auth.uid() references auth.users on delete cascade,
  date             date not null,
  time             text,
  format           text not null default 'feed'
                     check (format in ('feed','carrossel','reels','stories')),
  media            text[] not null default '{}',
  caption          text not null default '',
  status           text not null default 'rascunho'
                     check (status in ('rascunho','aprovacao','ajustes','aprovado','publicado')),
  notes            text not null default '',
  client_feedback  text not null default '',
  created_at       timestamptz not null default now()
);

create index if not exists posts_client_date_idx on public.posts (client_id, date);

-- Segurança: cada usuária da agência só vê os próprios dados
alter table public.clients enable row level security;
alter table public.posts   enable row level security;

drop policy if exists "clients_owner" on public.clients;
create policy "clients_owner" on public.clients
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "posts_owner" on public.posts;
create policy "posts_owner" on public.posts
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- -------------------------------------------------------------
-- Link público do cliente: leitura pelo token (sem login).
-- Não devolve rascunhos nem anotações internas.
-- -------------------------------------------------------------
create or replace function public.get_shared_calendar(p_token text)
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object(
    'client', json_build_object(
      'id', c.id, 'name', c.name, 'handle', c.handle, 'avatar_url', c.avatar_url,
      'bio', c.bio, 'followers', c.followers, 'following', c.following,
      'share_token', c.share_token, 'created_at', c.created_at
    ),
    'posts', coalesce((
      select json_agg(json_build_object(
        'id', p.id, 'client_id', p.client_id, 'date', p.date, 'time', p.time,
        'format', p.format, 'media', p.media, 'caption', p.caption, 'status', p.status,
        'notes', '', 'client_feedback', p.client_feedback, 'created_at', p.created_at
      ) order by p.date)
      from public.posts p
      where p.client_id = c.id and p.status <> 'rascunho'
    ), '[]'::json)
  )
  from public.clients c
  where c.share_token = p_token;
$$;

-- Cliente aprova ou pede ajuste em um post (sem login, validado pelo token)
create or replace function public.client_post_feedback(
  p_token text, p_post_id uuid, p_approve boolean, p_comment text
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.posts p
     set status = case when p_approve then 'aprovado' else 'ajustes' end,
         client_feedback = coalesce(left(p_comment, 2000), '')
    from public.clients c
   where p.id = p_post_id
     and p.client_id = c.id
     and c.share_token = p_token
     and p.status in ('aprovacao', 'ajustes', 'aprovado');
$$;

grant execute on function public.get_shared_calendar(text) to anon, authenticated;
grant execute on function public.client_post_feedback(text, uuid, boolean, text) to anon, authenticated;

-- -------------------------------------------------------------
-- Armazenamento das imagens (bucket público "media")
-- -------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists "media_upload_own_folder" on storage.objects;
create policy "media_upload_own_folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_delete_own_folder" on storage.objects;
create policy "media_delete_own_folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
