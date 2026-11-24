import { ArrowRight } from "lucide-react";
import type { RemplissageEcole } from "@/domain/direction/remplissage";
import { LIGNES_VUE_ENSEMBLE } from "@/data/direction/direction";
import { ECOLE } from "@/data/marque/ecole";
import {
  COUT_ENSEIGNEMENT_PAR_GROUPE,
  SOURCE_COUT_PAR_GROUPE,
} from "@/data/direction/hypotheses-gain";
import { dateCourte } from "@/lib/texte/dates";
import { sessionDansLaPhrase } from "@/lib/texte/phrase-etat";
import { part } from "@/lib/affichage/proportions";
import { pluriel } from "@/lib/affichage/scenario-affichage";
import {
  enseignementEngage,
  programmesBloques,
  programmesSousRemplis,
} from "@/domain/direction/priorites";
import { accorder, montantArrondi, nombre } from "@/lib/affichage/synthese-direction";
import { Constat, ListeAgir } from "@/components/direction/inscriptions/Constat";

const LIGNE =
  "flex w-full items-baseline justify-between gap-4 py-3 text-left text-sm transition-colors hover:text-primary";

// L'école en une page : ce que la session a coûté en places vides, où des étudiants attendent, et les
// programmes où agir d'abord. Les tableaux complets sont dans « Inscriptions ».
export function SyntheseEcole({
  ecole,
  onOuvrirProgramme,
  onVoirDetail,
}: {
  ecole: RemplissageEcole;
  onOuvrirProgramme: (id: string) => void;
  onVoirDetail: () => void;
}) {
  if (ecole.programmes.length === 0)
    return <p className="text-sm text-muted-foreground">Aucun groupe publié pour cette session.</p>;
  const bloques = ecole.programmes.filter((p) => p.obligatoires_complets > 0).length;
  return (
    <div className="entree space-y-10">
      <header className="space-y-2">
        <h2 className="titre text-3xl text-primary sm:text-4xl">
          {sessionDansLaPhrase(ecole.session_id).replace(/^./, (c) => c.toUpperCase())},{" "}
          {part(ecole.inscrits, ecole.places)} % des places sont prises.
        </h2>
        <p className="chiffres text-sm text-muted-foreground">
          {nombre(ecole.inscrits)} inscrits pour {nombre(ecole.places)} places, dans{" "}
          {nombre(ecole.groupes)} groupes
          {ecole.releve_le && `. Relevé dans ${ECOLE.portail} le ${dateCourte(ecole.releve_le)}`}.
        </p>
      </header>

      <ul className="border-b border-border">
        <Constat
          chiffre={nombre(ecole.groupes_sous_moitie)}
          phrase={`${accorder(ecole.groupes_sous_moitie, "groupe est rempli", "groupes sont remplis")} à moins de la moitié.`}
          consequence={
            <>
              Environ{" "}
              <strong className="font-semibold text-foreground">
                {montantArrondi(enseignementEngage(ecole.groupes_sous_moitie))}
              </strong>{" "}
              d'enseignement engagé dans ces groupes. Connaître la demande avant l'inscription évite
              d'en ouvrir une partie.
            </>
          }
          hypothese={`${nombre(COUT_ENSEIGNEMENT_PAR_GROUPE)} $ par groupe (${SOURCE_COUT_PAR_GROUPE}). Le taux de l'école le remplace dès qu'il est connu.`}
        />
        <Constat
          estAlerte
          chiffre={nombre(ecole.groupes_complets)}
          phrase={`${accorder(ecole.groupes_complets, "groupe est complet", "groupes sont complets")}, avec liste d'attente.`}
          consequence="Des étudiants y attendent une place pendant que d'autres groupes restent à moitié vides : la même session a les deux."
        />
        <Constat
          estAlerte
          chiffre={nombre(bloques)}
          phrase={`${accorder(bloques, "programme a", "programmes ont")} un cours obligatoire complet.`}
          consequence="L'étudiant qui n'y entre pas attend la session suivante. Si le cours n'est offert qu'une fois l'an, il attend un an."
        />
      </ul>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <ListeAgir
          titre="Obligatoires complets : où agir d'abord"
          vide="Aucun cours obligatoire complet."
        >
          {programmesBloques(ecole.programmes, LIGNES_VUE_ENSEMBLE).map((p) => (
            <li key={p.id}>
              <button type="button" className={LIGNE} onClick={() => onOuvrirProgramme(p.id)}>
                <span className="font-semibold text-foreground">{p.titre}</span>
                <span className="chiffres shrink-0 font-semibold text-destructive">
                  {pluriel(p.obligatoires_complets, "obligatoire")}
                </span>
              </button>
            </li>
          ))}
        </ListeAgir>
        <ListeAgir
          titre="Cours à moitié vides : les plus touchés"
          vide="Aucun cours sous la moitié."
        >
          {programmesSousRemplis(ecole.programmes, LIGNES_VUE_ENSEMBLE).map((p) => (
            <li key={p.id}>
              <button type="button" className={LIGNE} onClick={() => onOuvrirProgramme(p.id)}>
                <span className="font-semibold text-foreground">{p.titre}</span>
                <span className="chiffres shrink-0 text-muted-foreground">
                  {p.cours_sous_moitie} sur {pluriel(p.cours, "cours", "cours")}
                </span>
              </button>
            </li>
          ))}
        </ListeAgir>
      </div>

      <button type="button" className="btn-secondary" onClick={onVoirDetail}>
        Tous les programmes, ligne par ligne <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
