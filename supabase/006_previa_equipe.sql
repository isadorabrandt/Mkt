-- 006 · A equipe também abre a tela do cliente (para conferir, mesmo com o link rápido desligado)
create or replace function public.member_portal(p_client_id uuid)
returns json
language sql
stable security definer
set search_path = ''
as $$
  select public.portal_json(p_client_id)
   where public.is_admin()
      or exists (select 1 from public.client_members where client_id = p_client_id and user_id = auth.uid());
$$;

create or replace function public.member_post_feedback(p_post_id uuid, p_approve boolean, p_comment text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.posts p
     set status = case when p_approve then 'aprovado' else 'ajustes' end,
         comments = case when coalesce(trim(p_comment), '') = '' then p.comments
           else p.comments || jsonb_build_array(jsonb_build_object(
             'id', gen_random_uuid()::text, 'author', case when public.is_admin() then 'agencia' else 'cliente' end, 'text', left(p_comment, 2000), 'at', now())) end
   where p.id = p_post_id
     and (public.is_admin()
          or exists (select 1 from public.client_members m where m.client_id = p.client_id and m.user_id = auth.uid()))
     and p.status in ('aprovacao', 'ajustes', 'aprovado');
$$;
