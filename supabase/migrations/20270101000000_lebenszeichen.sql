-- Felltagebuch: Lebenszeichen für den Server.
-- Supabase pausiert kostenlose Projekte ohne Datenbank-Aktivität nach etwa einer Woche.
-- Die GitHub Action "Server wachhalten" ruft deshalb mehrmals am Tag diese Funktion auf.
-- Sie merkt sich nur den Zeitpunkt des letzten Aufrufs (immer dieselbe eine Zeile)
-- und hat keinen Zugriff auf Hunde, Einträge oder Konten.

create table if not exists public.lebenszeichen (
  id boolean primary key default true check (id),
  zuletzt timestamptz not null default now()
);

alter table public.lebenszeichen enable row level security;
revoke all on public.lebenszeichen from public, anon, authenticated;

create or replace function public.lebenszeichen_senden()
returns timestamptz
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.lebenszeichen as l (id, zuletzt) values (true, now())
  on conflict (id) do update set zuletzt = excluded.zuletzt
  returning l.zuletzt;
$$;

revoke all on function public.lebenszeichen_senden() from public, authenticated;
grant execute on function public.lebenszeichen_senden() to anon;
