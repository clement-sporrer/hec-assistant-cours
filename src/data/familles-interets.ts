// Familles d'intérêts proposées à l'étudiant, à la place d'une liste de sujets. Une famille est une courte liste de
// facettes (mots-clés français et anglais), chacune classée par le même moteur que le sujet libre ; un cours est
// d'une famille quand sa meilleure facette le rapproche assez (voir SEUIL_FAMILLE). Aucun cours n'est étiqueté à la main.
export interface FamilleInteret {
  id: string;
  libelle: string;
  facettes: string[];
}

export const FAMILLES_INTERETS: FamilleInteret[] = [
  {
    id: "finance",
    libelle: "Finance et investissement",
    facettes: [
      "finance financement",
      "investissement portefeuille",
      "marchés financiers capitaux",
      "dérivés risque financier",
      "banque institutions financières",
      "évaluation d'entreprise fusions acquisitions capital de risque",
    ],
  },
  {
    id: "marketing",
    libelle: "Marketing et ventes",
    facettes: [
      "marketing",
      "marque consommateur",
      "vente relation client",
      "publicité communication marketing",
      "commerce de détail distribution",
    ],
  },
  {
    id: "analytique_ia",
    libelle: "Analytique, IA et science des données",
    facettes: [
      "science des données",
      "analytique d'affaires",
      "apprentissage automatique",
      "intelligence artificielle",
      "exploitation de données mégadonnées",
      "prévision modèles prédictifs",
    ],
  },
  {
    id: "statistique_optimisation",
    libelle: "Statistique, mathématiques et optimisation",
    facettes: [
      "statistique",
      "probabilités inférence régression",
      "optimisation recherche opérationnelle",
      "mathématiques calcul algèbre",
      "méthodes quantitatives modélisation",
      "économétrie",
    ],
  },
  {
    id: "technologies",
    libelle: "Technologies, données et cybersécurité",
    facettes: [
      "technologies de l'information",
      "systèmes d'information",
      "base de données",
      "cybersécurité",
      "progiciel de gestion intégré ERP",
      "gouvernance des données infrastructure numérique",
    ],
  },
  {
    id: "experience_utilisateur",
    libelle: "Design et expérience utilisateur",
    facettes: [
      "expérience utilisateur UX",
      "design interface interaction humain-machine",
      "prototypage",
    ],
  },
  {
    id: "comptabilite",
    libelle: "Comptabilité, audit et fiscalité",
    facettes: [
      "comptabilité",
      "audit certification",
      "fiscalité impôt",
      "états financiers information financière",
      "contrôle de gestion coûts",
    ],
  },
  {
    id: "ressources_humaines",
    libelle: "Ressources humaines",
    facettes: [
      "ressources humaines",
      "recrutement dotation sélection",
      "rémunération",
      "relations de travail",
      "talents mobilisation formation",
      "santé et sécurité du travail",
    ],
  },
  {
    id: "operations",
    libelle: "Opérations et chaîne logistique",
    facettes: [
      "opérations",
      "chaîne d'approvisionnement",
      "logistique entreposage transport",
      "production planification",
      "achats approvisionnement",
      "qualité lean amélioration continue",
    ],
  },
  {
    id: "strategie_leadership",
    libelle: "Stratégie, leadership et management",
    facettes: [
      "stratégie",
      "leadership",
      "management direction",
      "comportement organisationnel",
      "changement organisationnel",
      "équipes gestionnaire",
    ],
  },
  {
    id: "entrepreneuriat",
    libelle: "Entrepreneuriat et innovation",
    facettes: [
      "entrepreneuriat",
      "innovation",
      "création d'entreprise démarrage startup",
      "pensée design",
      "modèle d'affaires intrapreneuriat",
    ],
  },
  {
    id: "international",
    libelle: "Affaires internationales",
    facettes: [
      "affaires internationales",
      "international mondialisation",
      "marchés émergents",
      "interculturel",
      "exportation multinationale",
    ],
  },
  {
    id: "droit_ethique",
    libelle: "Droit, éthique et gouvernance",
    facettes: [
      "droit juridique",
      "éthique",
      "gouvernance conformité réglementation",
      "contrat loi responsabilité",
    ],
  },
  {
    id: "durable",
    libelle: "Développement durable et transition",
    facettes: [
      "développement durable",
      "transition climat changements climatiques",
      "environnement écologique",
      "économie circulaire",
      "responsabilité sociale ESG",
    ],
  },
  {
    id: "projets",
    libelle: "Gestion de projet",
    facettes: ["gestion de projet", "projets planification", "agile échéancier livrables"],
  },
  {
    id: "economie",
    libelle: "Économie",
    facettes: [
      "économie",
      "macroéconomie microéconomie",
      "politique monétaire",
      "économie publique concurrence marchés",
      "économétrie",
    ],
  },
  {
    id: "sport_culture",
    libelle: "Sport, arts et culture",
    facettes: ["sport", "culture arts", "organismes culturels musées", "événements médias"],
  },
  {
    id: "sante_public",
    libelle: "Santé, philanthropie et OBNL",
    facettes: [
      "santé système de santé services sociaux soins",
      "OBNL philanthropie organisme sans but lucratif",
    ],
  },
];

export const familleParId = (id: string): FamilleInteret | undefined =>
  FAMILLES_INTERETS.find((f) => f.id === id);
