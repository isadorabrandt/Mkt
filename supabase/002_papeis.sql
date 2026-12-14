-- =============================================================
-- Papéis de acesso
--   • Administradora (dona/equipe): só com código de ativação de uso único.
--   • Cliente: só por convite, vinculado a uma marca.
-- Ninguém consegue se tornar administradora pela API: a tabela de
-- administradoras não tem nenhuma permissão para usuários do site.
-- Rode depois do schema.sql.
-- =============================================================

create table if not exists public.admins (
  user_id    uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_codes (
  code       text primary key,
  used_by    uuid references auth.users on delete set null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.client_members (
  client_id  uuid not null references public.clients on delete cascade,
  user_id    uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (client_id, user_id)
);
create index if not exists client_members_user_idx on public.client_members (user_id);

create table if not exists public.client_invites (
  code       text primary key default replace(gen_random_uuid()::text, '-', ''),
  client_id  uuid not null references public.clients on delete cascade,
  created_by uuid references auth.users on delete set null,
  expires_at timestamptz not null default now() + interval '14 days',
  used_by    uuid references auth.users on delete set null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists client_invites_client_idx on public.client_invites (client_id);

alter table public.clients add column if not exists public_link boolean not null default true;

-- Sem acesso direto pela API: tudo passa pelas funções abaixo.
alter table public.admins         enable row level security;
alter table public.admin_codes    enable row level security;
alter table public.client_members enable row level security;
alter table public.client_invites enable row level security;
revoke all on public.admins, public.admin_codes, public.client_members, public.client_invites from anon, authenticated;

-- -------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Dados (clientes, posts, imagens): só administradoras, e só os próprios
drop policy if exists "clients_owner" on public.clients;
drop policy if exists "clients_admin" on public.clients;
create policy "clients_admin" on public.clients for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_admin()))
  with check (owner_id = (select auth.uid()) and (select public.is_admin()));

drop policy if exists "posts_owner" on public.posts;
drop policy if exists "posts_admin" on public.posts;
create policy "posts_admin" on public.posts for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.is_admin()))
  with check (owner_id = (select auth.uid()) and (select public.is_admin()));

drop policy if exists "media_upload_own_folder" on storage.objects;
create policy "media_upload_own_folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));

drop policy if exists "media_delete_own_folder" on storage.objects;
create policy "media_delete_own_folder" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_admin()));

-- -------------------------------------------------------------
-- Cadastro: aplica o código de administradora ou o convite de cliente
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_code   text;
  v_client uuid;
begin
  v_code := new.raw_user_meta_data ->> 'admin_code';
  if v_code is not null then
    update public.admin_codes set used_by = new.id, used_at = now()
     where code = v_code and used_by is null;
    if found then
      insert into public.admins (user_id) values (new.id) on conflict do nothing;
    end if;
  end if;

  v_code := new.raw_user_meta_data ->> 'invite';
  if v_code is not null then
    update public.client_invites set used_by = new.id, used_at = now()
     where code = v_code and used_by is null and expires_at > now()
     returning client_id into v_client;
    if v_client is not null then
      insert into public.client_members (client_id, user_id) values (v_client, new.id) on conflict do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Quem já tem conta e recebe convite de outra marca
create or replace function public.accept_invite(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_client uuid;
begin
  if auth.uid() is null then return null; end if;
  update public.client_invites set used_by = auth.uid(), used_at = now()
   where code = p_code and used_by is null and expires_at > now()
   returning client_id into v_client;
  if v_client is not null then
    insert into public.client_members (client_id, user_id) values (v_client, auth.uid()) on conflict do nothing;
  end if;
  return v_client;
end;
$$;

-- Nome e cores da marca para a página do convite (sem login)
create or replace function public.invite_info(p_code text)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object('name', c.name, 'handle', c.handle, 'avatar_url', c.avatar_url,
                           'primary', c.brand ->> 'primary', 'soft', c.brand ->> 'soft')
    from public.client_invites i join public.clients c on c.id = i.client_id
   where i.code = p_code and i.used_by is null and i.expires_at > now();
$$;

-- O que a pessoa logada pode acessar
create or replace function public.my_access()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'admin', exists (select 1 from public.admins where user_id = auth.uid()),
    'clients', coalesce((
      select json_agg(json_build_object('id', c.id, 'name', c.name, 'handle', c.handle,
                                        'avatar_url', c.avatar_url, 'brand', c.brand) order by c.name)
        from public.client_members m join public.clients c on c.id = m.client_id
       where m.user_id = auth.uid()
    ), '[]'::json)
  );
$$;

-- -------------------------------------------------------------
-- Conteúdo do portal (sem rascunhos e sem anotações internas)
create or replace function public.portal_json(p_client_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'client', json_build_object(
      'id', c.id, 'name', c.name, 'handle', c.handle, 'avatar_url', c.avatar_url,
      'bio', c.bio, 'link', c.link, 'followers', c.followers, 'following', c.following,
      'brand', c.brand, 'share_token', '', 'public_link', c.public_link, 'created_at', c.created_at
    ),
    'posts', coalesce((
      select json_agg(json_build_object(
        'id', p.id, 'client_id', p.client_id, 'date', p.date, 'time', p.time,
        'format', p.format, 'media', p.media, 'title', p.title, 'caption', p.caption,
        'first_comment', p.first_comment, 'pillar', p.pillar, 'status', p.status,
        'notes', '', 'comments', p.comments, 'created_at', p.created_at
      ) order by p.date)
      from public.posts p
      where p.client_id = c.id and p.status <> 'rascunho' and p.date is not null
    ), '[]'::json)
  )
  from public.clients c where c.id = p_client_id;
$$;
revoke execute on function public.portal_json(uuid) from public, anon, authenticated;

-- Link público (pode ser desligado por cliente)
create or replace function public.get_shared_calendar(p_token text)
returns json language sql stable security definer set search_path = '' as $$
  select public.portal_json(c.id) from public.clients c
   where c.share_token = p_token and c.public_link;
$$;

-- Portal do cliente logado
create or replace function public.member_portal(p_client_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select public.portal_json(p_client_id)
   where exists (select 1 from public.client_members where client_id = p_client_id and user_id = auth.uid());
$$;

-- Aprovação pelo link público
create or replace function public.client_post_feedback(p_token text, p_post_id uuid, p_approve boolean, p_comment text)
returns void language sql security definer set search_path = '' as $$
  update public.posts p
     set status = case when p_approve then 'aprovado' else 'ajustes' end,
         comments = case when coalesce(trim(p_comment), '') = '' then p.comments
           else p.comments || jsonb_build_array(jsonb_build_object(
             'id', gen_random_uuid()::text, 'author', 'cliente', 'text', left(p_comment, 2000), 'at', now())) end
    from public.clients c
   where p.id = p_post_id and p.client_id = c.id and c.share_token = p_token and c.public_link
     and p.status in ('aprovacao', 'ajustes', 'aprovado');
$$;

-- Aprovação pelo cliente logado
create or replace function public.member_post_feedback(p_post_id uuid, p_approve boolean, p_comment text)
returns void language sql security definer set search_path = '' as $$
  update public.posts p
     set status = case when p_approve then 'aprovado' else 'ajustes' end,
         comments = case when coalesce(trim(p_comment), '') = '' then p.comments
           else p.comments || jsonb_build_array(jsonb_build_object(
             'id', gen_random_uuid()::text, 'author', 'cliente', 'text', left(p_comment, 2000), 'at', now())) end
   where p.id = p_post_id
     and exists (select 1 from public.client_members m where m.client_id = p.client_id and m.user_id = auth.uid())
     and p.status in ('aprovacao', 'ajustes', 'aprovado');
$$;

-- -------------------------------------------------------------
-- Gestão de acessos (só a administradora dona da marca)
create or replace function public.create_client_invite(p_client_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if not exists (select 1 from public.clients c join public.admins a on a.user_id = c.owner_id
                  where c.id = p_client_id and c.owner_id = auth.uid()) then
    raise exception 'sem permissão';
  end if;
  insert into public.client_invites (client_id, created_by) values (p_client_id, auth.uid()) returning code into v_code;
  return v_code;
end;
$$;

create or replace function public.client_access(p_client_id uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'members', coalesce((select json_agg(json_build_object('user_id', u.id, 'email', u.email, 'since', m.created_at,
                                                           'last_sign_in', u.last_sign_in_at) order by m.created_at)
                           from public.client_members m join auth.users u on u.id = m.user_id
                          where m.client_id = p_client_id), '[]'::json),
    'invites', coalesce((select json_agg(json_build_object('code', i.code, 'expires_at', i.expires_at) order by i.created_at desc)
                           from public.client_invites i
                          where i.client_id = p_client_id and i.used_by is null and i.expires_at > now()), '[]'::json)
  )
  where exists (select 1 from public.clients c join public.admins a on a.user_id = c.owner_id
                 where c.id = p_client_id and c.owner_id = auth.uid());
$$;

create or replace function public.remove_client_member(p_client_id uuid, p_user_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.client_members m
   where m.client_id = p_client_id and m.user_id = p_user_id
     and exists (select 1 from public.clients c join public.admins a on a.user_id = c.owner_id
                  where c.id = p_client_id and c.owner_id = auth.uid());
$$;

create or replace function public.revoke_client_invite(p_code text)
returns void language sql security definer set search_path = '' as $$
  delete from public.client_invites i
   where i.code = p_code and i.used_by is null
     and exists (select 1 from public.clients c join public.admins a on a.user_id = c.owner_id
                  where c.id = i.client_id and c.owner_id = auth.uid());
$$;

-- Permissões das funções
revoke execute on function public.is_admin(), public.handle_new_user(), public.accept_invite(text), public.invite_info(text),
  public.my_access(), public.get_shared_calendar(text), public.member_portal(uuid),
  public.client_post_feedback(text, uuid, boolean, text), public.member_post_feedback(uuid, boolean, text),
  public.create_client_invite(uuid), public.client_access(uuid), public.remove_client_member(uuid, uuid),
  public.revoke_client_invite(text) from public, anon;

revoke execute on function public.handle_new_user() from authenticated;

grant execute on function public.invite_info(text), public.get_shared_calendar(text),
  public.client_post_feedback(text, uuid, boolean, text) to anon, authenticated;
grant execute on function public.is_admin(), public.accept_invite(text), public.my_access(), public.member_portal(uuid),
  public.member_post_feedback(uuid, boolean, text), public.create_client_invite(uuid), public.client_access(uuid),
  public.remove_client_member(uuid, uuid), public.revoke_client_invite(text) to authenticated;

-- -------------------------------------------------------------
-- Código de ativação da administradora (gere um aleatório e NÃO o salve no GitHub):
-- insert into public.admin_codes (code) values ('dona-<código aleatório>');
