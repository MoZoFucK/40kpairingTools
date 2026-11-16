import { DISPOSITIONS, type Disposition } from "./dispositions";

/**
 * Mission primaire déduite du croisement des dispositions.
 *
 * Le tableau n'est pas symétrique, et ce n'est pas une erreur : les noms vont par paires
 * complémentaires — « Immovable Object » face à « Unstoppable Force », « Death Trap » face
 * à « Determined Acquisition ». Chaque joueur reçoit donc **sa propre** mission primaire
 * dans un même match, déterminée par sa disposition face à celle de son adversaire.
 *
 * Ce module ne fait que restituer une donnée de règlement. Il ne juge aucune mission et
 * n'en classe aucune : la table est une lecture, pas une aide à la décision (§58).
 *
 * Seul le nom est conservé : le texte de chaque carte se lit sur Wahapedia, où le bloc
 * « Mission primaire » renvoie directement (lib/wahapedia/rules.ts). Le recopier ici
 * reviendrait à reproduire le règlement, et à le tenir à jour à la main.
 */

export interface Mission {
  name: string;
}

interface MissionEntry extends Mission {
  own: Disposition;
  opponent: Disposition;
}

const ENTRIES: readonly MissionEntry[] = [
  // --- Take and Hold ---------------------------------------------------------
  {
    own: "TAKE_AND_HOLD",
    opponent: "TAKE_AND_HOLD",
    name: "Battlefield Dominance",
  },
  {
    own: "TAKE_AND_HOLD",
    opponent: "DISRUPTION",
    name: "Determined Acquisition",
  },
  {
    own: "TAKE_AND_HOLD",
    opponent: "PURGE_THE_FOE",
    name: "Immovable Object",
  },
  {
    own: "TAKE_AND_HOLD",
    opponent: "PRIORITY_ASSETS",
    name: "Inescapable Dominion",
  },
  {
    own: "TAKE_AND_HOLD",
    opponent: "RECONNAISSANCE",
    name: "Purge and Secure",
  },

  // --- Disruption ------------------------------------------------------------
  {
    own: "DISRUPTION",
    opponent: "TAKE_AND_HOLD",
    name: "Death Trap",
  },
  {
    own: "DISRUPTION",
    opponent: "DISRUPTION",
    name: "Outmanoeuvre",
  },
  {
    own: "DISRUPTION",
    opponent: "PURGE_THE_FOE",
    name: "Delaying Action",
  },
  {
    own: "DISRUPTION",
    opponent: "PRIORITY_ASSETS",
    name: "Locate and Deny",
  },
  {
    own: "DISRUPTION",
    opponent: "RECONNAISSANCE",
    name: "Smoke and Mirrors",
  },

  // --- Purge the Foe ---------------------------------------------------------
  {
    own: "PURGE_THE_FOE",
    opponent: "TAKE_AND_HOLD",
    name: "Unstoppable Force",
  },
  {
    own: "PURGE_THE_FOE",
    opponent: "DISRUPTION",
    name: "Punishment",
  },
  {
    own: "PURGE_THE_FOE",
    opponent: "PURGE_THE_FOE",
    name: "Meatgrinder",
  },
  {
    own: "PURGE_THE_FOE",
    opponent: "PRIORITY_ASSETS",
    name: "Destroyer's Wrath",
  },
  {
    own: "PURGE_THE_FOE",
    opponent: "RECONNAISSANCE",
    name: "Consecrate",
  },

  // --- Priority Assets -------------------------------------------------------
  {
    own: "PRIORITY_ASSETS",
    opponent: "TAKE_AND_HOLD",
    name: "Secure Asset",
  },
  {
    own: "PRIORITY_ASSETS",
    opponent: "DISRUPTION",
    name: "Extract Relic",
  },
  {
    own: "PRIORITY_ASSETS",
    opponent: "PURGE_THE_FOE",
    name: "Vital Link",
  },
  {
    own: "PRIORITY_ASSETS",
    opponent: "PRIORITY_ASSETS",
    name: "Sabotage",
  },
  {
    own: "PRIORITY_ASSETS",
    opponent: "RECONNAISSANCE",
    name: "Vanguard Operation",
  },

  // --- Reconnaissance --------------------------------------------------------
  {
    own: "RECONNAISSANCE",
    opponent: "TAKE_AND_HOLD",
    name: "Reconnaissance Sweep",
  },
  {
    own: "RECONNAISSANCE",
    opponent: "DISRUPTION",
    name: "Surveil the Foe",
  },
  {
    own: "RECONNAISSANCE",
    opponent: "PURGE_THE_FOE",
    name: "Triangulation",
  },
  {
    own: "RECONNAISSANCE",
    opponent: "PRIORITY_ASSETS",
    name: "Search and Scour",
  },
  {
    own: "RECONNAISSANCE",
    opponent: "RECONNAISSANCE",
    name: "Gather Intel",
  },
];

const TABLE: ReadonlyMap<string, Mission> = new Map(
  ENTRIES.map((entry) => [
    `${entry.own}|${entry.opponent}`,
    { name: entry.name },
  ]),
);

/** Nombre de croisements attendus : chaque disposition contre chaque disposition. */
export const EXPECTED_MISSION_COUNT = DISPOSITIONS.length * DISPOSITIONS.length;

/**
 * Mission primaire du joueur dont la disposition est `own`, face à `opponent`.
 *
 * `null` dès qu'une des deux dispositions n'est pas renseignée : mieux vaut ne rien
 * afficher qu'une mission fausse.
 */
export function missionFor(
  own: string | null | undefined,
  opponent: string | null | undefined,
): Mission | null {
  if (!own || !opponent) {
    return null;
  }
  return TABLE.get(`${own}|${opponent}`) ?? null;
}

/** Les deux missions d'un même match : la nôtre et celle de l'adversaire. */
export function missionsOfMatch(
  own: string | null | undefined,
  opponent: string | null | undefined,
): { ours: Mission | null; theirs: Mission | null } {
  return {
    ours: missionFor(own, opponent),
    theirs: missionFor(opponent, own),
  };
}
