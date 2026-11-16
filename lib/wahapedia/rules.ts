/**
 * Liens vers les règles de mission sur Wahapedia : cartes de mission primaire, tableau des
 * dispositions, layouts de table.
 *
 * Le pack retenu est Warhammer Teams, celui des événements par équipes : il reprend les
 * missions du Mission Deck de Chapter Approved et fixe trois layouts de table (A, B, C)
 * par paire de dispositions.
 *
 * Module importable côté client : il ne lit que layouts.json (quelques kilo-octets),
 * jamais l'index des fiches. Les deux fichiers sont produits par `npm run wahapedia:sync`,
 * et un test vérifie qu'ils restent sur la même édition.
 *
 * Le générateur de mission de Wahapedia n'accepte aucun paramètre et les cartes n'ont pas
 * d'ancre propre. Pour viser une carte précise, on ajoute à l'ancre de section un
 * « text fragment » (`:~:text=`) : le navigateur fait défiler jusqu'au nom de la carte et
 * le surligne. Un navigateur qui ne le gère pas s'arrête en haut de la page.
 */
import data from "./layouts.json";

const SITE = "https://wahapedia.ru/";
const PACK = `${SITE}${data.pack}`;
const LAYOUTS = data.layouts as Readonly<Record<string, Readonly<Record<string, string>>>>;

export const WAHAPEDIA_RULES_EDITION = data.edition;

/** Encodage d'un terme de text fragment : `-`, `,` et `&` y ont un sens réservé. */
function fragmentTerm(text: string): string {
  return encodeURIComponent(text).replace(/-/g, "%2D");
}

/**
 * Carte d'une mission primaire. Le suffixe « Primary Mission » écarte les mentions du nom
 * ailleurs dans la page (tableau des dispositions, générateur) : seule la carte l'écrit
 * juste après le nom.
 */
export function missionCardUrl(missionName: string): string {
  return `${PACK}#Primary-Mission-deck:~:text=${fragmentTerm(missionName)},-${fragmentTerm("Primary Mission")}`;
}

/** Tableau croisant les dispositions des deux joueurs. */
export const DISPOSITION_TABLE_URL = `${PACK}#Force-Disposition-Cards`;

/** Explications communes aux layouts (légende, décors, empreintes). */
export const TERRAIN_LAYOUTS_URL = `${PACK}#Terrain-Layouts`;

export interface TerrainLayout {
  /** « A », « B » ou « C ». */
  label: string;
  url: string;
}

/**
 * Les layouts de table d'un affrontement. Ils dépendent de la paire de dispositions, pas
 * de son ordre : Take and Hold contre Disruption et Disruption contre Take and Hold se
 * jouent sur les mêmes tables. Vide tant qu'une des deux dispositions manque.
 */
export function terrainLayoutsFor(
  ours: string | null | undefined,
  theirs: string | null | undefined,
): TerrainLayout[] {
  if (!ours || !theirs) {
    return [];
  }
  const letters = LAYOUTS[[ours, theirs].sort().join("|")] ?? {};
  return Object.entries(letters).map(([label, path]) => ({ label, url: `${SITE}${path}` }));
}
