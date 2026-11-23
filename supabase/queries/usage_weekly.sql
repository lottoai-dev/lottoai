-- Haftalık kullanım özeti (app_events). Supabase SQL editöründe ya da
-- service_role ile çalıştırılır; istemci bu tabloyu okuyamaz.
-- Geliştirme olayları (is_dev) dahil edilmez. Gün sınırları Türkiye saatiyle.

with ev as (
  select install_id, name, props, platform,
         (occurred_at at time zone 'Europe/Istanbul')::date as day
  from app_events
  where not is_dev
),
first_seen as (
  select install_id, min(day) as d0, min(platform) as platform
  from ev group by install_id
),
active_days as (
  select distinct install_id, day from ev where name = 'session_start'
)
-- 1) Yeni kurulumlar ve geri dönüş (1., 7., 30. gün)
select 'retention' as section,
       to_char(date_trunc('week', f.d0), 'YYYY-MM-DD') as week,
       count(*) as new_installs,
       round(100.0 * count(*) filter (where exists (
         select 1 from active_days a where a.install_id = f.install_id and a.day = f.d0 + 1)) / count(*), 1) as d1_pct,
       round(100.0 * count(*) filter (where exists (
         select 1 from active_days a where a.install_id = f.install_id and a.day between f.d0 + 7 and f.d0 + 13)) / count(*), 1) as w1_pct,
       round(100.0 * count(*) filter (where exists (
         select 1 from active_days a where a.install_id = f.install_id and a.day between f.d0 + 28 and f.d0 + 34)) / count(*), 1) as d30_pct
from first_seen f
group by 2
order by 2 desc
limit 8;

-- 2) Son 7 gün: olay sayıları ve kaç farklı kurulumdan geldiği
-- select name, count(*) as events, count(distinct install_id) as installs
-- from app_events
-- where not is_dev and occurred_at > now() - interval '7 days'
-- group by name order by events desc;

-- 3) Son 30 gün: Pro hunisi (nereden açıldı → satın alma)
-- select props->>'from' as source,
--        count(*) filter (where name = 'paywall_viewed') as views,
--        count(distinct install_id) filter (where name = 'paywall_viewed') as viewers
-- from app_events
-- where not is_dev and occurred_at > now() - interval '30 days' and name = 'paywall_viewed'
-- group by 1 order by views desc;
-- select name, count(*) from app_events
-- where not is_dev and occurred_at > now() - interval '30 days'
--   and name in ('purchase_started', 'purchase_completed', 'purchase_cancelled', 'quota_exhausted')
-- group by name;
