/**
 * Liens vers Wahapedia, pour aider le joueur à lire une liste avant de poser son estimé.
 *
 * L'armée, le détachement et la liste sont du texte libre : on les rapproche de l'index
 * embarqué (lib/wahapedia/index.json, produit par `npm run wahapedia:sync`). Un lien
 * n'est proposé que si le rapprochement est sans ambiguïté — un lien faux coûte plus cher
 * qu'un lien absent : le joueur lirait la mauvaise fiche sans s'en douter.
 *
 * Module serveur : l'index pèse une centaine de kilo-octets, il ne doit pas partir dans le
 * navigateur. Les composants ne reçoivent que les liens calculés (`WahapediaLinks`).
 */
import index from "./index.json";

const SITE = "https://wahapedia.ru/";

interface Faction {
  id: string;
  name: string;
  path: string;
  detachments: readonly string[];
  units: readonly (readonly [string, string])[];
}

const FACTIONS = index.factions as unknown as readonly Faction[];

/** Morceau du champ détachement : un nom (lié s'il est reconnu) ou un séparateur. */
export interface DetachmentPart {
  text: string;
  url: string | null;
}

export interface WahapediaLinks {
  army: string | null;
  /**
   * Le champ détachement découpé, séparateurs compris : en 11e, une liste combine souvent
   * plusieurs détachements (« Assault Brethren, Ironstorm Spearhead, and Stormlance Task
   * Force »). Recollés, les morceaux redonnent la saisie à l'identique.
   */
  detachments: readonly DetachmentPart[];
  /** Ligne de liste, telle qu'affichée (sans espaces de bord) → fiche d'unité. */
  units: Readonly<Record<string, string>>;
}

/** Édition dont proviennent les liens. */
export const WAHAPEDIA_EDITION = index.edition;

/** Noms officiels des factions, pour l'autocomplétion de l'armée. */
export const WAHAPEDIA_FACTION_NAMES: readonly string[] = FACTIONS.map((faction) => faction.name);

/** Noms officiels des détachements, toutes factions confondues, pour l'autocomplétion. */
export const WAHAPEDIA_DETACHMENT_NAMES: readonly string[] = [
  ...new Set(FACTIONS.flatMap((faction) => faction.detachments)),
];

/**
 * Forme comparable d'un nom : sans accents, sans apostrophes, en minuscules, mots séparés
 * par une espace. « T’au », « T'au » et « tau » se rejoignent.
 */
export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Noms usuels d'une armée, en français comme en anglais, rattachés à l'identifiant de
 * faction de Wahapedia. Les chapitres de Space Marines n'ont pas de faction propre : leurs
 * fiches sont rangées sous « Space Marines ».
 *
 * Le nom officiel de chaque faction est reconnu sans figurer ici.
 */
const ALIASES: Readonly<Record<string, readonly string[]>> = {
  AoI: ["agents of the imperium", "agents imperiaux", "imperial agents"],
  AM: ["garde imperiale", "imperial guard", "astra militarum", "guard"],
  GC: [
    "gsc",
    "cultes genestealers",
    "culte genestealer",
    "genestealer cult",
    "genestealers cult",
    "genestealers cults",
  ],
  NEC: ["necron"],
  AE: ["eldar", "eldars", "aeldari", "craftworlds", "harlequins", "ynnari", "asuryani"],
  ORK: ["ork", "orques"],
  GK: ["chevaliers gris", "grey knight", "gk"],
  TAU: ["tau", "tau empire", "empire tau"],
  LoV: ["votann", "ligues de votann", "lov"],
  AdM: ["admech", "ad mech", "mechanicus", "adeptus mechanicus"],
  TS: ["tsons", "t sons", "mille fils", "thousand son"],
  DG: ["garde de la mort", "dg"],
  EC: ["emperors children", "enfants de l empereur", "ec"],
  WE: ["mangeurs de mondes", "world eater", "we"],
  QT: ["chevaliers du chaos", "chaos knight", "ck"],
  CD: ["demons du chaos", "daemons", "demons", "chaos daemon"],
  QI: ["chevaliers imperiaux", "imperial knight", "ik"],
  SM: [
    "space marine",
    "sm",
    "adeptus astartes",
    "ultramarines",
    "dark angels",
    "anges des tenebres",
    "blood angels",
    "anges sanglants",
    "space wolves",
    "loups de l espace",
    "black templars",
    "templiers noirs",
    "deathwatch",
    "imperial fists",
    "iron hands",
    "raven guard",
    "salamanders",
    "white scars",
    "crimson fists",
  ],
  TYR: ["tyranides", "tyranid", "nids"],
  AC: ["custodes", "custodiens", "adeptus custodes"],
  AS: ["sororitas", "soeurs de bataille", "sisters of battle", "sob", "adepta sororitas"],
  CSM: ["chaos space marine", "space marines du chaos", "csm"],
  DRU: ["eldars noirs", "dark eldar", "dark eldars", "drukhari"],
};

const FACTION_BY_NAME: ReadonlyMap<string, Faction> = (() => {
  const map = new Map<string, Faction>();
  for (const faction of FACTIONS) {
    map.set(normalizeName(faction.name), faction);
    for (const alias of ALIASES[faction.id] ?? []) {
      map.set(normalizeName(alias), faction);
    }
  }
  return map;
})();

/**
 * Faction désignée par une saisie libre.
 *
 * Correspondance exacte d'abord, puis nom contenu dans la saisie (« Space Marines
 * (Ultramarines) », « Necrons Hypercrypt ») : le plus long l'emporte. Les sigles courts
 * (« sm », « dg »…) ne valent qu'en correspondance exacte, pour ne pas surgir au milieu
 * d'un autre mot.
 */
export function findFaction(army: string): Faction | null {
  const key = normalizeName(army);
  if (key.length === 0) {
    return null;
  }

  const exact = FACTION_BY_NAME.get(key);
  if (exact) {
    return exact;
  }

  const padded = ` ${key} `;
  let found: { faction: Faction; length: number } | null = null;
  for (const [name, faction] of FACTION_BY_NAME) {
    if (name.length < 5 || !padded.includes(` ${name} `)) {
      continue;
    }
    if (!found || name.length > found.length) {
      found = { faction, length: name.length };
    }
  }
  return found?.faction ?? null;
}

/** Ancre d'un détachement sur la page de sa faction : « Marshal’s Household » → « Marshal-s-Household ». */
function anchor(name: string): string {
  return name.replace(/[^A-Za-z0-9]+/g, "-");
}

function detachmentUrl(faction: Faction, detachment: string): string | null {
  const key = normalizeName(detachment);
  if (key.length === 0) {
    return null;
  }
  const name = faction.detachments.find((candidate) => normalizeName(candidate) === key);
  return name ? `${SITE}${faction.path}/#${anchor(name)}` : null;
}

/**
 * Séparateurs entre détachements : virgule (éventuellement suivie de « and » / « et »),
 * « and », « et », « + », « & », « / ». Aucun nom de détachement n'en contient.
 */
const DETACHMENT_SEPARATOR = /(\s*,\s*(?:and|et)\s+|\s*[,+&\/]\s*|\s+(?:and|et)\s+)/i;

/**
 * Découpe le champ détachement et relie chaque nom reconnu. Un nom saisi en français
 * (« Lions de l'Empereur ») reste du texte : Wahapedia ne connaît que les noms anglais.
 * Les séparateurs, capturés par le découpage, ne correspondent à aucun détachement et
 * restent donc du texte eux aussi.
 */
export function detachmentParts(faction: Faction, detachment: string): DetachmentPart[] {
  return detachment
    .split(DETACHMENT_SEPARATOR)
    .filter((text) => text.length > 0)
    .map((text) => ({ text, url: detachmentUrl(faction, text) }));
}

/**
 * Nom d'unité extrait d'une ligne de liste, débarrassé de ce qui n'en fait pas partie :
 * effectif (« 20 Warriors », « 3x », « x3 »), points (« (110 points) », « [85pts] »),
 * équipement après deux-points (« Overlord: Voidscythe »).
 *
 * Renvoie null pour les lignes qui ne désignent pas une unité : équipement ou figurines
 * listés sous une unité (puces « • » des exports officiels), lignes trop longues pour
 * être un nom.
 */
export function unitNameFromLine(line: string): string | null {
  const trimmed = line.trim();
  if (trimmed.length === 0 || /^[•◦▪·]/.test(trimmed)) {
    return null;
  }

  const name = trimmed
    .replace(/^[-*–—+]\s*/, "")
    .split(/[:：]/)[0]!
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\b\d+\s*(pts?|points?)\b/gi, " ")
    .replace(/^\s*\d+\s*[x×]?\s+/i, "")
    .replace(/\s+[x×]\s*\d+\s*$|\s+\d+\s*[x×]\s*$/i, "")
    .replace(/[\s\-–—,.]+$/, "")
    .trim();

  return name.length >= 3 && name.length <= 60 ? name : null;
}

/** « Wraiths » répond à « Wraith », et inversement. */
function sameWord(a: string, b: string): boolean {
  return a === b || a === `${b}s` || b === `${a}s` || a === `${b}es` || b === `${a}es`;
}

/**
 * Fiche d'unité désignée par un nom saisi.
 *
 * Chaque mot saisi doit se retrouver dans le nom de la fiche : « Warriors » trouve
 * « Necron Warriors », « Imotekh » trouve « Imotekh the Stormlord ». Un nom identique
 * l'emporte ; sinon la fiche au nom le plus court, à condition qu'elle soit seule de sa
 * longueur — « Intercessors » désigne « Intercessor Squad » plutôt que « Heavy
 * Intercessor Squad ». À égalité, aucun lien.
 */
export function findUnitPath(faction: Faction, name: string): string | null {
  const query = normalizeName(name)
    .split(" ")
    .filter((word) => word.length > 0 && !/^\d+$/.test(word));
  if (query.length === 0) {
    return null;
  }

  const candidates: { words: string[]; path: string }[] = [];
  for (const [unitName, path] of faction.units) {
    const words = normalizeName(unitName).split(" ");
    if (words.join(" ") === query.join(" ")) {
      return path;
    }
    if (query.every((term) => words.some((word) => sameWord(word, term)))) {
      candidates.push({ words, path });
    }
  }

  if (candidates.length === 0) {
    return null;
  }
  const shortest = Math.min(...candidates.map((candidate) => candidate.words.length));
  const closest = candidates.filter((candidate) => candidate.words.length === shortest);
  return closest.length === 1 ? closest[0]!.path : null;
}

/** Liens d'une fiche de liste : armée, détachement et chaque ligne reconnue. */
export function wahapediaLinks(
  army: string,
  detachment: string | null | undefined,
  listContent: string | null | undefined,
): WahapediaLinks | null {
  const faction = findFaction(army);
  if (!faction) {
    return null;
  }

  const units: Record<string, string> = {};
  for (const raw of (listContent ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (line.length === 0 || line in units) {
      continue;
    }
    const name = unitNameFromLine(line);
    const path = name ? findUnitPath(faction, name) : null;
    if (path) {
      units[line] = `${SITE}${path}`;
    }
  }

  return {
    army: `${SITE}${faction.path}/`,
    detachments: detachment ? detachmentParts(faction, detachment) : [],
    units,
  };
}
