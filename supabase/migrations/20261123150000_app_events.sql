-- Kimliksiz kullanım ölçümü (1.2.2).
--
-- Uygulama telefonda rastgele bir kurulum kimliği (install_id) üretir; olaylar
-- hesaba, e-postaya ya da cihaz kimliğine bağlanmaz. İstemci yalnızca ekleyebilir,
-- okuyamaz; raporlar service_role ile çekilir. Kayıtlar 180 gün sonra silinir.

create table public.app_events (
  id bigint generated always as identity primary key,
  install_id uuid not null,
  name text not null check (name ~ '^[a-z][a-z_]{1,39}$'),
  props jsonb not null default '{}'::jsonb
    check (jsonb_typeof(props) = 'object' and pg_column_size(props) <= 1000),
  app_version text check (char_length(app_version) <= 20),
  platform text check (platform in ('ios', 'android', 'web')),
  is_dev boolean not null default false,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now()
);

comment on table public.app_events is
  'Kimliksiz kullanım olayları. install_id telefonda rastgele üretilir; hesaba bağlanmaz. 180 gün tutulur.';

create index app_events_occurred_at_idx on public.app_events (occurred_at);
create index app_events_install_idx on public.app_events (install_id, occurred_at);
create index app_events_name_idx on public.app_events (name, occurred_at);

alter table public.app_events enable row level security;

-- İstemci tabloyu okuyamadığı için hız sınırı sayımı security definer ile yapılır.
create function public.app_events_recent_count(p_install_id uuid)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $function$
  select count(*)::int from app_events
   where install_id = p_install_id
     and received_at > now() - interval '1 hour';
$function$;

revoke execute on function public.app_events_recent_count(uuid) from public;
grant execute on function public.app_events_recent_count(uuid) to anon, authenticated;

-- Yalnızca ekleme. Zaman damgası makul aralıkta olmalı (çevrimdışı kuyruk en
-- fazla 7 gün bekletir) ve bir kurulum saatte en fazla 500 olay gönderebilir.
create policy app_events_insert on public.app_events
  for insert to anon, authenticated
  with check (
    occurred_at >= now() - interval '7 days'
    and occurred_at <= now() + interval '5 minutes'
    and public.app_events_recent_count(install_id) < 500
  );

revoke all on public.app_events from anon, authenticated;
grant insert on public.app_events to anon, authenticated;

-- Saklama süresi: mevcut temizlik işine eklenir.
create or replace function public.purge_old_records()
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  delete from notifications
   where (is_read and created_at < now() - interval '30 days')
      or created_at < now() - interval '90 days';

  delete from ai_conversations
   where created_at < now() - interval '90 days';

  delete from app_logs
   where "timestamp" < now() - interval '30 days';

  delete from revenuecat_events
   where received_at < now() - interval '180 days';

  delete from app_events
   where received_at < now() - interval '180 days';
end;
$function$;

-- Temizlik işini yalnızca sunucu (cron / service_role) çalıştırabilsin.
revoke execute on function public.purge_old_records() from public, anon, authenticated;
