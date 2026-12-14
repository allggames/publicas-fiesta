begin;
create table public.fiesta_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.publicas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(trim(nombre)) between 1 and 100),
  whatsapp text not null check (whatsapp ~ '^[1-9][0-9]{7,14}$'),
  instagram text not null default '' check (instagram ~ '^([A-Za-z0-9._]{1,30})?$'),
  foto_url text not null default '' check (foto_url = '' or foto_url like 'https://%'),
  activo boolean not null default false,
  orden integer not null default 0 check (orden >= 0),
  creado_at timestamptz not null default now()
);
alter table public.fiesta_admins enable row level security;
alter table public.publicas enable row level security;
revoke all on public.fiesta_admins, public.publicas from anon, authenticated;
grant select on public.fiesta_admins to authenticated;
grant select on public.publicas to anon, authenticated;
grant insert, update, delete on public.publicas to authenticated;
create policy "admin reads own membership" on public.fiesta_admins for select to authenticated using (user_id = (select auth.uid()));
create policy "everyone reads active promoters" on public.publicas for select to anon, authenticated using (activo);
create policy "admin reads all" on public.publicas for select to authenticated using (exists (select 1 from public.fiesta_admins a where a.user_id = (select auth.uid())));
create policy "admin inserts" on public.publicas for insert to authenticated with check (exists (select 1 from public.fiesta_admins a where a.user_id = (select auth.uid())));
create policy "admin updates" on public.publicas for update to authenticated using (exists (select 1 from public.fiesta_admins a where a.user_id = (select auth.uid()))) with check (exists (select 1 from public.fiesta_admins a where a.user_id = (select auth.uid())));
create policy "admin deletes" on public.publicas for delete to authenticated using (exists (select 1 from public.fiesta_admins a where a.user_id = (select auth.uid())));
create index publicas_orden_idx on public.publicas (orden,nombre,id);
commit;
-- Después de crear el usuario en Authentication > Users, ejecutar aparte:
-- insert into public.fiesta_admins (user_id)
-- select id from auth.users where email = 'TU_CORREO' on conflict do nothing;
