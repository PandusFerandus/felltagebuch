-- Hundeprofil erweitert: weitere Angaben (Fütterung, Medikamenten-Details, Krankheiten,
-- Chip-Nummer, Halter*innen) als ein JSON-Paket in der Spalte "details".
-- Einmal im Supabase SQL Editor ausführen (Anleitung: docs/SUPABASE-EINRICHTEN.md, Teil F).

alter table public.dogs
  add column details jsonb not null default '{}'::jsonb
  check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 10000);

grant update (details) on public.dogs to authenticated;

-- Neue Fassung mit p_details. Die alte Fassung ohne p_details bleibt bestehen,
-- damit ältere App-Versionen weiter funktionieren (sie lassen "details" unverändert).
create function public.upsert_dog(
  p_id uuid, p_name text, p_birthday date, p_breed text, p_medication text, p_food_type text, p_food_amount text,
  p_vet_practice text, p_vet_address text, p_vet_phone text, p_info text, p_details jsonb, p_photo text,
  p_created_at timestamptz, p_updated_at timestamptz
) returns public.dogs
language plpgsql security invoker set search_path = ''
as $$
declare
  result public.dogs;
begin
  if exists (select 1 from public.dogs where id = p_id) then
    update public.dogs d
       set name = p_name, birthday = p_birthday, breed = p_breed, medication = p_medication, food_type = p_food_type,
           food_amount = p_food_amount, vet_practice = p_vet_practice, vet_address = p_vet_address, vet_phone = p_vet_phone,
           info = p_info, details = coalesce(p_details, '{}'::jsonb), photo = p_photo, updated_at = p_updated_at
     where d.id = p_id and d.updated_at < p_updated_at;
  else
    insert into public.dogs (id, owner_id, name, birthday, breed, medication, food_type, food_amount, vet_practice,
                             vet_address, vet_phone, info, details, photo, created_at, updated_at)
    values (p_id, auth.uid(), p_name, p_birthday, p_breed, p_medication, p_food_type, p_food_amount, p_vet_practice,
            p_vet_address, p_vet_phone, p_info, coalesce(p_details, '{}'::jsonb), p_photo, coalesce(p_created_at, now()),
            p_updated_at);
  end if;
  select * into result from public.dogs where id = p_id;
  if result.id is null then
    raise exception 'Kein Zugriff auf diesen Hund' using errcode = '42501';
  end if;
  return result;
end $$;

revoke all on function public.upsert_dog(uuid, text, date, text, text, text, text, text, text, text, text, jsonb, text,
  timestamptz, timestamptz) from public, anon;
grant execute on function public.upsert_dog(uuid, text, date, text, text, text, text, text, text, text, text, jsonb, text,
  timestamptz, timestamptz) to authenticated;
