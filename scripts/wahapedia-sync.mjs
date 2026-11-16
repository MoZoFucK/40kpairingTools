#!/usr/bin/env node
/**
 * Synchronise l'index Wahapedia embarqué dans l'application.
 *
 *   node scripts/wahapedia-sync.mjs [édition]      (par défaut : wh40k11ed)
 *
 * Wahapedia publie ses données sous forme de CSV (page « Data Export ») et encourage les
 * outils tiers à s'en servir. On n'en garde que ce qu'il faut pour construire des liens :
 * le nom et l'adresse des factions, des fiches d'unité et des détachements, et celle des
 * images de layout de table du pack Warhammer Teams. Aucun texte de règle n'est recopié :
 * l'application renvoie vers le site, elle ne le reproduit pas.
 *
 * Les fichiers produits (lib/wahapedia/index.json et layouts.json) sont versionnés :
 * l'application n'appelle jamais Wahapedia à l'exécution. Relancer ce script à chaque
 * sortie de codex ou de nouvelle édition.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const EDITION = process.argv[2] ?? "wh40k11ed";
const BASE = `https://wahapedia.ru/${EDITION}`;
const ROOT = "https://wahapedia.ru/";
const OUTPUT = fileURLToPath(new URL("../lib/wahapedia/index.json", import.meta.url));
const LAYOUTS_OUTPUT = fileURLToPath(new URL("../lib/wahapedia/layouts.json", import.meta.url));

async function download(name) {
  const response = await fetch(`${BASE}/${name}.csv`, {
    headers: { "User-Agent": "40k-pairing-sync/1.0" },
  });
  if (!response.ok) {
    throw new Error(`${name}.csv : HTTP ${response.status}`);
  }
  return parseCsv(await response.text());
}

/** CSV séparé par des barres verticales, une ligne d'entête, une barre finale par ligne. */
function parseCsv(text) {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((line) => line.trim());
  const header = lines[0].split("|");
  return lines.slice(1).map((line) => {
    const cells = line.split("|");
    return Object.fromEntries(header.map((key, index) => [key, cells[index] ?? ""]));
  });
}

/** Paires et lettres dans l'ordre, pour des différences lisibles d'une synchro à l'autre. */
function sortedLayouts(layouts) {
  const sortEntries = (object) =>
    Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
  return sortEntries(
    Object.fromEntries(Object.entries(layouts).map(([key, letters]) => [key, sortEntries(letters)])),
  );
}

/** Adresse relative à la racine du site, pour alléger le fichier. */
function relative(link) {
  if (!link.startsWith(ROOT)) {
    throw new Error(`Lien inattendu : ${link}`);
  }
  return link.slice(ROOT.length);
}

const [factions, datasheets, detachments, lastUpdate] = await Promise.all([
  download("Factions"),
  download("Datasheets"),
  download("Detachments"),
  download("Last_update"),
]);

const index = {
  edition: EDITION,
  updatedAt: lastUpdate[0]?.last_update ?? null,
  factions: factions
    .filter((faction) => faction.id && faction.link)
    .map((faction) => {
      // Une même unité peut avoir deux fiches (codex et supplément de chapitre, par
      // exemple « Impulsor » et « Impulsor-1 ») : on garde l'adresse la plus courte, celle
      // du codex. Les fiches « virtuelles » ne sont que des supports techniques du site.
      const units = new Map();
      for (const sheet of datasheets) {
        if (sheet.faction_id !== faction.id || sheet.virtual === "true" || !sheet.link) {
          continue;
        }
        const path = relative(sheet.link);
        const known = units.get(sheet.name);
        if (!known || path.length < known.length) {
          units.set(sheet.name, path);
        }
      }

      // Les détachements de Boarding Actions relèvent d'un autre format de jeu.
      const names = detachments
        .filter((row) => row.faction_id === faction.id && row.type === "" && row.name)
        .map((row) => row.name);

      return {
        id: faction.id,
        name: faction.name,
        path: relative(faction.link),
        detachments: [...new Set(names)].sort((a, b) => a.localeCompare(b)),
        units: [...units.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, path]) => [name, path]),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name)),
};

writeFileSync(OUTPUT, `${JSON.stringify(index)}\n`);

// --- Layouts de table du pack Warhammer Teams ---------------------------------
//
// Trois layouts (A, B, C) par paire de dispositions, sans ordre : « Take and Hold vs
// Disruption » sert aussi à « Disruption vs Take and Hold ». Ils n'existent pas dans les
// exports CSV : on relève les noms d'image dans la page du pack. En majuscules, les noms de
// disposition des fichiers sont exactement les valeurs de l'application (TAKE_AND_HOLD…).

const PACK_PATH = `${EDITION}/the-rules/warhammer-teams/`;
const packResponse = await fetch(`${ROOT}${PACK_PATH}`, {
  headers: { "User-Agent": "40k-pairing-sync/1.0" },
});
if (!packResponse.ok) {
  throw new Error(`Page Warhammer Teams : HTTP ${packResponse.status}`);
}
const packHtml = await packResponse.text();

const layouts = {};
for (const match of packHtml.matchAll(
  /\/?(?:wh40k\w+\/)?img\/maps\/layouts\/(\d+_(\w+?)_vs_(\w+?)_Layout_([A-Z])\.png)/g,
)) {
  const [, file, first, second, letter] = match;
  const key = [first.toUpperCase(), second.toUpperCase()].sort().join("|");
  layouts[key] ??= {};
  layouts[key][letter] = `${EDITION}/img/maps/layouts/${file}`;
}

const pairCount = Object.keys(layouts).length;
if (pairCount === 0) {
  throw new Error("Aucun layout trouvé dans la page Warhammer Teams : format de page changé ?");
}

writeFileSync(
  LAYOUTS_OUTPUT,
  `${JSON.stringify({ edition: EDITION, pack: PACK_PATH, layouts: sortedLayouts(layouts) }, null, 2)}\n`,
);

const unitCount = index.factions.reduce((total, faction) => total + faction.units.length, 0);
const detachmentCount = index.factions.reduce(
  (total, faction) => total + faction.detachments.length,
  0,
);
console.log(`Wahapedia ${EDITION} (mise à jour du site : ${index.updatedAt})`);
console.log(
  `  ${index.factions.length} factions, ${unitCount} fiches, ${detachmentCount} détachements`,
);
console.log(`  → ${OUTPUT}`);
console.log(`  ${pairCount} paires de dispositions avec leurs layouts de table`);
console.log(`  → ${LAYOUTS_OUTPUT}`);
