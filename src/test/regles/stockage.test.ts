import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modifierDans } from "@/server/regles/depot-regles.server";
import { ConflitRegles, type StockageRegles } from "@/server/regles/stockage";
import { stockageFichier } from "@/server/regles/stockage-fichier.server";
import { stockageSupabase } from "@/server/regles/stockage-supabase.server";
import { regleTest } from "@/test/moteur/fixture";

const URL_TEST = "https://projet.supabase.co";
const CLE_TEST = "sb_secret_test";

describe("stockage des règles : fichier", () => {
  let dossier: string;

  beforeEach(async () => {
    dossier = await mkdtemp(path.join(tmpdir(), "regles-test-"));
  });

  afterEach(async () => {
    await rm(dossier, { recursive: true, force: true });
  });

  it("renvoie null tant que rien n'est enregistré", async () => {
    expect(await stockageFichier(dossier).lire()).toBeNull();
  });

  it("relit ce qui vient d'être écrit", async () => {
    const stockage = stockageFichier(path.join(dossier, "sous-dossier"));
    await stockage.ecrire([regleTest()], 0);
    expect(await stockage.lire()).toEqual([regleTest()]);
  });
});

describe("stockage des règles : Supabase", () => {
  const repondre = (corps: string, statut = 200) =>
    vi.fn().mockResolvedValue(new Response(corps, { status: statut }));

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renvoie une liste vide, jamais null, quand la table est vide", async () => {
    vi.stubGlobal("fetch", repondre("[]"));
    expect(await stockageSupabase(URL_TEST, CLE_TEST).lire()).toEqual([]);
  });

  it("lit la version des règles", async () => {
    vi.stubGlobal("fetch", repondre('[{"version":4}]'));
    expect(await stockageSupabase(URL_TEST, CLE_TEST).lireVersion()).toBe(4);
  });

  it("remplace toutes les règles par remplacer_regles, sur la version lue, avec la clé secrète", async () => {
    const appel = repondre("5");
    vi.stubGlobal("fetch", appel);
    await stockageSupabase(URL_TEST, CLE_TEST).ecrire([regleTest()], 4);
    const [url, options] = appel.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${URL_TEST}/rest/v1/rpc/remplacer_regles`);
    expect(options.headers).toMatchObject({ apikey: CLE_TEST });
    expect(JSON.parse(options.body as string)).toEqual({ regles: [regleTest()], version_lue: 4 });
  });

  it("signale une version périmée comme un conflit, pas comme une panne", async () => {
    vi.stubGlobal("fetch", repondre('{"code":"40001","message":"conflit_regles"}', 500));
    await expect(stockageSupabase(URL_TEST, CLE_TEST).ecrire([], 3)).rejects.toThrow(ConflitRegles);
  });

  it("signale un refus de Supabase au lieu de renvoyer des règles vides", async () => {
    vi.stubGlobal("fetch", repondre('{"message":"permission denied"}', 401));
    await expect(stockageSupabase(URL_TEST, CLE_TEST).lire()).rejects.toThrow("HTTP 401");
  });
});

describe("modification des règles entre deux instances", () => {
  // Stockage en mémoire qui refuse une écriture sur une version périmée, comme remplacer_regles.
  function stockageMemoire(regles: unknown[]) {
    const etat = { regles, version: 0 };
    const stockage: StockageRegles = {
      emplacement: "mémoire",
      lire: async () => etat.regles,
      lireVersion: async () => etat.version,
      ecrire: async (nouvelles, versionLue) => {
        if (versionLue !== etat.version) throw new ConflitRegles("conflit_regles");
        etat.regles = nouvelles;
        etat.version += 1;
      },
    };
    return { stockage, etat };
  }

  it("rejoue la modification sur les règles écrites entre-temps par une autre instance", async () => {
    const autre = regleTest({ id: "00000000-0000-4000-8000-000000000002", cours: "60602" });
    const { stockage, etat } = stockageMemoire([]);
    let estPremiereLecture = true;
    const lireOrigine = stockage.lire;
    stockage.lire = async () => {
      const lu = await lireOrigine();
      // Une autre instance enregistre juste après notre première lecture.
      if (estPremiereLecture) {
        estPremiereLecture = false;
        etat.regles = [autre];
        etat.version += 1;
      }
      return lu;
    };
    const regles = await modifierDans(stockage, (r) => [...r, regleTest()]);
    expect(regles.map((r) => r.id)).toEqual([autre.id, regleTest().id]);
    expect(etat.regles).toEqual(regles);
  });
});
