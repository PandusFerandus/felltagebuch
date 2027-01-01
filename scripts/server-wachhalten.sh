#!/usr/bin/env bash
# Schickt ein Lebenszeichen an die Supabase-Datenbank, damit sie nicht pausiert.
# Adresse und öffentlicher Schlüssel stehen in src/config.ts (kein Geheimnis).
set -uo pipefail
cd "$(dirname "$0")/.."

wert() { sed -n "s/^export const $1: string = '\(.*\)';.*/\1/p" src/config.ts; }
URL=$(wert SUPABASE_URL)
KEY=$(wert SUPABASE_PUBLISHABLE_KEY)
if [ -z "$URL" ] || [ -z "$KEY" ]; then
  echo "::error::Adresse oder Schlüssel in src/config.ts nicht gefunden."
  exit 1
fi

ANTWORT=$(mktemp)
trap 'rm -f "$ANTWORT"' EXIT
for VERSUCH in 1 2 3; do
  STATUS=$(curl -sS --max-time 30 -o "$ANTWORT" -w '%{http_code}' -X POST \
    -H "apikey: $KEY" -H 'Content-Type: application/json' -d '{}' \
    "$URL/rest/v1/rpc/lebenszeichen_senden")
  if [ "$STATUS" = 200 ]; then
    echo "Server ist wach. Lebenszeichen gespeichert: $(cat "$ANTWORT")"
    exit 0
  fi
  echo "Versuch $VERSUCH: Status $STATUS $(head -c 300 "$ANTWORT")"
  [ "$STATUS" = 404 ] && break
  [ "$VERSUCH" -lt 3 ] && sleep "${WARTEN:-20}"
done

if [ "$STATUS" = 404 ]; then
  echo "::error::Die Datenbank kennt das Lebenszeichen noch nicht. Bitte das Update aus docs/SUPABASE-EINRICHTEN.md (Server wachhalten) ausführen."
else
  echo "::error::Supabase antwortet nicht richtig. Vielleicht ist das Projekt pausiert: im Supabase-Dashboard öffnen und auf Restore/Resume klicken."
fi
exit 1
