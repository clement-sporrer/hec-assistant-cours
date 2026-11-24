import { describe, expect, it } from "vitest";
import {
  avecParcours,
  avecPreferences,
  brouillonInitial,
  brouillonSchema,
  champsManquants,
  champsManquantsSession,
  parcoursAffiche,
  versProfil,
  versRequete,
} from "@/lib/fichiers/brouillon";

// Le brouillon gardé dans l'onglet est relu après un rechargement : seule une forme valide est reprise.
describe("brouillon gardé dans l'onglet", () => {
  it("relit un brouillon sauvegardé tel quel", () => {
    const brouillon = { ...brouillonInitial(), session_cible: "H2027", cheminement: "THESIS" };
    const relu = brouillonSchema.safeParse(JSON.parse(JSON.stringify(brouillon)));
    expect(relu.success && relu.data).toEqual(brouillon);
  });

  it("ignore un brouillon d'une forme inattendue", () => {
    expect(brouillonSchema.safeParse({ session_cible: "demain" }).success).toBe(false);
  });
});

describe("dossier d'un programme officiel", () => {
  const brouillon = {
    ...brouillonInitial(),
    session_cible: "H2027",
    programme: "maitrise-finance",
    annee_admission: 2026,
  };

  it("demande l'année d'admission, qui fixe la version du programme", () => {
    expect(champsManquants({ ...brouillon, annee_admission: null })).toEqual([
      "votre année d'admission",
    ]);
  });

  it("demande le parcours quand le programme en publie plusieurs", () => {
    expect(champsManquants(brouillon, ["Mémoire", "Projet supervisé"])).toEqual(["votre parcours"]);
  });

  it("n'en demande pas quand le programme n'en a qu'un", () => {
    expect(champsManquants(brouillon, [])).toEqual([]);
  });

  it("envoie le parcours choisi et jamais le cheminement de la M. Sc. IA", () => {
    const requete = versRequete({ ...brouillon, parcours: "Mémoire", cheminement: "THESIS" }, [
      "Mémoire",
      "Projet supervisé",
    ]);
    expect([requete?.profil.parcours, requete?.profil.cheminement]).toEqual(["Mémoire", null]);
  });

  it("lit un ancien brouillon (domaines, thèmes, exiger) sans le casser et sans garder ces champs", () => {
    const ancien = {
      ...brouillon,
      preferences: {
        ...brouillon.preferences,
        interets: { domaines: ["Marketing"], etiquettes: ["statistique"], imperatif: true },
      },
    };
    const relu = brouillonSchema.safeParse(ancien);
    expect(relu.success).toBe(true);
    expect(relu.data?.preferences.interets).toEqual({});
  });

  it("garde les familles et le sujet choisis", () => {
    const choisi = {
      ...brouillon,
      parcours: "Mémoire",
      session_cible: "H2027",
      preferences: {
        ...brouillon.preferences,
        interets: { ...brouillon.preferences.interets, familles: ["finance"], texte: "risque" },
      },
    };
    const { interets } = versRequete(choisi, ["Mémoire"])!.preferences;
    expect([interets.familles, interets.texte]).toEqual([["finance"], "risque"]);
  });
});

describe("profil gardé sur l'appareil", () => {
  const dossier = { ...brouillonInitial(), cheminement: "THESIS" as const, annee_admission: 2025 };

  it("existe dès que le dossier est complet, sans session visée", () => {
    expect(versProfil(dossier)?.annee_admission).toBe(2025);
    expect(champsManquantsSession(dossier)).toEqual(["la session visée"]);
  });

  it("n'existe pas tant que le dossier est incomplet", () => {
    expect(versProfil({ ...dossier, annee_admission: null })).toBeNull();
  });
});

describe("parcours unifié", () => {
  const msc = { ...brouillonInitial(), programme: "msc", annee_admission: 2025 };

  it("fait choisir le mémoire de la M. Sc. IA comme un parcours", () => {
    const choisi = { ...msc, ...avecParcours(msc, "Mémoire") };
    expect([choisi.cheminement, parcoursAffiche(choisi)]).toEqual(["THESIS", "Mémoire"]);
  });

  it("garde le parcours publié des autres programmes", () => {
    const finance = { ...brouillonInitial(), programme: "maitrise-finance" };
    expect(avecParcours(finance, "Projet supervisé")).toEqual({ parcours: "Projet supervisé" });
  });

  it("demande « votre parcours » à la M. Sc. IA sans cheminement", () => {
    expect(champsManquants(msc, ["Mémoire", "Projet supervisé"])).toEqual(["votre parcours"]);
  });
});

describe("réglages changés depuis les résultats", () => {
  const dossier = {
    ...brouillonInitial(),
    session_cible: "H2027",
    cheminement: "THESIS" as const,
    annee_admission: 2025,
  };

  it("garde les cours cochés après la recherche", () => {
    const coche = { ...dossier, cours_reussis: ["C_60105"] };
    const ajuste = avecPreferences(coche, coche.preferences);
    expect(ajuste?.requete.profil.cours_reussis).toEqual(["C_60105"]);
    expect(ajuste?.brouillon.cours_reussis).toEqual(["C_60105"]);
  });

  it("ne lance rien tant que le dossier est incomplet", () => {
    expect(avecPreferences({ ...dossier, annee_admission: null }, dossier.preferences)).toBeNull();
  });
});
