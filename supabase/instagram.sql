begin;
alter table public.publicas alter column whatsapp drop not null;
-- Conserva los números existentes; los registros nuevos pueden omitirlos.
-- Los perfiles sin Instagram permanecen registrados pero no se muestran en la página.
commit;
