// Familles d'intérêts proposées à l'étudiant, à la place d'une liste de sujets. Une famille est une courte liste de
// facettes (mots-clés français et anglais) classées par le même moteur que le sujet libre ; un cours est d'une famille
// quand sa proximité à l'ensemble de ses mots-clés dépasse SEUIL_FAMILLE. Aucun cours n'est étiqueté à la main.
// Équilibre visé : une famille compte de 15 à 60 cours du corpus, ni un domaine entier ni un sujet isolé.
export interface FamilleInteret {
  id: string;
  libelle: string;
  facettes: string[];
}

export const FAMILLES_INTERETS: FamilleInteret[] = [
  {
    id: "marches_investissement",
    libelle: "Marchés financiers et investissement",
    facettes: [
      "marchés financiers capitaux",
      "investissement portefeuille gestion d'actifs",
      "produits dérivés options",
      "ingénierie financière",
      "institutions financières",
    ],
  },
  {
    id: "finance_entreprise",
    libelle: "Finance d'entreprise et financement",
    facettes: [
      "finance d'entreprise décisions financières",
      "financement structure de capital",
      "fusions acquisitions",
      "capital de risque financement des PME",
    ],
  },
  {
    id: "marque_consommateur",
    libelle: "Marque, consommateur et recherche marketing",
    facettes: [
      "marque gestion de marque",
      "comportement du consommateur",
      "recherche marketing études de marché",
      "communication marketing publicité",
    ],
  },
  {
    id: "marketing_numerique_ventes",
    libelle: "Marketing numérique, client et ventes",
    facettes: [
      "marketing numérique médias sociaux",
      "expérience client relation client CRM",
      "vente gestion des ventes",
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
    libelle: "Statistique, optimisation et mathématiques",
    facettes: [
      "statistique probabilités inférence régression",
      "optimisation recherche opérationnelle",
      "mathématiques calcul algèbre",
      "méthodes quantitatives modélisation",
      "économétrie séries temporelles",
    ],
  },
  {
    id: "systemes_information",
    libelle: "Systèmes d'information et ERP",
    facettes: [
      "systèmes d'information",
      "progiciel de gestion intégré ERP",
      "analyse d'affaires processus d'affaires",
      "base de données",
    ],
  },
  {
    id: "transformation_numerique",
    libelle: "Transformation numérique",
    facettes: [
      "transformation numérique stratégie numérique",
      "technologies émergentes commerce électronique",
      "changement technologique gestion des TI",
    ],
  },
  {
    id: "cybersecurite_donnees",
    libelle: "Cybersécurité et gouvernance des données",
    facettes: [
      "cybersécurité sécurité informatique",
      "gouvernance des données protection des données",
      "infrastructure informatique sécurité",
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
    libelle: "Comptabilité financière et de gestion",
    facettes: [
      "comptabilité financière états financiers",
      "comptabilité de gestion contrôle de gestion coûts",
    ],
  },
  {
    id: "audit",
    libelle: "Audit et comptabilité professionnelle",
    facettes: ["audit certification", "contrôle interne fraude", "profession comptable CPA"],
  },
  {
    id: "fiscalite",
    libelle: "Fiscalité",
    facettes: ["fiscalité impôt", "droit fiscal planification fiscale"],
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
    libelle: "Opérations et amélioration continue",
    facettes: [
      "gestion des opérations",
      "qualité lean amélioration continue",
      "production planification",
    ],
  },
  {
    id: "chaine_logistique",
    libelle: "Chaîne d'approvisionnement et logistique",
    facettes: [
      "chaîne d'approvisionnement",
      "logistique entreposage transport",
      "achats approvisionnement",
    ],
  },
  {
    id: "strategie",
    libelle: "Stratégie d'entreprise",
    facettes: [
      "stratégie d'entreprise management stratégique",
      "exécution de la stratégie",
      "stratégie concurrentielle avantage concurrentiel",
      "planification stratégique diagnostic stratégique",
    ],
  },
  {
    id: "leadership",
    libelle: "Leadership et comportement organisationnel",
    facettes: [
      "leadership",
      "comportement organisationnel",
      "changement organisationnel",
      "coaching équipes de travail",
    ],
  },
  {
    id: "entrepreneuriat_innovation",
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
    id: "climat_environnement",
    libelle: "Climat, environnement et économie circulaire",
    facettes: [
      "développement durable",
      "transition climat changements climatiques",
      "environnement écologique",
      "économie circulaire",
    ],
  },
  {
    id: "responsabilite_sociale",
    libelle: "Responsabilité sociale et innovation sociale",
    facettes: [
      "responsabilité sociale des entreprises RSE",
      "innovation sociale entreprise sociale",
      "impact sociétal organisations",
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
    id: "sport",
    libelle: "Sport",
    facettes: ["sport", "organisations sportives", "coaching sportif événements sportifs"],
  },
  {
    id: "arts_culture",
    libelle: "Arts et culture",
    facettes: ["culture arts", "organismes culturels musées", "événements médias"],
  },
];

export const familleParId = (id: string): FamilleInteret | undefined =>
  FAMILLES_INTERETS.find((f) => f.id === id);
