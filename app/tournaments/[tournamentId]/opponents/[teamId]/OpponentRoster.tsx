"use client";

import { useState } from "react";
import { ArmyCard } from "@/components/opponents/ArmyCard";
import {
  ListVerification,
  type ListVerificationData,
} from "@/components/opponents/ListVerification";
import { deleteOpponentPlayer } from "../actions";
import {
  OpponentPlayerForm,
  type EditableOpponent,
} from "./OpponentPlayerForm";
import type { WahapediaLinks } from "@/lib/wahapedia/links";

export function OpponentRoster({
  tournamentId,
  teamId,
  players,
  knownArmies,
  knownDetachments,
  links,
  canVerify,
}: {
  tournamentId: string;
  teamId: string;
  players: readonly (EditableOpponent & {
    verification: ListVerificationData | null;
  })[];
  knownArmies: readonly string[];
  knownDetachments: readonly string[];
  /** Liens Wahapedia par joueur, calculés côté serveur par la page. */
  links: Readonly<Record<string, WahapediaLinks | null>>;
  canVerify: boolean;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  if (players.length === 0) {
    return (
      <p className="text-body-secondary mb-0">
        Aucun joueur saisi pour cette équipe.
      </p>
    );
  }

  return (
    <div className="row g-3">
      {players.map((player) => (
        <div key={player.id} className="col-12 col-lg-6">
          {editingId === player.id ? (
            <div className="card">
              <div className="card-body">
                <OpponentPlayerForm
                  tournamentId={tournamentId}
                  teamId={teamId}
                  player={player}
                  knownArmies={knownArmies}
                  knownDetachments={knownDetachments}
                  onDone={() => setEditingId(null)}
                />
              </div>
            </div>
          ) : (
            <ArmyCard
              player={{
                name: player.name,
                army: player.army,
                detachment: player.detachment,
                listName: player.listName,
                listContent: player.listContent,
                notes: player.notes,
                disposition: player.disposition,
                wahapedia: links[player.id] ?? null,
              }}
              footer={
                <div className="d-flex flex-column gap-2">
                  <ListVerification
                    tournamentId={tournamentId}
                    teamId={teamId}
                    playerId={player.id}
                    verification={player.verification}
                    canEdit={canVerify}
                  />
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => setEditingId(player.id)}
                    >
                      Modifier
                    </button>

                    <form action={deleteOpponentPlayer}>
                      <input
                        type="hidden"
                        name="tournamentId"
                        value={tournamentId}
                      />
                      <input type="hidden" name="teamId" value={teamId} />
                      <input type="hidden" name="playerId" value={player.id} />
                      <button
                        type="submit"
                        className="btn btn-outline-danger btn-sm"
                      >
                        Supprimer
                      </button>
                    </form>
                  </div>
                </div>
              }
            />
          )}
        </div>
      ))}
    </div>
  );
}
