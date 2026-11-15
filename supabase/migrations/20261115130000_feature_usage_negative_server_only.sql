-- Ödül (-3) yalnızca sunucudan verilebilir.
--
-- increment_feature_usage, AdMob ödülü için p_amount = -3 kabul ediyordu ve
-- kullanıcının kendi oturumuyla da çağrılabiliyordu. guard_feature_usage_decrease
-- tetikleyicisi yalnız UPDATE'te çalıştığı için günün ilk satırı -3 ile
-- oluşturulabiliyor, uygulama dışından istek atan biri her gün her özellik için
-- 3 ek hak alabiliyordu. Eksi değer artık yalnız service_role (admob-ssv) için.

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
  is_service boolean := coalesce(auth.jwt() ->> 'role', '') = 'service_role';
begin
  if p_user_id is null then
    raise exception 'missing user';
  end if;

  if p_user_id is distinct from auth.uid() and not is_service then
    raise exception 'unauthorized user';
  end if;

  if p_amount not in (1, -3) then
    raise exception 'invalid amount';
  end if;

  if p_amount < 0 and not is_service then
    raise exception 'rewards are granted by the server only';
  end if;

  if p_field not in ('filtered_coupon_count', 'report_count', 'lota_count') then
    raise exception 'invalid field: %', p_field;
  end if;

  insert into feature_usage_daily (user_id, day, filtered_coupon_count, report_count, lota_count)
  values (
    p_user_id,
    p_day,
    case when p_field = 'filtered_coupon_count' then p_amount else 0 end,
    case when p_field = 'report_count' then p_amount else 0 end,
    case when p_field = 'lota_count' then p_amount else 0 end
  )
  on conflict (user_id, day) do update
  set
    filtered_coupon_count = feature_usage_daily.filtered_coupon_count
      + case when p_field = 'filtered_coupon_count' then p_amount else 0 end,
    report_count = feature_usage_daily.report_count
      + case when p_field = 'report_count' then p_amount else 0 end,
    lota_count = feature_usage_daily.lota_count
      + case when p_field = 'lota_count' then p_amount else 0 end,
    updated_at = now()
  returning
    case
      when p_field = 'filtered_coupon_count' then filtered_coupon_count
      when p_field = 'report_count' then report_count
      else lota_count
    end
  into new_value;

  if new_value < -15 then
    raise exception 'daily reward limit exceeded';
  end if;

  return new_value;
end;
$function$;
