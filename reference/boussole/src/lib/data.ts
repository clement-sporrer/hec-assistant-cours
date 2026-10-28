export type Course = {
  code: string;
  title: string;
  credits: number;
  bloc: string;
  day: number; // 0=lun..4=ven
  start: number;
  end: number;
  campus: string;
  prof: string;
  tags: string[];
  prereq: string[];
  why: string;
};

export const PROGRAMS = [
  "B.A.A. — Bachelor en administration des affaires",
  "M. Sc. — Intelligence d'affaires",
  "DESS — Gestion",
];

export const COMPLETED = [
  { code: "1-201-96", title: "Comptabilité financière", grade: "A-", done: true },
  { code: "1-405-96", title: "Statistique appliquée", grade: "B+", done: true },
  { code: "1-506-96", title: "Gestion des opérations", grade: "A", done: true },
  { code: "1-610-96", title: "Marketing", grade: "B", done: true },
  { code: "1-701-96", title: "Technologies de l'information", grade: "A", done: true },
  { code: "1-801-96", title: "Économie managériale", grade: "B+", done: true },
  { code: "2-410-96", title: "Programmation pour l'analytique (Python)", grade: "A-", done: true },
  { code: "2-300-96", title: "Finance corporative", grade: "—", done: false },
];

export const COURSES: Record<string, Course> = {
  "3-450-96": { code: "3-450-96", title: "Apprentissage automatique en gestion", credits: 3, bloc: "Concentration Analytique", day: 1, start: 18.5, end: 21.5, campus: "Côte-Sainte-Catherine", prof: "Pr. Laurent Gagnon", tags: ["IA", "Soir"], prereq: ["1-405-96", "2-410-96"], why: "Cœur de votre intérêt pour l'IA. Vos deux préalables (Statistique, Python) sont réussis avec de bonnes notes." },
  "3-460-96": { code: "3-460-96", title: "Visualisation et storytelling de données", credits: 3, bloc: "Concentration Analytique", day: 3, start: 18.5, end: 21.5, campus: "Côte-Sainte-Catherine", prof: "Pre Amélie Roy", tags: ["Analytique", "Soir"], prereq: ["1-405-96"], why: "Complète le bloc Analytique et développe une compétence très recherchée en stage." },
  "2-300-96": { code: "2-300-96", title: "Finance corporative", credits: 3, bloc: "Tronc commun obligatoire", day: 0, start: 18.5, end: 21.5, campus: "Decelles", prof: "Pr. Marc Tremblay", tags: ["Obligatoire", "Soir"], prereq: ["1-201-96"], why: "Cours obligatoire non réussi. Le reporter retarderait l'accès à 3 cours de dernière année." },
  "3-470-96": { code: "3-470-96", title: "IA générative et transformation des organisations", credits: 3, bloc: "Cours au choix", day: 2, start: 18.5, end: 21.5, campus: "En ligne (synchrone)", prof: "Pre Sofia Benali", tags: ["IA", "Soir", "En ligne"], prereq: [], why: "Correspondance très forte avec vos intérêts. Nouveau cours offert cet hiver seulement." },
  "3-415-96": { code: "3-415-96", title: "Analytique prescriptive et optimisation", credits: 3, bloc: "Concentration Analytique", day: 1, start: 8.5, end: 11.5, campus: "Côte-Sainte-Catherine", prof: "Pr. Hugo Lefebvre", tags: ["Analytique", "Jour"], prereq: ["1-506-96"], why: "Excellent cours du bloc Analytique, mais offert le matin : contraire à votre préférence." },
  "3-120-96": { code: "3-120-96", title: "Éthique et gouvernance des données", credits: 3, bloc: "Cours au choix", day: 3, start: 15.5, end: 18.5, campus: "Decelles", prof: "Pre Claire Dubois", tags: ["IA", "Fin d'après-midi"], prereq: [], why: "Perspective complémentaire sur l'IA responsable; satisfait l'exigence de cours en éthique." },
};

export type Scenario = {
  id: string;
  name: string;
  tagline: string;
  color: "s1" | "s2" | "s3";
  courses: string[];
  scores: { preferences: number; interets: number; progression: number; charge: number };
  pros: string[];
  cons: string[];
};

export const SCENARIOS: Scenario[] = [
  { id: "A", name: "Cap sur l'IA", tagline: "Maximise vos intérêts, 100 % soir", color: "s1", courses: ["3-450-96", "3-470-96", "3-460-96"], scores: { preferences: 98, interets: 96, progression: 72, charge: 70 }, pros: ["Tous les cours le soir", "6 crédits dans la concentration Analytique"], cons: ["Finance corporative reportée à l'automne"] },
  { id: "B", name: "Équilibré", tagline: "Obligatoire réglé + IA", color: "s2", courses: ["2-300-96", "3-450-96", "3-470-96"], scores: { preferences: 95, interets: 82, progression: 90, charge: 68 }, pros: ["Règle le cours obligatoire en retard", "Garde deux cours en IA"], cons: ["Un seul cours compte dans la concentration"] },
  { id: "C", name: "Allégé", tagline: "2 cours, session plus légère", color: "s3", courses: ["2-300-96", "3-450-96"], scores: { preferences: 90, interets: 70, progression: 65, charge: 92 }, pros: ["Charge de travail réduite", "Compatible avec un emploi à temps partiel"], cons: ["Progression plus lente vers le diplôme"] },
];

export const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven"];
export const fmtH = (h: number) => `${Math.floor(h)}h${h % 1 ? "30" : "00"}`;
export const getCourse = (code: string): Course => COURSES[code]!;
