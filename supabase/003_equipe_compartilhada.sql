-- =============================================================
-- Equipe compartilhada
--   Todas as administradoras (equipe) veem e editam todas as marcas e posts.
--   Clientes continuam vendo só a própria marca (nada muda para elas).
--   owner_id passa a registrar só quem criou; apagar a conta de uma pessoa
--   da equipe não apaga mais as marcas nem os posts.
-- Rode depois do 002_papeis.sql.
-- =============================================================

-- quem criou deixa de ser obrigatório: se a conta sair, os dados ficam
alter table public.clients alter column owner_id drop not null;
alter table public.posts   alter column owner_id drop not null;

alter table public.clients drop constraint if exists clients_owner_id_fkey;
alter table public.clients add constraint clients_owner_id_fkey
  foreign key (owner_id) references auth.users on delete set null;
alter table public.posts drop constraint if exists posts_owner_id_fkey;
alter table public.posts add constraint posts_owner_id_fkey
  foreign key (owner_id) references auth.users on delete set null;

-- dados: qualquer pessoa da equipe
drop policy if exists "clients_admin" on public.clients;
create policy "clients_admin" on public.clients for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "posts_admin" on public.posts;
create policy "posts_admin" on public.posts for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- -------------------------------------------------------------
-- Gestão de acessos: qualquer pessoa da equipe
create or replace function public.create_client_invite(p_client_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if not public.is_admin() or not exists (select 1 from public.clients where id = p_client_id) then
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
  where public.is_admin() and exists (select 1 from public.clients c where c.id = p_client_id);
$$;

create or replace function public.remove_client_member(p_client_id uuid, p_user_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.client_members m
   where m.client_id = p_client_id and m.user_id = p_user_id and public.is_admin();
$$;

create or replace function public.revoke_client_invite(p_code text)
returns void language sql security definer set search_path = '' as $$
  delete from public.client_invites i
   where i.code = p_code and i.used_by is null and public.is_admin();
$$;

-- as permissões de execução das funções continuam as do 002_papeis.sql
-- (create or replace mantém os grants existentes)
