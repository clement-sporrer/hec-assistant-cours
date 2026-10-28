import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Résolution des routes sans exécuter les loaders : ils ont besoin du serveur et du catalogue.
describe("routage", () => {
  it.each(["/", "/direction"])("trouve une page pour %s", (chemin) => {
    const matches = createRouter({ routeTree }).matchRoutes(chemin);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
