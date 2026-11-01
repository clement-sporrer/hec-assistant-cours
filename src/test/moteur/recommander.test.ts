import { describe, expect, it } from "vitest";
import type { Preferences } from "@/domain/preferences";
import type { Reponse, Requete } from "@/domain/recommandation";
import type { Regle } from "@/domain/regles";
import { groupesSeChevauchent } from "@/server/moteur/horaires";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, profilTest, regleTest, requeteTest } from "@/test/moteur/fixture";

const executer = (
  preferences: Partial<Preferences> = {},
  extra: Partial<Requete> = {},
  regles: Regle[] = [],
) => recommander(catalogueTest(), regles, requeteTest(preferences, extra));

function scenarios(reponse: Reponse) {
  if (reponse.statut !== "scenarios_disponibles")
    throw new Error(`Statut inattendu : ${reponse.statut}`);
  return reponse.scenarios;
}

const idsProposes = (reponse: Reponse) =>
  scenarios(reponse).flatMap((s) => s.cours.map((c) => c.id));

describe("recommander : horaire et choix", () => {
  it("propose des scénarios sans conflit d'horaire ni doublon de variante", () => {
    for (const scenario of scenarios(executer())) {
      const seances = scenario.cours.map((c) => c.seances);
      seances.forEach((a, i) =>
        seances.slice(i + 1).forEach((b) => expect(groupesSeChevauchent(a, b)).toBe(false)),
      );
      const codes = scenario.cours.map((c) => c.code.replace(/A$/, ""));
      expect(new Set(codes).size).toBe(codes.length);
    }
  });

  it("place les cours obligatoires en tête du meilleur scénario", () => {
    const [meilleur] = scenarios(executer());
    expect(meilleur!.cours.map((c) => c.categorie).slice(0, 2)).toEqual([
      "obligatoire_specialisation",
      "obligatoire_specialisation",
    ]);
  });

  it("propose moins de cours quand le nombre n'est pas obligatoire", () => {
    const reponse = executer({ nombre_cours: { valeur: 6, imperatif: false } });
    expect(scenarios(reponse)[0]!.cours).toHaveLength(5);
  });

  it("refuse un intérêt que le catalogue ne connaît pas, sans lancer la recherche", () => {
    const reponse = executer({
      interets: { domaines: ["Astronomie"], etiquettes: [], imperatif: true },
    });
    expect(reponse).toEqual({
      statut: "erreur",
      message: "Intérêt inconnu du catalogue : Astronomie.",
    });
  });

  it("renvoie une erreur sans horaire de même saison", () => {
    expect(executer({}, { session_cible: "E2027" }).statut).toBe("erreur");
  });
});

describe("recommander : contraintes strictes de l'étudiant", () => {
  it("ne place aucun cours dans une indisponibilité", () => {
    const reponse = executer({
      plages_interdites: [{ jour_iso: 1, debut: "08:00", fin: "12:00", niveau: "indisponible" }],
    });
    for (const scenario of scenarios(reponse))
      expect(scenario.cours.some((c) => c.seances.some((s) => s.jour_iso === 1))).toBe(false);
  });

  it("ne propose aucun cours dans une langue non cochée", () => {
    for (const scenario of scenarios(executer({ langues: ["en"] })))
      expect(scenario.cours.every((c) => c.langue === "en")).toBe(true);
  });

  it("propose d'accepter une autre langue seulement si cela donne un résultat", () => {
    const reponse = executer({ langues: ["en"], nombre_cours: { valeur: 3, imperatif: true } });
    expect(reponse.statut).toBe("aucune_solution");
    if (reponse.statut !== "aucune_solution") return;
    expect(reponse.ajustements.map((a) => a.libelle)).toContain(
      "Accepter aussi les cours en français",
    );
  });

  it("n'assouplit jamais une indisponibilité", () => {
    const reponse = executer({
      nombre_cours: { valeur: 6, imperatif: true },
      plages_interdites: [{ jour_iso: 1, debut: "08:00", fin: "12:00", niveau: "indisponible" }],
    });
    expect(reponse.statut).toBe("aucune_solution");
    if (reponse.statut !== "aucune_solution") return;
    expect(reponse.ajustements.map((a) => a.libelle)).toEqual(["Accepter moins de cours"]);
  });
});

describe("recommander : préférences de l'étudiant", () => {
  it("ne propose jamais un cours écarté, ni sa version dans l'autre langue", () => {
    const reponse = executer({
      nombre_cours: { valeur: 6, imperatif: false },
      cours_exclus: ["C_10002A", "C_20001"],
    });
    const ids = idsProposes(reponse);
    for (const id of ["C_10002", "C_10002A", "C_20001"]) expect(ids).not.toContain(id);
  });

  it("propose de remettre les cours écartés quand ce sont eux qui bloquent", () => {
    const reponse = executer({
      nombre_cours: { valeur: 5, imperatif: true },
      cours_exclus: ["C_20001"],
    });
    expect(reponse.statut).toBe("aucune_solution");
    if (reponse.statut !== "aucune_solution") return;
    const decisives = reponse.blocages.filter((b) => b.est_decisif).map((b) => b.cause);
    expect(decisives).toContain("Vous avez écarté ces cours.");
    expect(reponse.ajustements.map((a) => a.libelle)).toContain("Remettre les cours écartés");
  });

  it("évite un créneau à éviter quand une autre option existe", () => {
    const reponse = executer({
      plages_interdites: [{ jour_iso: 2, debut: "08:00", fin: "12:00", niveau: "a_eviter" }],
    });
    const [meilleur] = scenarios(reponse);
    expect(meilleur!.cours.some((c) => c.seances.some((x) => x.jour_iso === 2))).toBe(false);
  });

  it("garde un cours sur un créneau à éviter quand il le faut et le signale", () => {
    const reponse = executer({
      nombre_cours: { valeur: 5, imperatif: true },
      plages_interdites: [{ jour_iso: 4, debut: "18:00", fin: "22:00", niveau: "a_eviter" }],
    });
    const jeudi = scenarios(reponse)[0]!.cours.find((c) => c.id === "C_20001");
    expect(jeudi?.remarques).toEqual(["Sur un créneau à éviter (jeudi de 18:00 à 22:00)"]);
  });

  it("favorise un domaine d'intérêt et l'explique", () => {
    const marketing = scenarios(
      executer({ interets: { domaines: ["Marketing"], etiquettes: [], imperatif: false } }),
    )
      .flatMap((s) => s.cours)
      .find((c) => c.id === "C_20001");
    expect(marketing?.raisons).toContain("Correspond à votre intérêt : Marketing");
  });

  it("impose un cours d'un domaine obligatoire dans chaque scénario", () => {
    const reponse = executer({
      interets: { domaines: ["Sciences de la décision"], etiquettes: [], imperatif: true },
    });
    for (const scenario of scenarios(reponse))
      expect(scenario.cours.some((c) => c.domaine === "Sciences de la décision")).toBe(true);
  });

  it("fait passer un intérêt devant les obligatoires quand la priorité est aux intérêts", () => {
    const preferences = {
      nombre_cours: { valeur: 2, imperatif: true },
      interets: { domaines: ["Marketing"], etiquettes: [], imperatif: false },
    };
    expect(idsProposes(executer(preferences))).not.toContain("C_20001");
    const interets = scenarios(executer({ ...preferences, priorite: "interets" }))[0]!;
    expect(interets.cours.map((c) => c.id)).toContain("C_20001");
  });

  it("respecte le nombre de cours obligatoires choisi", () => {
    for (const scenario of scenarios(executer({ nombre_obligatoires: 1 })))
      expect(scenario.cours.filter((c) => c.categorie.startsWith("obligatoire"))).toHaveLength(1);
  });

  it("propose de laisser le moteur choisir quand le nombre d'obligatoires est impossible", () => {
    const reponse = executer(
      { nombre_cours: { valeur: 2, imperatif: true }, nombre_obligatoires: 2 },
      { profil: profilTest({ cours_reussis: ["C_10001", "C_10002"] }) },
    );
    expect(reponse.statut).toBe("aucune_solution");
    if (reponse.statut !== "aucune_solution") return;
    expect(reponse.ajustements.map((a) => a.libelle)).toContain(
      "Laisser le moteur choisir le nombre d'obligatoires",
    );
  });

  it("valorise un cours offert seulement à la saison visée et l'explique", () => {
    const reponse = executer(
      { nombre_cours: { valeur: 1, imperatif: true } },
      { profil: profilTest({ cours_reussis: ["C_10001", "C_10002", "C_60701"] }) },
    );
    const [rare] = scenarios(reponse)[0]!.cours;
    expect(rare?.id).toBe("C_20004");
    expect(rare?.raisons.join(" ")).toContain("Offert seulement à l'hiver");
  });

  it("ne compte pas une saison où le cours n'a qu'un horaire incomplet", () => {
    const catalogue = catalogueTest();
    catalogue.groupes.push({
      id: "A2025_C_20004_9",
      cours_id: "C_20004",
      session_id: "A2025",
      numero: "9",
      est_provisoire: true,
      seances: [{ jour_iso: 2, debut: "12:00", fin: null }],
    });
    const requete = requeteTest(
      { nombre_cours: { valeur: 1, imperatif: true } },
      { profil: profilTest({ cours_reussis: ["C_10001", "C_10002", "C_60701"] }) },
    );
    const [rare] = scenarios(recommander(catalogue, [], requete))[0]!.cours;
    expect(rare?.raisons.join(" ")).toContain("Offert seulement à l'hiver");
  });

  it("place en premier le cours de préparation exigé à l'admission", () => {
    const reponse = executer({}, { profil: profilTest({ est_preparation_exigee: true }) });
    expect(scenarios(reponse)[0]!.cours[0]?.id).toBe("C_20712");
  });
});

describe("recommander : parcours conseillé", () => {
  it("affiche le parcours type sans changer les scénarios", () => {
    const profil = profilTest({ saison_entree: "hiver", cours_reussis: ["C_10002"] });
    const avec = executer({}, { profil });
    const sans = executer({}, { profil: { ...profil, saison_entree: null } });
    if (avec.statut !== "scenarios_disponibles" || sans.statut !== "scenarios_disponibles")
      throw new Error("Scénarios attendus");
    expect(avec.contexte.parcours_conseille?.[0]?.cours).toEqual([
      { code: "10002", titre: "Cours C_10002", est_fait: true },
    ]);
    expect(sans.contexte.parcours_conseille).toBeNull();
    expect(idsProposes(avec)).toEqual(idsProposes(sans));
  });
});

describe("recommander : règles du programme", () => {
  const prealable = regleTest({ type: "prealable", cours: "60701", requis: "20712" });

  it("bloque un cours dont le préalable n'est pas réussi", () => {
    const reponse = executer({ nombre_cours: { valeur: 6, imperatif: false } }, {}, [prealable]);
    expect(idsProposes(reponse)).not.toContain("C_60701");
  });

  it("ouvre le cours une fois le préalable réussi", () => {
    const profil = profilTest({ cours_reussis: ["C_20712", "C_10001"] });
    expect(idsProposes(executer({}, { profil }, [prealable]))).toContain("C_60701");
  });

  it("prévient l'étudiant tant qu'aucun préalable actif n'est saisi", () => {
    const avertissements = (reponse: Reponse) =>
      reponse.statut === "scenarios_disponibles" ? reponse.avertissements.join(" ") : "";
    const profil = profilTest({ cours_reussis: ["C_20712", "C_10001"] });
    expect(avertissements(executer({}, { profil }))).toContain("Aucun préalable");
    const inactive = { ...prealable, est_active: false };
    expect(avertissements(executer({}, { profil }, [inactive]))).toContain("Aucun préalable");
    expect(avertissements(executer({}, { profil }, [prealable]))).not.toContain("Aucun préalable");
  });

  it("ignore une règle désactivée par la direction", () => {
    const profil = profilTest({ cours_reussis: ["C_10001"] });
    const reponse = executer({}, { profil }, [{ ...prealable, est_active: false }]);
    expect(idsProposes(reponse)).toContain("C_60701");
  });

  it("n'applique une règle conditionnelle que si la préparation est exigée", () => {
    const conditionnelle = { ...prealable, condition: "preparation_exigee" as const };
    const profil = profilTest({ cours_reussis: ["C_10001"] });
    expect(idsProposes(executer({}, { profil }, [conditionnelle]))).toContain("C_60701");
    const exigee = executer({}, { profil: { ...profil, est_preparation_exigee: true } }, [
      conditionnelle,
    ]);
    expect(idsProposes(exigee)).not.toContain("C_60701");
  });

  it("ouvre le cours quand l'une des alternatives du préalable est réussie", () => {
    const ouAutre = { ...prealable, alternatives: ["20004"] };
    const sansAucun = profilTest({ cours_reussis: ["C_10001"] });
    expect(idsProposes(executer({}, { profil: sansAucun }, [ouAutre]))).not.toContain("C_60701");
    const avecAlternative = profilTest({ cours_reussis: ["C_20004", "C_10001"] });
    expect(idsProposes(executer({}, { profil: avecAlternative }, [ouAutre]))).toContain("C_60701");
  });

  it("nomme toutes les alternatives quand le préalable manque", () => {
    const ouAutre = { ...prealable, alternatives: ["20004"] };
    const reponse = executer(
      { cours_imposes: ["C_60701"], nombre_cours: { valeur: 2, imperatif: false } },
      { profil: profilTest({ cours_reussis: ["C_10001"] }) },
      [ouAutre],
    );
    if (reponse.statut !== "aucune_solution") throw new Error(`Statut : ${reponse.statut}`);
    const details = reponse.blocages.flatMap((b) => b.details).join(" ");
    expect(details).toMatch(/20712 .* ou 20004/);
  });

  it("accepte un cours concomitant avec l'une de ses alternatives la même session", () => {
    const concomitant = regleTest({
      type: "concomitant",
      cours: "20001",
      requis: "20002",
      alternatives: ["20004"],
    });
    const reponse = executer({ nombre_cours: { valeur: 4, imperatif: false } }, {}, [concomitant]);
    for (const scenario of scenarios(reponse)) {
      const ids = scenario.cours.map((c) => c.id);
      if (ids.includes("C_20001"))
        expect(ids.some((id) => id === "C_20002" || id === "C_20004")).toBe(true);
    }
    expect(idsProposes(reponse)).toContain("C_20001");
  });

  it("n'accepte un cours concomitant qu'avec son cours requis la même session", () => {
    const concomitant = regleTest({ type: "concomitant", cours: "20001", requis: "20002" });
    const reponse = executer({ nombre_cours: { valeur: 4, imperatif: false } }, {}, [concomitant]);
    for (const scenario of scenarios(reponse)) {
      const ids = scenario.cours.map((c) => c.id);
      if (ids.includes("C_20001")) expect(ids).toContain("C_20002");
    }
  });
});
