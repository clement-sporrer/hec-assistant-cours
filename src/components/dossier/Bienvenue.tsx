import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { ChoixProgramme } from "@/domain/programmes";
import type { Referentiel } from "@/domain/recommandation";
import { ACCROCHE } from "@/data/produit";
import { noterArriveeBienvenue } from "@/lib/mesure-premier-horaire";
import { champsManquants, type Brouillon } from "@/components/assistant/etapes/brouillon";
import { ChampAdmission } from "@/components/dossier/ChampAdmission";
import { ChampCoursFaits } from "@/components/dossier/ChampCoursFaits";
import { ChampEcole } from "@/components/dossier/ChampEcole";
import { ChampProgramme } from "@/components/dossier/ChampProgramme";
import { ZoneDepotReleve } from "@/components/assistant/champs/ZoneDepotReleve";
import { pluriel } from "@/lib/scenario-affichage";
import { useFocusTitre } from "@/hooks/use-focus-titre";
import { useReleveEnPremier, type DossierLu } from "@/hooks/use-releve-en-premier";

const QUESTIONS = [
  "Avez-vous votre relevé de notes ?",
  "Votre école et votre programme",
  "Quand avez-vous commencé ?",
  "Quels cours avez-vous déjà faits ?",
] as const;
const [RELEVE, PROGRAMME, ADMISSION, COURS] = [0, 1, 2, 3];
const DERNIERE = COURS;

// Un nouveau relevé remplace le dossier en cours : rien d'un essai précédent ne s'y mêle.
const DOSSIER_VIDE: Partial<Brouillon> = {
  cheminement: null,
  parcours: null,
  est_preparation_exigee: false,
  est_sans_releve: false,
};

// Première visite : le relevé d'abord, qui répond aux questions à la place de l'étudiant. Sans relevé,
// ou pour ce qu'il ne dit pas, une question par écran, puis le bilan.
export function Bienvenue({
  programmes,
  referentiel,
  estReferentielPret,
  brouillon,
  set,
  ajouterCoursFaits,
  onTerminer,
  importer,
}: {
  programmes: ChoixProgramme[];
  referentiel: Referentiel;
  estReferentielPret: boolean;
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
  ajouterCoursFaits: (ids: string[]) => void;
  onTerminer: () => void;
  // Reprendre un dossier exporté sur un autre appareil, sans répondre aux questions.
  importer: React.ReactNode;
}) {
  const [question, setQuestion] = useState(RELEVE);
  const [aChoisiProgramme, setAChoisiProgramme] = useState(false);
  const [candidats, setCandidats] = useState<string[]>([]);
  const [lu, setLu] = useState<DossierLu | null>(null);
  const parcoursDe = (id: string) => programmes.find((p) => p.id === id)?.parcours ?? [];
  const parcours = parcoursDe(brouillon.programme);
  const manque =
    question === PROGRAMME && !aChoisiProgramme
      ? ["votre programme"]
      : question === ADMISSION
        ? champsManquants(brouillon, parcours)
        : [];
  const conteneur = useFocusTitre<HTMLDivElement>(question);
  const estDerniere = question === DERNIERE;

  // Première visite sur cet appareil (dans cet onglet) : le départ de la mesure « arrivée → premier horaire ».
  useEffect(() => {
    noterArriveeBienvenue();
  }, []);

  // Le relevé lu, on ne pose que les questions auxquelles il n'a pas répondu.
  const recevoirDossier = (dossier: DossierLu) => {
    const lu: Partial<Brouillon> = {
      ...DOSSIER_VIDE,
      annee_admission: dossier.annee_admission,
      saison_entree: dossier.saison_entree,
      cours_reussis: dossier.cours_ids,
    };
    setCandidats(dossier.candidats);
    setLu(dossier);
    if (dossier.programme === null) {
      set(lu);
      return setQuestion(PROGRAMME);
    }
    const suivant = { ...brouillon, ...lu, programme: dossier.programme };
    set({ ...lu, programme: dossier.programme });
    setAChoisiProgramme(true);
    setQuestion(
      champsManquants(suivant, parcoursDe(dossier.programme)).length > 0 ? ADMISSION : COURS,
    );
  };
  const releve = useReleveEnPremier(recevoirDossier);
  const avancer = async () => {
    if (estDerniere) return onTerminer();
    if (question === ADMISSION)
      ajouterCoursFaits(
        await releve.coursEnAttente(brouillon.programme, brouillon.annee_admission),
      );
    setQuestion(question + 1);
  };
  const candidatsProposes = programmes.filter((p) => candidats.includes(p.id));

  return (
    <div ref={conteneur} className="mx-auto max-w-2xl space-y-8">
      {question === RELEVE && (
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">{ACCROCHE}</h1>
          <p className="text-lg text-muted-foreground">
            Votre relevé, puis votre bilan : les crédits faits et ce qu'il vous reste. Sans relevé,
            trois questions. Vos réponses restent sur cet appareil.
          </p>
        </div>
      )}

      <form
        className="surface space-y-8 p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          if (manque.length === 0) void avancer();
        }}
      >
        <header className="space-y-1">
          <p className="chiffres text-sm text-muted-foreground">
            Question {question + 1} sur {QUESTIONS.length}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-primary">{QUESTIONS[question]}</h2>
        </header>

        {lu && question > RELEVE && (
          <p role="status" className="rounded-lg bg-accent-soft px-4 py-3 text-sm text-foreground">
            <span className="font-semibold">Lu dans votre relevé :</span>{" "}
            {[
              lu.programme && programmes.find((p) => p.id === lu.programme)?.titre,
              lu.annee_admission && `admission en ${lu.annee_admission}`,
              pluriel(lu.cours_ids.length, "cours fait", "cours faits"),
            ]
              .filter(Boolean)
              .join(", ")}
            . Corrigez ce qui est faux, complétez ce qui manque.
          </p>
        )}
        {question === RELEVE && (
          <ZoneDepotReleve
            etat={releve.etat}
            aide="PDF du dossier étudiant. Il donne votre programme, votre année d'admission et vos cours faits. Lu une fois, jamais conservé."
            onFichier={(fichier) => void releve.importer(fichier)}
          />
        )}
        {question === PROGRAMME && <ChampEcole />}
        {question === PROGRAMME && candidatsProposes.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">
              Votre relevé correspond à plusieurs programmes. Lequel est le vôtre ?
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {candidatsProposes.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="tuile"
                  aria-pressed={aChoisiProgramme && brouillon.programme === p.id}
                  onClick={() => {
                    set({ programme: p.id });
                    setAChoisiProgramme(true);
                  }}
                >
                  <span className="font-semibold text-primary">{p.titre}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {question === PROGRAMME && (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Programme</p>
            <ChampProgramme
              programmes={programmes}
              brouillon={brouillon}
              set={set}
              estRechercheOuverte={!aChoisiProgramme}
              onChoisi={() => setAChoisiProgramme(true)}
            />
          </div>
        )}
        {question === ADMISSION && (
          <ChampAdmission parcours={parcours} brouillon={brouillon} set={set} />
        )}
        {question === COURS && (
          <ChampCoursFaits
            referentiel={referentiel}
            estReferentielPret={estReferentielPret}
            brouillon={brouillon}
            set={set}
            ajouterCoursFaits={ajouterCoursFaits}
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          {question > RELEVE ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setQuestion(question - 1)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden /> Retour
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-3">
            {manque.length > 0 && (
              <span className="text-sm text-muted-foreground">
                Choisissez {manque.join(" et ")}.
              </span>
            )}
            <button type="submit" className="btn-primary" disabled={manque.length > 0}>
              {estDerniere
                ? "Voir mon bilan"
                : question === RELEVE
                  ? "Continuer sans relevé"
                  : "Continuer"}
            </button>
          </div>
        </div>
      </form>

      {question === RELEVE && importer}
    </div>
  );
}
