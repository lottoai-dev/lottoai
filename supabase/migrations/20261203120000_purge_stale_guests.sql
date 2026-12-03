-- Misafir (anonim) hesaplar: 180 gün boyunca uygulama açılmazsa sil.
-- Uygulama her açılışta registerPushToken ile push_tokens.updated_at'i yeniler;
-- token yoksa hesabın oluşturulma tarihi esas alınır. push_tokens ve notifications
-- auth.users'a ON DELETE CASCADE ile bağlı.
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

  delete from auth.users u
   where u.is_anonymous
     and u.created_at < now() - interval '180 days'
     and not exists (
       select 1 from push_tokens p
        where p.user_id = u.id
          and p.updated_at >= now() - interval '180 days'
     );
end;
$function$;

revoke execute on function public.purge_old_records() from public, anon, authenticated;
