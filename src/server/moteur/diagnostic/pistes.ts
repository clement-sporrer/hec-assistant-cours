import { LANGUES, type Cours } from "@/domain/catalogue";
import type { Preferences } from "@/domain/preferences";
import { LIBELLE_LANGUE } from "@/data/libelles";
import { CATEGORIES_OBLIGATOIRES } from "@/server/moteur/admissibilite";
import { aUneSolution, calculer, type Calcul } from "@/server/moteur/calcul";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import type { CoursBloque } from "@/server/moteur/regles";
import {
  conflitsInevitables,
  coursCandidats,
  horairesDuCours,
  nomCours,
  plafondsAtteints,
  resumer,
} from "@/server/moteur/diagnostic/descriptions";
import { aDesInterets, interetsSatisfaits } from "@/server/moteur/interets";
import { clesImposees } from "@/server/moteur/options";

export interface Etat {
  contexte: ContexteMoteur;
  // Même dossier sans les règles de la direction : sert à savoir si ce sont elles qui bloquent.
  contexteSansRegles: ContexteMoteur;
  preferences: Preferences;
  calcul: Calcul;
}

// Une contrainte candidate à l'explication, et le test qui dit si la lever seule suffit.
export interface Piste {
  cause: string;
  details: string[];
  estDecisif: () => boolean;
}

const libelleSource = (etat: Etat) => etat.contexte.session.session_source.libelle;

const candidats = (etat: Etat) => coursCandidats(etat.calcul.construites.options);

export function pisteNombreCours(etat: Etat): Piste | null {
  const { preferences, contexte } = etat;
  if (!preferences.nombre_cours.imperatif) return null;
  const demande = preferences.nombre_cours.valeur;
  const possible = calculer(contexte, {
    ...preferences,
    nombre_cours: { ...preferences.nombre_cours, imperatif: false },
  }).taille;
  // Rien ne passe même avec moins de cours : le nombre n'est pas en cause, d'autres pistes l'expliquent.
  if (possible === 0) return null;
  const tous = candidats(etat);
  const details: string[] = [];
  if (tous.length > 0 && tous.length < demande)
    details.push(
      `Cours encore possibles à la session ${libelleSource(etat)} : ${tous.map((c) => nomCours(c[0]!.cours)).join(", ")}`,
    );
  details.push(...conflitsInevitables(tous), ...plafondsAtteints(contexte, tous, demande));
  return {
    cause: `Vous voulez exactement ${demande} cours, mais au plus ${possible} tiennent ensemble avec vos autres critères.`,
    details: resumer(details),
    estDecisif: () => true,
  };
}

// Clé d'équivalence d'un cours retenu par une règle : la règle vaut aussi pour sa variante linguistique.
function cleDuBloque(contexte: ContexteMoteur, bloque: CoursBloque): string {
  const cours = contexte.catalogue.cours.find((c) => c.code === bloque.code);
  return contexte.admissibilite.cleEquivalence(cours?.id ?? bloque.code);
}

// Pour un cours imposé, ce qui l'empêche d'entrer dans un horaire ; null s'il est possible.
function raisonCoursImpose(etat: Etat, id: string): string | null {
  const { catalogue, admissibilite, regles } = etat.contexte;
  const cours = catalogue.cours.find((c) => c.id === id);
  if (!cours) return `${id} ne fait pas partie de votre programme`;
  const nom = nomCours(cours);
  const cle = admissibilite.cleEquivalence(id);
  const { construites } = etat.calcul;
  const estEcarte = (liste: Cours[]) =>
    liste.some((c) => admissibilite.cleEquivalence(c.id) === cle);
  if (admissibilite.clesReussies.has(cle)) return `${nom} est déjà fait`;
  const bloque = regles.bloques.find((b) => cleDuBloque(etat.contexte, b) === cle);
  if (bloque) return `${nom} : ${bloque.raisons.join(" ; ")}`;
  if (construites.options.some((o) => o.cle === cle)) return null;
  if (estEcarte(construites.exclusEtudiant))
    return `${nom} : vous avez aussi écarté ce cours (ou sa version dans l'autre langue)`;
  if (estEcarte(construites.exclusPlages))
    return `${nom} tombe sur vos indisponibilités (${horairesDuCours(etat.contexte, cours)})`;
  if (estEcarte(construites.exclusLangue))
    return `${nom} est dans une langue que vous n'avez pas cochée`;
  if (estEcarte(construites.sansHoraire))
    return `${nom} n'est pas offert à la session ${libelleSource(etat)}`;
  return `${nom} n'est pas ouvert à votre dossier (cheminement ou bloc de crédits déjà complet)`;
}

export function pisteCoursImposes(etat: Etat): Piste | null {
  const { preferences, contexte } = etat;
  if (preferences.cours_imposes.length === 0) return null;
  const raisons = [...new Set(preferences.cours_imposes)]
    .map((id) => raisonCoursImpose(etat, id))
    .filter((r): r is string => r !== null);
  const imposees = clesImposees(contexte, preferences);
  const conflits = conflitsInevitables(candidats(etat).filter((c) => imposees.has(c[0]!.cle)));
  return {
    cause: "Les cours que vous voulez absolument ne peuvent pas tous entrer dans votre horaire.",
    details: resumer([...raisons, ...conflits]),
    estDecisif: () => aUneSolution(contexte, { ...preferences, cours_imposes: [] }),
  };
}

export function pisteCoursExclus(etat: Etat): Piste | null {
  const { exclusEtudiant } = etat.calcul.construites;
  if (exclusEtudiant.length === 0) return null;
  return {
    cause: "Vous avez écarté ces cours.",
    details: resumer(exclusEtudiant.map(nomCours)),
    estDecisif: () => aUneSolution(etat.contexte, { ...etat.preferences, cours_exclus: [] }),
  };
}

export function pisteLangues(etat: Etat): Piste | null {
  const { exclusLangue } = etat.calcul.construites;
  if (exclusLangue.length === 0) return null;
  const acceptees = etat.preferences.langues.map((l) => LIBELLE_LANGUE[l].toLowerCase());
  return {
    cause: `Vous n'acceptez que les cours en ${acceptees.join(" et ")} : ces cours sont écartés.`,
    details: resumer(
      exclusLangue.map(
        (c) => `${nomCours(c)} (en ${c.langue ? LIBELLE_LANGUE[c.langue].toLowerCase() : "?"})`,
      ),
    ),
    estDecisif: () => aUneSolution(etat.contexte, { ...etat.preferences, langues: [...LANGUES] }),
  };
}

export function pisteIndisponibilites(etat: Etat): Piste | null {
  const { exclusPlages } = etat.calcul.construites;
  if (exclusPlages.length === 0) return null;
  return {
    cause:
      "Vos indisponibilités écartent ces cours : chacun de leurs groupes tombe sur un moment où vous n'êtes pas libre.",
    details: resumer(
      exclusPlages.map((c) => `${nomCours(c)} : ${horairesDuCours(etat.contexte, c)}`),
    ),
    estDecisif: () =>
      aUneSolution(etat.contexte, {
        ...etat.preferences,
        plages_interdites: etat.preferences.plages_interdites.filter(
          (p) => p.niveau !== "indisponible",
        ),
      }),
  };
}

export function pisteNombreObligatoires(etat: Etat): Piste | null {
  const voulu = etat.preferences.nombre_obligatoires;
  if (voulu === null) return null;
  const obligatoires = candidats(etat).filter((c) =>
    CATEGORIES_OBLIGATOIRES.includes(c[0]!.cours.categorie),
  );
  const noms = obligatoires.map((c) => nomCours(c[0]!.cours));
  return {
    cause:
      obligatoires.length < voulu
        ? `Vous voulez exactement ${voulu} cours obligatoires, mais seulement ${obligatoires.length} sont possibles à la session ${libelleSource(etat)}.`
        : `Vous voulez exactement ${voulu} cours obligatoires dans chaque scénario.`,
    details: resumer([
      ...(noms.length > 0 ? [`Obligatoires possibles : ${noms.join(", ")}`] : []),
      ...conflitsInevitables(obligatoires),
    ]),
    estDecisif: () =>
      aUneSolution(etat.contexte, { ...etat.preferences, nombre_obligatoires: null }),
  };
}

// Ce qu'il advient d'un cours qui correspond aux intérêts : possible, ou la raison de son absence.
function sortCoursInteressant(etat: Etat, cours: Cours): string {
  const { construites } = etat.calcul;
  const nom = nomCours(cours);
  if (construites.options.some((o) => o.cours.id === cours.id))
    return `${nom} : possible, mais pas avec vos autres critères`;
  if (construites.exclusPlages.includes(cours)) return `${nom} : tombe sur vos indisponibilités`;
  if (construites.exclusLangue.includes(cours)) return `${nom} : langue non cochée`;
  return `${nom} : pas offert à la session ${libelleSource(etat)}`;
}

export function pisteInterets(etat: Etat): Piste | null {
  const { interets } = etat.preferences;
  if (!interets.imperatif || !aDesInterets(interets)) return null;
  const correspondants = etat.contexte.admissibilite.admissibles.filter(
    (c) => interetsSatisfaits(c, interets).length > 0,
  );
  return {
    cause:
      correspondants.length === 0
        ? "Vous exigez un cours de vos intérêts, mais aucun cours qu'il vous reste n'y correspond."
        : "Vous exigez un cours de vos intérêts dans chaque scénario.",
    details: resumer(correspondants.map((c) => sortCoursInteressant(etat, c))),
    estDecisif: () =>
      aUneSolution(etat.contexte, {
        ...etat.preferences,
        interets: { ...interets, imperatif: false },
      }),
  };
}

// Lève les règles, sauf celles qui retiennent un cours imposé : celles-là sont expliquées avec les cours imposés.
function sansReglesListees(etat: Etat, clesGardees: Set<string>): ContexteMoteur {
  const { contexteSansRegles } = etat;
  const { admissibilite } = contexteSansRegles;
  return {
    ...contexteSansRegles,
    admissibilite: {
      ...admissibilite,
      admissibles: admissibilite.admissibles.filter(
        (c) => !clesGardees.has(admissibilite.cleEquivalence(c.id)),
      ),
    },
  };
}

export function pisteRegles(etat: Etat): Piste | null {
  const { catalogue, admissibilite, regles } = etat.contexte;
  // Un cours imposé retenu par une règle est déjà expliqué avec les cours imposés.
  const imposees = clesImposees(etat.contexte, etat.preferences);
  const bloques = regles.bloques.filter((b) => !imposees.has(cleDuBloque(etat.contexte, b)));
  const clesImposeesBloquees = new Set(
    regles.bloques.map((b) => cleDuBloque(etat.contexte, b)).filter((cle) => imposees.has(cle)),
  );
  if (bloques.length === 0 && regles.concomitants.size === 0) return null;
  const nomDeCle = (cle: string) => {
    const cours = catalogue.cours.find((c) => admissibilite.cleEquivalence(c.id) === cle);
    return cours ? nomCours(cours) : cle;
  };
  const prealables = bloques.map((b) => `${nomCours(b)} : ${b.raisons.join(" ; ")}`);
  const concomitants = [...regles.concomitants].flatMap(([cle, exigences]) =>
    exigences.map(
      (exigence) =>
        `${nomDeCle(cle)} doit être suivi avec ${exigence.map(nomDeCle).join(" ou ")} la même session`,
    ),
  );
  return {
    cause: "Des règles fixées par la direction du programme retiennent ces cours.",
    details: resumer([...prealables, ...concomitants]),
    estDecisif: () => aUneSolution(sansReglesListees(etat, clesImposeesBloquees), etat.preferences),
  };
}

// Pas une contrainte de l'étudiant : dit seulement que l'offre de la session est mince.
export function pisteOffre(etat: Etat): Piste | null {
  const { sansHoraire } = etat.calcul.construites;
  if (sansHoraire.length === 0) return null;
  return {
    cause: `${sansHoraire.length} cours qu'il vous reste ne sont pas offerts à la session ${libelleSource(etat)}.`,
    details: resumer(sansHoraire.map(nomCours)),
    estDecisif: () => false,
  };
}
