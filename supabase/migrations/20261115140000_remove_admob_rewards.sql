-- AdMob sunucu kalıntılarını kaldırır.
--
-- Reklam gelir yolu iptal edildi ve uygulamadan 1.2.0'da söküldü. Ödül için
-- tutulan -3 yolu ve admob_ssv_rewards tablosu artık kullanılmıyor.
-- increment_feature_usage yalnızca +1 kabul eder; p_amount parametresi mevcut
-- istemcilerle uyum için kalır. Kotayı azaltmayı engelleyen
-- guard_feature_usage_decrease tetikleyicisi yerinde kalır.
-- admob-ssv Edge Function'ı panelden/CLI ile ayrıca silinir.

create or replace function public.increment_feature_usage(
  p_user_id uuid,
  p_day date,
  p_field text,
  p_amount integer default 1
)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  new_value int;
begin
  if p_user_id is null then
    raise exception 'missing user';
  end if;

  if p_user_id is distinct from auth.uid()
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'unauthorized user';
  end if;

  if p_amount <> 1 then
    raise exception 'invalid amount';
  end if;

  if p_field not in ('filtered_coupon_count', 'report_count', 'lota_count') then
    raise exception 'invalid field: %', p_field;
  end if;

  insert into feature_usage_daily (user_id, day, filtered_coupon_count, report_count, lota_count)
  values (
    p_user_id,
    p_day,
    case when p_field = 'filtered_coupon_count' then 1 else 0 end,
    case when p_field = 'report_count' then 1 else 0 end,
    case when p_field = 'lota_count' then 1 else 0 end
  )
  on conflict (user_id, day) do update
  set
    filtered_coupon_count = feature_usage_daily.filtered_coupon_count
      + case when p_field = 'filtered_coupon_count' then 1 else 0 end,
    report_count = feature_usage_daily.report_count
      + case when p_field = 'report_count' then 1 else 0 end,
    lota_count = feature_usage_daily.lota_count
      + case when p_field = 'lota_count' then 1 else 0 end,
    updated_at = now()
  returning
    case
      when p_field = 'filtered_coupon_count' then filtered_coupon_count
      when p_field = 'report_count' then report_count
      else lota_count
    end
  into new_value;

  return new_value;
end;
$function$;

drop table if exists public.admob_ssv_rewards;
