-- 004 · Avisos para a equipe quando o cliente aprova ou pede ajuste
-- Rode depois de schema.sql, 002_papeis.sql e 003_equipe_compartilhada.sql.

create table if not exists public.client_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  kind text not null check (kind in ('aprovado', 'ajustes')),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists client_events_created_idx on public.client_events (created_at desc);

alter table public.client_events enable row level security;

-- só a equipe lê; ninguém grava direto (quem grava é o gatilho abaixo)
grant select on public.client_events to authenticated;
drop policy if exists client_events_admin_read on public.client_events;
create policy client_events_admin_read on public.client_events
  for select using ((select public.is_admin()));

-- registra a resposta quando a etapa muda por ação do cliente (link ou conta),
-- e não quando a própria equipe muda a etapa
create or replace function public.log_client_feedback()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  last_comment jsonb;
begin
  if public.is_admin() then
    return new;
  end if;
  if new.status not in ('aprovado', 'ajustes') then
    return new;
  end if;
  -- comentário novo do cliente nesta mesma resposta
  if jsonb_array_length(coalesce(new.comments, '[]')) > jsonb_array_length(coalesce(old.comments, '[]')) then
    last_comment := new.comments -> (jsonb_array_length(new.comments) - 1);
  end if;
  if new.status is distinct from old.status or last_comment is not null then
    insert into public.client_events (client_id, post_id, kind, comment)
    values (new.client_id, new.id, new.status, coalesce(last_comment ->> 'text', ''));
  end if;
  return new;
end;
$$;

revoke all on function public.log_client_feedback() from public, anon, authenticated;

drop trigger if exists posts_client_feedback on public.posts;
create trigger posts_client_feedback
  after update of status, comments on public.posts
  for each row execute function public.log_client_feedback();
