import type { Catalogue, Cours, Groupe } from "@/domain/catalogue";
import { preferencesInitiales, type Preferences } from "@/domain/preferences";
import type { Profil } from "@/domain/profil";
import { PORTEE_IA, type Regle } from "@/domain/regles";
import type { Requete } from "@/domain/recommandation";

// Catalogue minimal de test, indépendant des vraies données HEC.
const cours = (id: string, categorie: string, extra: Partial<Cours> = {}): Cours => ({
  id,
  code: id.replace("C_", ""),
  titre: `Cours ${id}`,
  type: "cours",
  credits: null,
  langue: id.endsWith("A") ? "en" : "fr",
  categorie,
  cheminement: null,
  domaine: null,
  exclu_des_cohortes_des: null,
  note: null,
  ...extra,
});

const groupe = (
  coursId: string,
  numero: string,
  jour: number,
  debut: string,
  fin: string,
  session = "H2026",
): Groupe => ({
  id: `${session}_${coursId}_${numero}`,
  cours_id: coursId,
  session_id: session,
  numero,
  est_provisoire: true,
  seances: [{ jour_iso: jour, debut, fin }],
});

const COURS_OFFERTS_AUSSI_A_L_AUTOMNE = [
  "C_10001",
  "C_10002",
  "C_10002A",
  "C_20001",
  "C_20002",
  "C_20003",
  "C_30001",
  "C_60701",
  "C_20712",
];

export function catalogueTest(): Catalogue {
  return {
    genere_le: "2026-10-28T00:00:00+00:00",
    source: "fixture",
    version_programme: { id: "PV_TEST", annee_reference: "2025-2026" },
    sessions: [
      { id: "H2025", annee: 2025, saison: "hiver", libelle: "Hiver 2025" },
      { id: "H2026", annee: 2026, saison: "hiver", libelle: "Hiver 2026" },
      { id: "A2025", annee: 2025, saison: "automne", libelle: "Automne 2025" },
    ],
    cours: [
      cours("C_10001", "obligatoire_specialisation"),
      cours("C_10002", "obligatoire_specialisation"),
      cours("C_10002A", "obligatoire_specialisation"),
      cours("C_20001", "option_specialisation", { domaine: "Marketing" }),
      cours("C_20002", "option_specialisation", { domaine: "Sciences de la décision" }),
      // Seul cours offert uniquement à l'hiver : sert aux tests de rareté.
      cours("C_20004", "option_specialisation"),
      cours("C_20003", "option_specialisation", {
        domaine: "Marketing",
        exclu_des_cohortes_des: "A2025",
      }),
      cours("C_30001", "avance", { cheminement: "THESIS" }),
      cours("C_40001", "activite_recherche", { type: "memoire", cheminement: "THESIS" }),
      cours("C_60701", "obligatoire_specialisation"),
      cours("C_20712", "preparation"),
    ],
    equivalences: [["C_10002", "C_10002A"]],
    groupes: [
      groupe("C_10001", "1", 1, "08:30", "11:30"),
      groupe("C_10002", "1", 1, "08:30", "11:30"),
      groupe("C_10002", "2", 2, "08:30", "11:30"),
      groupe("C_10002A", "1", 3, "08:30", "11:30"),
      groupe("C_20001", "1", 4, "18:45", "21:45"),
      groupe("C_20002", "1", 5, "12:00", "15:00"),
      groupe("C_20003", "1", 5, "15:30", "18:30"),
      groupe("C_30001", "1", 3, "15:30", "18:30"),
      groupe("C_60701", "1", 1, "08:30", "11:30"),
      groupe("C_20712", "1", 3, "12:00", "15:00"),
      groupe("C_20004", "1", 3, "15:30", "18:30"),
      ...COURS_OFFERTS_AUSSI_A_L_AUTOMNE.map((id) => groupe(id, "1", 2, "08:30", "11:30", "A2025")),
      {
        ...groupe("C_20002", "1", 2, "12:00", "15:00", "H2025"),
        seances: [{ jour_iso: 2, debut: "12:00", fin: null }],
      },
    ],
    blocs: [
      {
        id: "B_REQ",
        categorie: "obligatoire_specialisation",
        cheminement: null,
        nom: "Obligatoires",
        credits_min: 9,
        credits_max: 9,
      },
      {
        id: "B_OPT_T",
        categorie: "option_specialisation",
        cheminement: "THESIS",
        nom: "Options mémoire",
        credits_min: 3,
        credits_max: 3,
      },
      {
        id: "B_OPT_P",
        categorie: "option_specialisation",
        cheminement: "PROJECT",
        nom: "Options projet",
        credits_min: 15,
        credits_max: 18,
      },
    ],
    parcours_types: [
      {
        cheminement: "PROJECT",
        saison_entree: "hiver",
        etapes: [
          { ordre: 1, libelle: "Hiver 1", cours_ids: ["C_10002"] },
          { ordre: 3, libelle: "Automne 1", cours_ids: ["C_10001"] },
        ],
      },
    ],
  };
}

export const profilTest = (extra: Partial<Profil> = {}): Profil => ({
  programme: "msc",
  cheminement: "PROJECT",
  parcours: null,
  saison_entree: null,
  annee_admission: null,
  est_preparation_exigee: false,
  cours_reussis: [],
  ...extra,
});

export function requeteTest(
  preferences: Partial<Preferences> = {},
  extra: Partial<Requete> = {},
): Requete {
  return {
    session_cible: "H2027",
    profil: profilTest(),
    preferences: { ...preferencesInitiales(), ...preferences },
    ...extra,
  };
}

export const regleTest = (extra: Partial<Regle> = {}): Regle => ({
  id: "00000000-0000-4000-8000-000000000001",
  programme: PORTEE_IA,
  type: "prealable",
  cours: "60701",
  requis: "20712",
  alternatives: [],
  condition: "toujours",
  note: null,
  est_active: true,
  mis_a_jour_le: "2026-10-28T00:00:00.000Z",
  ...extra,
});
