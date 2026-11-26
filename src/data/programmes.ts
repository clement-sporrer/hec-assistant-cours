import { estProgrammeIa, type Programme, type ProgrammeIa } from "@/domain/etudiant/profil";

// Structure officielle du D.E.S.S. et du microprogramme en intelligence d'affaires, relevée sur hec.ca le 29 oct. 2026.
// Tous leurs cours existent déjà dans le catalogue de la M. Sc. : seuls les blocs et les catégories changent.

interface BlocProgramme {
  id: string;
  nom: string;
  // Catégorie donnée aux cours de ce bloc dans la vue du programme (poids, badge, plafond).
  categorie: string;
  nombre_cours: number;
  codes: string[];
}

export interface StructureProgramme {
  source: string;
  blocs: BlocProgramme[];
}

const LIBELLE_PROGRAMME: Record<ProgrammeIa, string> = {
  msc: "M. Sc.",
  dess: "D.E.S.S.",
  microprogramme: "Microprogramme",
};

// Nom court des programmes IA, titre officiel des autres (ou leur identifiant faute de titre).
export const libelleProgramme = (programme: Programme, titre?: string) =>
  estProgrammeIa(programme) ? LIBELLE_PROGRAMME[programme] : (titre ?? programme);

// Total de crédits publié dans les caractéristiques de chaque page (hec.ca, relevé le 2 nov. 2026).
export const CREDITS_PROGRAMME_IA: Record<ProgrammeIa, number> = {
  msc: 45,
  dess: 30,
  microprogramme: 15,
};

// Crédits par cours indiqués sur les pages des programmes : sert à convertir les blocs en nombre de cours.
export const CREDITS_PAR_COURS_PROGRAMME = 3;

export const STRUCTURES_PROGRAMME: Record<Exclude<ProgrammeIa, "msc">, StructureProgramme> = {
  dess: {
    source: "https://www.hec.ca/programmes/dess/dess-gestion-intelligence-affaires/",
    blocs: [
      {
        id: "dess_obligatoires",
        nom: "Cours obligatoires (15 crédits)",
        categorie: "obligatoire_specialisation",
        nombre_cours: 5,
        codes: ["60105", "60600", "60602", "60619", "60701"],
      },
      {
        id: "dess_options",
        nom: "Cours à option (15 crédits)",
        categorie: "option_specialisation",
        nombre_cours: 5,
        codes: [
          "60110",
          "60151",
          "60622",
          "60607",
          "60613",
          "60615",
          "60621",
          "60629",
          "60656",
          "70611",
          "60700",
          "60702",
          "60711",
          "60712",
          "60720",
          "60771",
        ],
      },
    ],
  },
  microprogramme: {
    source:
      "https://www.hec.ca/programmes/microprogrammes-2e-cycle/microprogramme-intelligence-affaires",
    blocs: [
      {
        id: "micro_obligatoires",
        nom: "Cours obligatoires (9 crédits)",
        categorie: "obligatoire_specialisation",
        nombre_cours: 3,
        codes: ["60105", "60600", "60602"],
      },
      {
        id: "micro_option_1",
        nom: "Option, bloc 1 (1 cours)",
        categorie: "option_bloc_1",
        nombre_cours: 1,
        codes: ["60110", "60613", "60619"],
      },
      {
        id: "micro_option_2",
        nom: "Option, bloc 2 (1 cours)",
        categorie: "option_bloc_2",
        nombre_cours: 1,
        codes: ["60701", "60771"],
      },
    ],
  },
};

// Le cours au choix du D.E.S.S. (hors catalogue) ne peut pas être planifié : on le dit à l'étudiant.
export const AVERTISSEMENT_COURS_AU_CHOIX_DESS =
  "Le D.E.S.S. permet de remplacer un cours à option par un cours au choix hors programme : il n'est pas proposé ici.";

// Version des programmes publiée aujourd'hui sur hec.ca (lue le 2 nov. 2026) ; les versions passées viennent de
// l'archive de hec.ca (scripts/collecte/extraire_archive_hec_ca.py).
export const VERSION_COURANTE = "2026-2027";
// Une admission en 2025 suit la version 2025-2026.
export const versionDeLAnnee = (annee: number) => `${annee}-${annee + 1}`;

// Première année d'admission dont la structure est celle des pages hec.ca lues le 2 nov. 2026 (version 2026-2027).
// Avant, les programmes IA suivent le classeur (version 2025-2026).
const ANNEE_VERSION_OFFICIELLE = 2026;
export const estVersionOfficielle = (annee: number | null) =>
  annee !== null && annee >= ANNEE_VERSION_OFFICIELLE;

// Années d'admission proposées, de la plus récente à la plus ancienne ; au-delà, l'étudiant choisit la plus ancienne.
export const ANNEES_ADMISSION_PROPOSEES = [2026, 2025, 2024, 2023, 2022, 2021, 2020];

// Familles de programmes publiées par hec.ca, dans l'ordre où l'étudiant les cherche.
export const LIBELLE_TYPE_PROGRAMME: Record<string, string> = {
  maitrise: "Maîtrises",
  dess: "D.E.S.S.",
  microprogramme_2e_cycle: "Microprogrammes de 2e cycle",
  mba: "MBA",
  baccalaureat: "Baccalauréat",
  certificat: "Certificats",
  microprogramme_1er_cycle: "Microprogrammes de 1er cycle",
  doctorat: "Doctorat",
  microprogramme_3e_cycle: "Microprogrammes de 3e cycle",
};
export const ORDRE_TYPES_PROGRAMME = Object.keys(LIBELLE_TYPE_PROGRAMME);
export const LIBELLE_TYPE_AUTRE = "Autres programmes";
// Résultats montrés à la fois : au-delà, l'étudiant précise sa recherche.
export const RESULTATS_PROGRAMME_MAX = 8;
