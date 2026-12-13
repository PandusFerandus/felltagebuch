-- Felltagebuch: Prüfen, ob es zu einer E-Mail-Adresse schon ein Konto gibt.
-- Wird bei "Passwort vergessen" genutzt, damit die App sagen kann,
-- dass es zu dieser Adresse noch kein Konto gibt.
-- Die Funktion verrät nur ja/nein – keine Namen oder andere Daten.

create or replace function public.email_registered(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where lower(u.email) = lower(trim(p_email))
  );
$$;

revoke all on function public.email_registered(text) from public;
grant execute on function public.email_registered(text) to anon, authenticated;
