"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCoach, requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { isDisposition } from "@/lib/lists/dispositions";
import {
  hasErrors,
  optionalText,
  validatePlayer,
  validateTeam,
  type FieldErrors,
} from "@/lib/validation/team";

export interface FormState {
  errors?: FieldErrors;
  message?: string;
}

function readableError(message: string): string {
  if (message.includes("violates row-level security")) {
    return "Tu n'as pas les droits sur ce tournoi.";
  }
  return "L'enregistrement a échoué. Réessaie dans un instant.";
}

export async function createOpponentTeam(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireCoach();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const name = String(formData.get("name") ?? "");
  const shortName = optionalText(String(formData.get("shortName") ?? ""));

  const errors = validateTeam({ name, shortName });
  if (hasErrors(errors)) {
    return { errors };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teams")
    .insert({
      tournament_id: tournamentId,
      kind: "OPPONENT",
      name: name.trim(),
      short_name: shortName ?? null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { message: readableError(error?.message ?? "") };
  }

  revalidatePath(`/tournaments/${tournamentId}/opponents`);
  redirect(`/tournaments/${tournamentId}/opponents/${data.id}`);
}

export async function renameOpponentTeam(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireCoach();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const name = String(formData.get("name") ?? "");
  const shortName = optionalText(String(formData.get("shortName") ?? ""));

  const errors = validateTeam({ name, shortName });
  if (hasErrors(errors)) {
    return { errors };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("teams")
    .update({ name: name.trim(), short_name: shortName ?? null })
    .eq("id", teamId);

  if (error) {
    return { message: readableError(error.message) };
  }

  revalidatePath(`/tournaments/${tournamentId}/opponents/${teamId}`);
  return { message: "Équipe enregistrée." };
}

/** Enregistre un joueur adverse et sa liste. */
export async function saveOpponentPlayer(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireCoach();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const playerId = optionalText(String(formData.get("playerId") ?? ""));

  const input = {
    name: String(formData.get("name") ?? ""),
    army: String(formData.get("army") ?? ""),
    detachment: optionalText(String(formData.get("detachment") ?? "")),
    listName: optionalText(String(formData.get("listName") ?? "")),
  };

  const errors = validatePlayer(input);
  if (hasErrors(errors)) {
    return { errors };
  }

  const listContent = optionalText(String(formData.get("listContent") ?? ""));
  const notes = optionalText(String(formData.get("notes") ?? ""));
  const rawDisposition = String(formData.get("disposition") ?? "");

  const row = {
    name: input.name.trim(),
    army: input.army.trim(),
    detachment: input.detachment ?? null,
    list_name: input.listName ?? null,
    list_content: listContent ?? null,
    notes: notes ?? null,
    disposition: isDisposition(rawDisposition) ? rawDisposition : null,
  };

  const supabase = await createClient();
  const { error } = playerId
    ? await supabase.from("players").update(row).eq("id", playerId)
    : await supabase.from("players").insert({ ...row, team_id: teamId });

  if (error) {
    return { message: readableError(error.message) };
  }

  revalidatePath(`/tournaments/${tournamentId}/opponents/${teamId}`);
  return { message: playerId ? "Joueur modifié." : "Joueur ajouté." };
}

export async function deleteOpponentPlayer(formData: FormData): Promise<void> {
  await requireCoach();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const teamId = String(formData.get("teamId") ?? "");
  const playerId = String(formData.get("playerId") ?? "");

  const supabase = await createClient();
  await supabase.from("players").delete().eq("id", playerId);

  revalidatePath(`/tournaments/${tournamentId}/opponents/${teamId}`);
}

export type VerifyResult = { ok: true } | { ok: false; message: string };

/**
 * Pose ou retire le drapeau « liste vérifiée » d'un joueur adverse.
 *
 * Ouvert aux joueurs de notre équipe, pas seulement au coach : c'est souvent celui qui va
 * affronter la liste qui la relit. Les droits sont contrôlés par la fonction SQL
 * `set_list_verified`, qui retient aussi le nom de l'auteur.
 */
export async function setOpponentListVerified(
  tournamentId: string,
  teamId: string,
  playerId: string,
  verified: boolean,
): Promise<VerifyResult> {
  await requireUser();

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_list_verified", {
    player: playerId,
    verified,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? error.message
          : "L'enregistrement a échoué. Réessaie dans un instant.",
    };
  }

  revalidatePath(`/tournaments/${tournamentId}/opponents/${teamId}`);
  revalidatePath(`/tournaments/${tournamentId}/opponents`);
  return { ok: true };
}
