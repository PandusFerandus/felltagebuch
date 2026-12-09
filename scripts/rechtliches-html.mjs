// Erzeugt nach dem Web-Build die Seiten für die Stores:
//   dist/impressum.html, dist/datenschutz.html, dist/konto-loeschen.html
// Die Texte kommen aus src/legal/rechtliches.json (wie in der App).
// Aufruf: node scripts/rechtliches-html.mjs [Zielordner]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] ?? join(root, 'dist');
const data = JSON.parse(readFileSync(join(root, 'src/legal/rechtliches.json'), 'utf8'));

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const a = data.anbieter;
const address = [a.name, a.zusatz, a.strasse, a.ort].map((l) => l.trim()).filter(Boolean);
const fill = (t) => t.replace(/\{email\}/g, a.email.trim()).replace(/\{stand\}/g, data.stand);
const linkMail = (html) => html.replace(esc(a.email.trim()), `<a href="mailto:${esc(a.email.trim())}">${esc(a.email.trim())}</a>`);

const nav = [
  ['impressum', 'Impressum'],
  ['datenschutz', 'Datenschutz'],
  ['konto-loeschen', 'Konto löschen'],
];

mkdirSync(out, { recursive: true });
for (const [id] of nav) {
  const page = data.seiten[id];
  const body = page.abschnitte
    .map((s) => {
      const phone = (a.telefon ?? '').trim();
      const paras = s.absaetze
        .filter((p) => p.trim() !== '{telefon}' || phone)
        .map((p) =>
          p.trim() === '{anbieter}'
            ? `<p>${address.map(esc).join('<br>')}</p>`
            : p.trim() === '{telefon}'
              ? `<p>Telefon: ${esc(phone)}</p>`
              : `<p>${linkMail(esc(fill(p)))}</p>`,
        )
        .join('\n');
      return `<section><h2>${esc(s.titel)}</h2>\n${paras}</section>`;
    })
    .join('\n');
  const links = nav.map(([nid, label]) => (nid === id ? `<strong>${label}</strong>` : `<a href="./${nid}.html">${label}</a>`)).join(' · ');
  const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.titel)} – Felltagebuch</title>
<style>
  body { margin: 0; background: #F0F6EF; color: #1C2E22; font: 16px/1.55 "Helvetica Neue", Helvetica, Arial, sans-serif; }
  main { max-width: 720px; margin: 0 auto; padding: 24px 16px 48px; }
  .brand { color: #2F6B45; font-weight: 800; }
  h1 { font-size: 28px; margin: 4px 0 16px; }
  section { background: #fff; border-radius: 20px; padding: 16px 18px; margin: 12px 0; }
  h2 { font-size: 18px; margin: 0 0 8px; }
  p { margin: 0 0 8px; }
  a { color: #2F6B45; }
  nav { color: #4F6356; font-size: 15px; }
</style></head>
<body><main>
<div class="brand">Felltagebuch</div>
<h1>${esc(page.titel)}</h1>
<nav>${links}</nav>
${body}
</main></body></html>
`;
  writeFileSync(join(out, `${id}.html`), html);
  console.log(`geschrieben: ${join(out, `${id}.html`)}`);
}
