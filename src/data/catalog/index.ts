import type { CategoryId, SelectedItem, Species } from '../types';
import { dogCatalog, dogRenamedItems, type Category } from './dog';

export type { Category } from './dog';

/** Punktekatalog je Tierart. Weitere Tierarten kommen später hier dazu. */
const catalogs: Record<Species, Category[]> = {
  dog: dogCatalog,
};

export function catalogFor(species: Species): Category[] {
  return catalogs[species];
}

const renamed: Record<Species, Partial<Record<CategoryId, Record<string, string>>>> = {
  dog: dogRenamedItems,
};

/** Neuer Name eines umbenannten Punktes, sonst der Name unverändert. */
export function currentLabel(species: Species, category: CategoryId, label: string): string {
  const map = renamed[species][category];
  if (!map) return label;
  const wanted = label.toLocaleLowerCase('de');
  const hit = Object.keys(map).find((old) => old.toLocaleLowerCase('de') === wanted);
  return hit ? map[hit] : label;
}

/** Stellt alte Punktnamen auf die neuen um (doppelte fallen weg). Gibt bei keiner Änderung dieselbe Liste zurück. */
export function renameOldItems(species: Species, items: SelectedItem[]): SelectedItem[] {
  if (!items.some((i) => currentLabel(species, i.category, i.label) !== i.label)) return items;
  const out: SelectedItem[] = [];
  for (const i of items) {
    const next = { category: i.category, label: currentLabel(species, i.category, i.label) };
    if (!out.some((o) => o.category === next.category && o.label === next.label)) out.push(next);
  }
  return out;
}

/** Kategorien, zu denen an einem Tag mindestens ein Punkt ausgewählt ist, in Katalog-Reihenfolge. */
export function categoriesOf(species: Species, items: SelectedItem[]): Category[] {
  const used = new Set<CategoryId>(items.map((i) => i.category));
  return catalogFor(species).filter((c) => used.has(c.id));
}

/** Textzeilen wie "Haut & Ohren: Juckreiz, Pfoten lecken", gruppiert nach Kategorie. */
export function itemLines(species: Species, items: SelectedItem[]): string[] {
  return catalogFor(species)
    .map((c) => ({ c, labels: items.filter((i) => i.category === c.id).map((i) => i.label) }))
    .filter((g) => g.labels.length > 0)
    .map((g) => `${g.c.short}: ${g.labels.join(', ')}`);
}
