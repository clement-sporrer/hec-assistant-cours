import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    await stockage.ecrire([regleTest()]);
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

  it("remplace toutes les règles par la fonction remplacer_regles, avec la clé secrète", async () => {
    const appel = repondre("");
    vi.stubGlobal("fetch", appel);
    await stockageSupabase(URL_TEST, CLE_TEST).ecrire([regleTest()]);
    const [url, options] = appel.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${URL_TEST}/rest/v1/rpc/remplacer_regles`);
    expect(options.headers).toMatchObject({ apikey: CLE_TEST });
    expect(JSON.parse(options.body as string)).toEqual({ regles: [regleTest()] });
  });

  it("signale un refus de Supabase au lieu de renvoyer des règles vides", async () => {
    vi.stubGlobal("fetch", repondre('{"message":"permission denied"}', 401));
    await expect(stockageSupabase(URL_TEST, CLE_TEST).lire()).rejects.toThrow("HTTP 401");
  });
});
