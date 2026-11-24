import { describe, expect, it } from "vitest";
import { demandeChatSchema, QUESTION_MAX, type DemandeChat } from "@/domain/etudiant/chat";
import { construireMessages } from "@/server/chat/contexte";
import { demanderAMistral, ErreurChat } from "@/server/chat/mistral.server";

const DEMANDE: DemandeChat = {
  question: "De quoi parle le 60600 ?",
  historique: [
    { role: "user", contenu: "Bonjour" },
    { role: "assistant", contenu: "Bonjour, que voulez-vous savoir ?" },
  ],
  session: "Hiver 2027",
  cours: [
    {
      code: "60600",
      titre: "Techniques d'exploitation de données",
      categorie: "obligatoire_specialisation",
      groupe: "J01",
      langue: "fr",
      lieu: "Côte-des-Neiges",
      seances: [{ jour_iso: 2, debut: "12:00", fin: "15:00" }],
      alerte_report: null,
    },
  ],
};
const FICHES = {
  "60600": { titre: null, description: "Forage de données et classification.", url: null },
};
const CLE = "cle-de-test";

const reponseHttp = (corps: unknown, statut = 200) =>
  (async () => new Response(JSON.stringify(corps), { status: statut })) as typeof fetch;

describe("ce que le modèle reçoit", () => {
  const messages = construireMessages(DEMANDE, FICHES);

  it("place la consigne et l'horaire avant l'échange, la question en dernier", () => {
    expect(messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(messages.at(-1)?.content).toBe(DEMANDE.question);
  });

  it("décrit chaque cours avec ses séances et sa description publique", () => {
    const contexte = messages[0]!.content;
    expect(contexte).toContain("Cours 60600 : Techniques d'exploitation de données");
    expect(contexte).toContain("Mardi de 12:00 à 15:00");
    expect(contexte).toContain("Forage de données et classification.");
  });

  it("dit qu'aucune description n'est publiée plutôt que d'en inventer une", () => {
    expect(construireMessages(DEMANDE, {})[0]!.content).toContain("aucune description publiée");
  });

  it("interdit au modèle de choisir les cours", () => {
    expect(messages[0]!.content).toContain("Tu ne choisis pas les cours");
  });
});

describe("demande envoyée au chat", () => {
  it("refuse une question vide ou trop longue", () => {
    expect(demandeChatSchema.safeParse({ ...DEMANDE, question: "   " }).success).toBe(false);
    expect(
      demandeChatSchema.safeParse({ ...DEMANDE, question: "a".repeat(QUESTION_MAX + 1) }).success,
    ).toBe(false);
  });

  it("refuse un horaire sans cours et un numéro de cours mal formé", () => {
    expect(demandeChatSchema.safeParse({ ...DEMANDE, cours: [] }).success).toBe(false);
    const malForme = [{ ...DEMANDE.cours[0]!, code: "DROP TABLE" }];
    expect(demandeChatSchema.safeParse({ ...DEMANDE, cours: malForme }).success).toBe(false);
  });
});

describe("appel au modèle", () => {
  const messages = construireMessages(DEMANDE, FICHES);

  it("rend le texte de la première réponse", async () => {
    const appeler = reponseHttp({ choices: [{ message: { content: " Du forage de données. " } }] });
    await expect(demanderAMistral(messages, CLE, appeler)).resolves.toBe("Du forage de données.");
  });

  it("envoie la clé en en-tête, jamais dans le corps", async () => {
    let recu: RequestInit | undefined;
    const appeler = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      recu = init;
      return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
    }) as typeof fetch;
    await demanderAMistral(messages, CLE, appeler);
    expect((recu?.headers as Record<string, string>)["Authorization"]).toBe(`Bearer ${CLE}`);
    expect(String(recu?.body)).not.toContain(CLE);
  });

  it("signale un refus du service sans exposer sa réponse", async () => {
    await expect(
      demanderAMistral(messages, CLE, reponseHttp({ detail: "secret" }, 401)),
    ).rejects.toThrow(ErreurChat);
  });

  it("signale une réponse vide", async () => {
    await expect(demanderAMistral(messages, CLE, reponseHttp({ choices: [] }))).rejects.toThrow(
      "réponse vide",
    );
  });

  it("signale un service qui ne répond pas", async () => {
    const appeler = (async () => {
      throw new Error("réseau coupé");
    }) as typeof fetch;
    await expect(demanderAMistral(messages, CLE, appeler)).rejects.toThrow("à temps");
  });
});
