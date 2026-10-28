import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stockageFichier } from "@/server/regles/stockage-fichier.server";
import { stockageRedis } from "@/server/regles/stockage-redis.server";

const URL_TEST = "https://exemple.upstash.io";
const CONTENU = JSON.stringify({ regles: [] });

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
    await stockage.ecrire(CONTENU);
    expect(await stockage.lire()).toBe(CONTENU);
  });
});

describe("stockage des règles : Redis REST", () => {
  const repondre = (corps: unknown, statut = 200) =>
    vi.fn().mockResolvedValue(new Response(JSON.stringify(corps), { status: statut }));

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renvoie null quand la clé n'existe pas", async () => {
    vi.stubGlobal("fetch", repondre({ result: null }));
    expect(await stockageRedis(URL_TEST, "jeton").lire()).toBeNull();
  });

  it("envoie la commande SET avec le jeton", async () => {
    const appel = repondre({ result: "OK" });
    vi.stubGlobal("fetch", appel);
    await stockageRedis(URL_TEST, "jeton").ecrire(CONTENU);
    const [url, options] = appel.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(URL_TEST);
    expect(options.headers).toEqual({ Authorization: "Bearer jeton" });
    expect(JSON.parse(options.body as string)).toEqual(["SET", "regles-programme", CONTENU]);
  });

  it("signale un refus de Redis au lieu de renvoyer des règles vides", async () => {
    vi.stubGlobal("fetch", repondre({ error: "WRONGPASS" }, 401));
    await expect(stockageRedis(URL_TEST, "jeton").lire()).rejects.toThrow("WRONGPASS");
  });
});
