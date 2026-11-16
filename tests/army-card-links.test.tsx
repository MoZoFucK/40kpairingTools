import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ArmyCard } from "@/components/opponents/ArmyCard";
import { wahapediaLinks } from "@/lib/wahapedia/links";

const player = {
  name: "Bravo",
  army: "Necrons",
  detachment: "Awakened Dynasty",
  listName: null,
  listContent: ["CHARACTERS", "Imotekh", "Ligne libre"].join("\n"),
};

describe("liens Wahapedia d'une fiche de liste", () => {
  it("rend l'armée, le détachement et les unités reconnues comme liens sortants", () => {
    render(
      <ArmyCard
        player={{ ...player, wahapedia: wahapediaLinks(player.army, player.detachment, player.listContent) }}
        listInitiallyOpen
      />,
    );

    const army = screen.getByRole("link", { name: /Necrons/ });
    expect(army).toHaveAttribute("href", expect.stringMatching(/\/factions\/necrons\/$/));
    expect(army).toHaveAttribute("target", "_blank");
    expect(army).toHaveAttribute("rel", "noopener noreferrer");

    expect(screen.getByRole("link", { name: /Awakened Dynasty/ })).toHaveAttribute(
      "href",
      expect.stringMatching(/#Awakened-Dynasty$/),
    );
    expect(screen.getByRole("link", { name: /Imotekh/ })).toHaveAttribute(
      "href",
      expect.stringMatching(/\/Imotekh-The-Stormlord$/),
    );
    expect(screen.queryByRole("link", { name: /Ligne libre/ })).toBeNull();
    expect(screen.getByText(/site de fans non officiel/)).toBeInTheDocument();
  });

  it("n'affiche ni lien ni mention sans correspondance", () => {
    render(<ArmyCard player={player} listInitiallyOpen />);

    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryByText(/site de fans non officiel/)).toBeNull();
  });
});
