import { DispositionBadge } from "@/components/lists/DispositionBadge";
import { listSummary, type SummarisableList } from "@/lib/lists/summary";

/**
 * Résumé d'une liste sur une ligne (faction, détachement), suivi de la disposition en
 * pastille à sa couleur : la couleur se repère plus vite que l'intitulé quand le coach
 * balaie une colonne de tuiles.
 */
export function ListSummary({
  player,
  className = "",
}: {
  player: SummarisableList;
  className?: string;
}) {
  const text = listSummary(player, { withDisposition: false });

  return (
    <span className={className}>
      {text}
      <DispositionBadge disposition={player.disposition} className="ms-2 align-text-bottom" />
    </span>
  );
}
