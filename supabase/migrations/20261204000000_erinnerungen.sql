-- Erinnerungen (Impfung, Wurmkur, Tierarzt …) mit Wiederholung.
-- Alle, die einen Hund verwalten, sehen und ändern seine Erinnerungen.
-- Einmal im Supabase SQL Editor ausführen (Anleitung: docs/SUPABASE-EINRICHTEN.md, Teil G).

create table public.reminders (
  id uuid primary key,
  dog_id uuid not null references public.dogs (id) on delete cascade,
  kind text not null check (kind in ('vaccination', 'deworming', 'parasites', 'vet', 'medication', 'groomer', 'physio', 'custom')),
  custom_label text not null default '' check (char_length(custom_label) <= 60),
  note text not null default '' check (char_length(note) <= 200),
  unit text not null check (unit in ('once', 'week', 'month', 'year')),
  every smallint not null default 1 check (every between 1 and 52),
  start_date date not null,
  done jsonb not null default '[]'::jsonb check (jsonb_typeof(done) = 'array' and jsonb_array_length(done) <= 30),
  -- Gelöschte Erinnerungen bleiben als "gelöscht" stehen, damit andere Geräte davon erfahren.
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  server_updated_at timestamptz not null default now()
);
create index reminders_dog_idx on public.reminders (dog_id);

create trigger reminders_touch before insert or update on public.reminders
for each row execute function public.touch_server_updated_at();

alter table public.reminders enable row level security;
revoke all on public.reminders from anon, authenticated;
grant select, insert on public.reminders to authenticated;
grant update (kind, custom_label, note, unit, every, start_date, done, deleted, updated_at) on public.reminders to authenticated;
create policy reminders_select on public.reminders for select to authenticated using (public.is_dog_member(dog_id));
create policy reminders_insert on public.reminders for insert to authenticated with check (public.is_dog_member(dog_id));
create policy reminders_update on public.reminders for update to authenticated
  using (public.is_dog_member(dog_id)) with check (public.is_dog_member(dog_id));

-- Anlegen oder ändern: die neuere Änderung gewinnt.
create function public.upsert_reminder(
  p_id uuid, p_dog_id uuid, p_kind text, p_custom_label text, p_note text, p_unit text, p_every smallint,
  p_start_date date, p_done jsonb, p_deleted boolean, p_created_at timestamptz, p_updated_at timestamptz
) returns public.reminders
language plpgsql security invoker set search_path = ''
as $$
declare
  result public.reminders;
begin
  insert into public.reminders as r (id, dog_id, kind, custom_label, note, unit, every, start_date, done, deleted, created_at, updated_at)
  values (p_id, p_dog_id, p_kind, p_custom_label, p_note, p_unit, p_every, p_start_date, coalesce(p_done, '[]'::jsonb), p_deleted,
          coalesce(p_created_at, now()), p_updated_at)
  on conflict (id) do update
    set kind = excluded.kind, custom_label = excluded.custom_label, note = excluded.note, unit = excluded.unit,
        every = excluded.every, start_date = excluded.start_date, done = excluded.done, deleted = excluded.deleted,
        updated_at = excluded.updated_at
    where r.updated_at < excluded.updated_at and r.dog_id = excluded.dog_id
  returning * into result;
  if result.id is null then
    select * into result from public.reminders where id = p_id;
  end if;
  if result.id is null then
    raise exception 'Kein Zugriff auf diese Erinnerung' using errcode = '42501';
  end if;
  return result;
end $$;

revoke all on function public.upsert_reminder from public, anon;
grant execute on function public.upsert_reminder to authenticated;
