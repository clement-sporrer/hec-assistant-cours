import { describe, expect, it } from "vitest";
import { construireCsp, creerNonce } from "@/lib/securite/csp";

describe("politique de sécurité du contenu", () => {
  it("n'autorise que les scripts du site et ceux qui portent le nonce", () => {
    const csp = construireCsp("abc");
    expect(csp).toContain("script-src 'self' 'nonce-abc'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  });

  it("n'ouvre aucune origine tierce et interdit l'encadrement", () => {
    const csp = construireCsp("abc");
    expect(csp).not.toMatch(/https?:/);
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("tire un nonce différent à chaque appel", () => {
    expect(creerNonce()).not.toBe(creerNonce());
    expect(creerNonce()).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });
});
