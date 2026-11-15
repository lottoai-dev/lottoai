-- Çekiliş metinlerini tek biçime getirir ve elle girişte aynı biçimi korur.
--
-- 11.05.2026 öncesi tarihler "23/02/2022", sonrası "24.06.2026" biçimindeydi;
-- uygulama ekranda ikisini karışık gösteriyordu. İki Çılgın Sayısal satırında
-- da sayıların sonunda boşluk vardı. Çekilişler elle girildiği için tetikleyici
-- artık her kayıtta tarihi "GG.AA.YYYY" yapar ve sayıların baş/son boşluğunu siler.
-- UPDATE, on_draw_insert (yalnız INSERT) tetikleyicisini çalıştırmaz: bildirim gitmez.

create or replace function public.set_draw_date_parsed()
returns trigger
language plpgsql
as $function$
begin
  new.draw_date := replace(btrim(new.draw_date), '/', '.');
  new.numbers := btrim(new.numbers);
  new.draw_date_parsed := to_date(new.draw_date, 'DD.MM.YYYY');
  return new;
end;
$function$;

update public.draws
set draw_date = replace(btrim(draw_date), '/', '.'),
    numbers = btrim(numbers)
where draw_date like '%/%'
   or draw_date <> btrim(draw_date)
   or numbers <> btrim(numbers);
