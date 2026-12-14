begin;
create table if not exists public.cdf_config (
 id integer primary key check(id=1),
 titulo text not null default 'Publicas CDF' check(char_length(trim(titulo)) between 1 and 100),
 evento text not null default '' check(char_length(evento)<=120),
 fecha date,
 logo_url text not null default '' check(logo_url='' or logo_url like 'https://%'),
 mensaje text not null default '¡Hola! Quería consultar por las anticipadas.' check(char_length(trim(mensaje)) between 1 and 1000)
);
insert into public.cdf_config(id) values(1) on conflict do nothing;
alter table public.cdf_config enable row level security;
revoke all on public.cdf_config from anon,authenticated;
grant select on public.cdf_config to anon,authenticated;
grant update on public.cdf_config to authenticated;
drop policy if exists cdf_config_read on public.cdf_config;
create policy cdf_config_read on public.cdf_config for select to anon,authenticated using(true);
drop policy if exists cdf_config_edit on public.cdf_config;
create policy cdf_config_edit on public.cdf_config for update to authenticated
using(exists(select 1 from public.fiesta_admins where user_id=(select auth.uid())))
with check(exists(select 1 from public.fiesta_admins where user_id=(select auth.uid())));

create table if not exists public.cdf_clicks (
 id uuid primary key default gen_random_uuid(),
 publica_id uuid not null references public.publicas(id) on delete cascade,
 creado_at timestamptz not null default now()
);
create index if not exists cdf_clicks_publica_idx on public.cdf_clicks(publica_id);
alter table public.cdf_clicks enable row level security;
revoke all on public.cdf_clicks from anon,authenticated;
grant insert(publica_id) on public.cdf_clicks to anon,authenticated;
grant select on public.cdf_clicks to authenticated;
drop policy if exists cdf_click_add on public.cdf_clicks;
create policy cdf_click_add on public.cdf_clicks for insert to anon,authenticated
with check(exists(select 1 from public.publicas p where p.id=publica_id and p.activo));
drop policy if exists cdf_click_read on public.cdf_clicks;
create policy cdf_click_read on public.cdf_clicks for select to authenticated
using(exists(select 1 from public.fiesta_admins where user_id=(select auth.uid())));
create or replace function public.cdf_click_totals()
returns table(publica_id uuid,total bigint)
language sql stable security invoker set search_path=''
as $$ select c.publica_id,count(*) from public.cdf_clicks c group by c.publica_id $$;
revoke all on function public.cdf_click_totals() from public,anon,authenticated;
grant execute on function public.cdf_click_totals() to authenticated;

create or replace function public.cdf_reorder(ids uuid[])
returns void language plpgsql security invoker set search_path=''
as $$
begin
 if not exists(select 1 from public.fiesta_admins where user_id=(select auth.uid())) then
  raise exception 'Sin permiso de administración';
 end if;
 if ids is null or cardinality(ids) <> (select count(*) from public.publicas)
 or cardinality(ids) <> (select count(distinct x) from unnest(ids) x)
 or exists(select 1 from unnest(ids) x where not exists(select 1 from public.publicas p where p.id=x)) then
  raise exception 'La lista cambió. Actualizá antes de reordenar.';
 end if;
 update public.publicas p set orden=(u.pos-1)::integer
 from unnest(ids) with ordinality as u(id,pos) where p.id=u.id;
end $$;
revoke all on function public.cdf_reorder(uuid[]) from public,anon,authenticated;
grant execute on function public.cdf_reorder(uuid[]) to authenticated;
commit;
