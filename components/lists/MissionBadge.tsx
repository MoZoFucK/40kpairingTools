import { dispositionColor } from "@/lib/lists/dispositions";
import { missionsOfMatch } from "@/lib/lists/missions";
import { DispositionBadge } from "./DispositionBadge";
import { MissionSummary } from "./MissionSummary";
import { ExternalLink } from "@/components/ui/ExternalLink";
import {
  DISPOSITION_TABLE_URL,
  missionCardUrl,
  TERRAIN_LAYOUTS_URL,
  terrainLayoutsFor,
} from "@/lib/wahapedia/rules";

/**
 * Mission primaire d'un affrontement, déduite des deux dispositions.
 *
 * `detailed` développe le croisement et le résumé de la mission, pour aider le joueur à
 * poser son estimé. Sans ce mode, seul le nom est affiché : pendant le pairing, l'écran
 * est déjà dense et le coach n'a besoin que du nom.
 *
 * La mission prend la couleur de notre disposition, comme sur la matrice gdmissions :
 * chaque mission appartient à la famille de la disposition qui la joue.
 *
 * Rien n'est affiché tant qu'une des deux dispositions manque : une mission fausse serait
 * pire que pas de mission du tout.
 */
export function MissionBadge({
  ourDisposition,
  opponentDisposition,
  detailed = false,
}: {
  ourDisposition: string | null | undefined;
  opponentDisposition: string | null | undefined;
  detailed?: boolean;
}) {
  const { ours, theirs } = missionsOfMatch(ourDisposition, opponentDisposition);
  const layouts = terrainLayoutsFor(ourDisposition, opponentDisposition);

  if (!ours) {
    return null;
  }

  if (!detailed) {
    return (
      <span
        className="badge text-white"
        style={{ backgroundColor: dispositionColor(ourDisposition) ?? undefined }}
        title="Mission primaire"
      >
        {ours.name}
      </span>
    );
  }

  /*
   * Un `<details>` natif : le volet se replie sans script, et le nom des deux missions
   * reste lisible replié — c'est souvent tout ce que le joueur a besoin de revoir.
   */
  return (
    <details className="border rounded p-2" open>
      <summary className="small">
        <span className="text-uppercase text-body-secondary">Mission primaire</span>{" "}
        <span className="fw-semibold">{ours.name}</span>
        {theirs ? (
          <span className="text-body-secondary"> · la sienne : {theirs.name}</span>
        ) : null}
      </summary>

      <div className="text-body-secondary small mt-2">
        <DispositionBadge disposition={ourDisposition} /> contre{" "}
        <DispositionBadge disposition={opponentDisposition} />
      </div>

      <div className="mt-2">
        <div className="small fw-semibold">
          Ta mission :{" "}
          <ExternalLink href={missionCardUrl(ours.name)} title="Carte de la mission sur Wahapedia">
            {ours.name}
          </ExternalLink>
        </div>
        {ours.summary ? (
          <MissionSummary summary={ours.summary} className="small mt-1 mb-0" />
        ) : null}
      </div>

      {theirs ? (
        <div className="mt-2 pt-2 border-top">
          <div className="small fw-semibold">
            Sa mission :{" "}
            <ExternalLink
              href={missionCardUrl(theirs.name)}
              title="Carte de la mission sur Wahapedia"
            >
              {theirs.name}
            </ExternalLink>
          </div>
          {theirs.summary ? (
            <MissionSummary
              summary={theirs.summary}
              className="small text-body-secondary mt-1 mb-0"
            />
          ) : null}
        </div>
      ) : null}

      {/*
        * Trois tables possibles par paire de dispositions : l'organisateur en impose une ou
        * la fait tirer au sort. Les trois sont donc proposées, sans en privilégier aucune.
        */}
      {layouts.length > 0 ? (
        <div className="small mt-2 pt-2 border-top">
          <span className="text-body-secondary">Layouts de table :</span>{" "}
          {layouts.map((layout, index) => (
            <span key={layout.label}>
              {index > 0 ? " · " : null}
              <ExternalLink href={layout.url} title={`Layout ${layout.label} sur Wahapedia`}>
                {layout.label}
              </ExternalLink>
            </span>
          ))}
          <span className="text-body-secondary">
            {" "}
            (<ExternalLink href={TERRAIN_LAYOUTS_URL}>légende</ExternalLink>)
          </span>
        </div>
      ) : null}

      <div className="small text-body-secondary mt-2">
        <ExternalLink href={DISPOSITION_TABLE_URL}>
          Tableau des dispositions sur Wahapedia
        </ExternalLink>
      </div>
    </details>
  );
}
