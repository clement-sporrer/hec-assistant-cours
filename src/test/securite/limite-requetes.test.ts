import { describe, expect, it } from "vitest";
import { adresseDuClient, creerLimiteur } from "@/lib/securite/limite-requetes";

describe("limite de requêtes par adresse", () => {
  it("laisse passer jusqu'au maximum, puis refuse en disant combien attendre", () => {
    const limiteur = creerLimiteur(3, 60_000);
    const verdicts = [0, 1_000, 2_000, 30_000].map((t) => limiteur.autoriser("1.2.3.4", t));
    expect(verdicts.map((v) => v.estAutorise)).toEqual([true, true, true, false]);
    expect(verdicts[3]!.attenteS).toBe(30);
  });

  it("repart de zéro à la fenêtre suivante", () => {
    const limiteur = creerLimiteur(1, 60_000);
    limiteur.autoriser("1.2.3.4", 0);
    expect(limiteur.autoriser("1.2.3.4", 59_999).estAutorise).toBe(false);
    expect(limiteur.autoriser("1.2.3.4", 60_000).estAutorise).toBe(true);
  });

  it("compte chaque adresse à part", () => {
    const limiteur = creerLimiteur(1, 60_000);
    limiteur.autoriser("1.2.3.4", 0);
    expect(limiteur.autoriser("5.6.7.8", 0).estAutorise).toBe(true);
  });
});

describe("adresse du client", () => {
  it("prend le premier élément de x-forwarded-for", () => {
    const enTetes = new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" });
    expect(adresseDuClient(enTetes)).toBe("1.2.3.4");
  });

  it("se rabat sur x-real-ip, puis sur une adresse commune", () => {
    expect(adresseDuClient(new Headers({ "x-real-ip": "9.9.9.9" }))).toBe("9.9.9.9");
    expect(adresseDuClient(new Headers())).toBe("inconnue");
  });
});
