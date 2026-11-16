import { describe, expect, it } from "vitest";
import {
  findFaction,
  findUnitPath,
  unitNameFromLine,
  wahapediaLinks,
  WAHAPEDIA_EDITION,
} from "@/lib/wahapedia/links";
import {
  missionCardUrl,
  terrainLayoutsFor,
  WAHAPEDIA_RULES_EDITION,
} from "@/lib/wahapedia/rules";
import { DISPOSITIONS } from "@/lib/lists/dispositions";

const SITE = `https://wahapedia.ru/${WAHAPEDIA_EDITION}/factions`;

describe("faction désignée par une saisie libre", () => {
  it("reconnaît le nom officiel, sans tenir compte de la casse ni des apostrophes", () => {
    expect(findFaction("Necrons")?.id).toBe("NEC");
    expect(findFaction("  necrons ")?.id).toBe("NEC");
    expect(findFaction("T'au Empire")?.id).toBe("TAU");
    expect(findFaction("T’au")?.id).toBe("TAU");
  });

  it("reconnaît les noms français et les abréviations usuelles", () => {
    expect(findFaction("Tyranides")?.id).toBe("TYR");
    expect(findFaction("Custodes")?.id).toBe("AC");
    expect(findFaction("Votann")?.id).toBe("LoV");
    expect(findFaction("Démons du Chaos")?.id).toBe("CD");
    expect(findFaction("Eldars noirs")?.id).toBe("DRU");
    expect(findFaction("Genestealers Cult")?.id).toBe("GC");
  });

  it("range les chapitres de Space Marines sous Space Marines", () => {
    expect(findFaction("Ultramarines")?.id).toBe("SM");
    expect(findFaction("Dark Angels")?.id).toBe("SM");
  });

  it("retrouve un nom contenu dans une saisie plus longue", () => {
    expect(findFaction("Space Marines (Ultramarines)")?.id).toBe("SM");
    expect(findFaction("Chaos Space Marines")?.id).toBe("CSM");
  });

  it("ne cherche pas un sigle court au milieu d'une saisie", () => {
    expect(findFaction("Armée inconnue we")).toBeNull();
    expect(findFaction("")).toBeNull();
  });
});

describe("nom d'unité extrait d'une ligne de liste", () => {
  it("retire l'effectif et les points", () => {
    expect(unitNameFromLine("20 Warriors")).toBe("Warriors");
    expect(unitNameFromLine("3x Skorpekh Destroyers")).toBe("Skorpekh Destroyers");
    expect(unitNameFromLine("Skorpekh Destroyers x3")).toBe("Skorpekh Destroyers");
    expect(unitNameFromLine("Canoptek Wraiths (110 points)")).toBe("Canoptek Wraiths");
    expect(unitNameFromLine("Overlord [85pts]: Voidscythe")).toBe("Overlord");
    expect(unitNameFromLine("- Imotekh")).toBe("Imotekh");
  });

  it("ignore l'équipement listé sous une unité", () => {
    expect(unitNameFromLine("• 1x Gauntlet of Fire")).toBeNull();
    expect(unitNameFromLine("◦ Warlord")).toBeNull();
    expect(unitNameFromLine("")).toBeNull();
  });
});

describe("fiche d'unité désignée par un nom saisi", () => {
  const necrons = findFaction("Necrons")!;
  const marines = findFaction("Space Marines")!;

  it("accepte un nom partiel ou au pluriel", () => {
    expect(findUnitPath(necrons, "Imotekh")).toMatch(/\/Imotekh-The-Stormlord$/);
    expect(findUnitPath(necrons, "Warriors")).toMatch(/\/Necron-Warriors$/);
    expect(findUnitPath(necrons, "Wraiths")).toMatch(/\/Canoptek-Wraiths$/);
  });

  it("préfère le nom identique à un nom plus long qui le contient", () => {
    expect(findUnitPath(necrons, "Overlord")).toMatch(/\/Overlord$/);
  });

  it("retient la fiche au nom le plus court quand elle est seule de sa longueur", () => {
    expect(findUnitPath(marines, "Intercessors")).toMatch(/\/Intercessor-Squad$/);
  });

  it("ne propose rien pour un nom inconnu", () => {
    expect(findUnitPath(necrons, "Intercessor Squad")).toBeNull();
  });
});

describe("liens d'une fiche de liste", () => {
  it("relie l'armée, le détachement et les lignes reconnues", () => {
    const links = wahapediaLinks(
      "Necrons",
      "awakened dynasty",
      ["CHARACTERS", "Imotekh", "", "  20 Warriors  ", "• Warlord", "Ligne libre"].join("\n"),
    );

    expect(links?.army).toBe(`${SITE}/necrons/`);
    expect(links?.detachments).toEqual([
      { text: "awakened dynasty", url: `${SITE}/necrons/#Awakened-Dynasty` },
    ]);
    expect(links?.units).toEqual({
      Imotekh: `${SITE}/necrons/Imotekh-The-Stormlord`,
      "20 Warriors": `${SITE}/necrons/Necron-Warriors`,
    });
  });

  it("construit l'ancre d'un détachement à apostrophe", () => {
    expect(wahapediaLinks("Space Marines", "Marshal's Household", null)?.detachments).toEqual([
      { text: "Marshal's Household", url: `${SITE}/space-marines/#Marshal-s-Household` },
    ]);
  });

  it("garde le lien de faction quand le détachement est inconnu", () => {
    const links = wahapediaLinks("Necrons", "Détachement maison", null);
    expect(links?.army).toBe(`${SITE}/necrons/`);
    expect(links?.detachments).toEqual([{ text: "Détachement maison", url: null }]);
  });

  it("relie chaque détachement d'une liste qui en combine plusieurs", () => {
    const parts = wahapediaLinks(
      "Ultramarines",
      "Assault Brethren, Ironstorm Spearhead, and Stormlance Task Force",
      null,
    )?.detachments;

    expect(parts?.map((part) => part.text).join("")).toBe(
      "Assault Brethren, Ironstorm Spearhead, and Stormlance Task Force",
    );
    expect(parts?.filter((part) => part.url).map((part) => part.url)).toEqual([
      `${SITE}/space-marines/#Assault-Brethren`,
      `${SITE}/space-marines/#Ironstorm-Spearhead`,
      `${SITE}/space-marines/#Stormlance-Task-Force`,
    ]);
  });

  it("accepte « et », « + » et les noms à accents, et laisse les noms français en texte", () => {
    const votann = wahapediaLinks("Votann", "Hearthguard Covenant et Needgaard Oathband", null);
    expect(votann?.detachments.filter((part) => part.url)).toHaveLength(2);

    const custodes = wahapediaLinks("Custodes", "Lions de l'Empereur + Solar Watch", null);
    expect(custodes?.detachments).toEqual([
      { text: "Lions de l'Empereur", url: null },
      { text: " + ", url: null },
      { text: "Solar Watch", url: `${SITE}/adeptus-custodes/#Solar-Watch` },
    ]);
  });

  it("ne renvoie rien pour une armée inconnue", () => {
    expect(wahapediaLinks("Armée maison", null, "20 Warriors")).toBeNull();
  });
});

describe("liens de règles de mission", () => {
  it("vise la carte de la mission par un text fragment", () => {
    expect(missionCardUrl("Destroyer's Wrath")).toBe(
      `https://wahapedia.ru/${WAHAPEDIA_RULES_EDITION}/the-rules/warhammer-teams/#Primary-Mission-deck:~:text=Destroyer's%20Wrath,-Primary%20Mission`,
    );
  });

  it("reste sur la même édition que l'index embarqué", () => {
    expect(WAHAPEDIA_RULES_EDITION).toBe(WAHAPEDIA_EDITION);
  });
});

describe("layouts de table d'un affrontement", () => {
  it("propose les trois layouts A, B et C de la paire de dispositions", () => {
    const layouts = terrainLayoutsFor("TAKE_AND_HOLD", "DISRUPTION");

    expect(layouts.map((layout) => layout.label)).toEqual(["A", "B", "C"]);
    expect(layouts[0]?.url).toMatch(
      /^https:\/\/wahapedia\.ru\/.+\/img\/maps\/layouts\/\d+_Take_and_Hold_vs_Disruption_Layout_A\.png$/,
    );
  });

  it("ne dépend pas de l'ordre des dispositions", () => {
    expect(terrainLayoutsFor("DISRUPTION", "TAKE_AND_HOLD")).toEqual(
      terrainLayoutsFor("TAKE_AND_HOLD", "DISRUPTION"),
    );
  });

  it("couvre chaque croisement de dispositions", () => {
    for (const ours of DISPOSITIONS) {
      for (const theirs of DISPOSITIONS) {
        expect(terrainLayoutsFor(ours.value, theirs.value)).toHaveLength(3);
      }
    }
  });

  it("ne propose rien tant qu'une disposition manque", () => {
    expect(terrainLayoutsFor("TAKE_AND_HOLD", null)).toEqual([]);
  });
});
