import { ArrowRight } from "lucide-react";
import type { RemplissageCours, RemplissageSession } from "@/domain/direction/remplissage";
import { LIGNES_VUE_ENSEMBLE } from "@/data/direction/direction";
import { ECOLE } from "@/data/marque/ecole";
import { libelleSession } from "@/data/sessions";
import { dateCourte } from "@/lib/texte/dates";
import { sessionDansLaPhrase } from "@/lib/texte/phrase-etat";
import { part } from "@/lib/affichage/proportions";
import { pluriel } from "@/lib/affichage/scenario-affichage";
import { coursComplets, coursSousRemplis, placesLibres } from "@/domain/direction/priorites";
import { accorder, nombre } from "@/lib/affichage/synthese-direction";
import { Constat, ListeAgir } from "@/components/direction/inscriptions/Constat";

function LigneCours({ cours, detail }: { cours: RemplissageCours; detail: string }) {
  return (
    <li className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
      <span>
        <span className="chiffres font-semibold text-primary">{cours.code}</span>{" "}
        <span className="text-foreground">{cours.titre ?? "titre inconnu"}</span>
        {cours.est_obligatoire && (
          <span className="ml-2 text-xs font-semibold text-accent">Obligatoire</span>
        )}
      </span>
      <span className="chiffres shrink-0 text-muted-foreground">{detail}</span>
    </li>
  );
}

// Un programme en une page : les cours où ses étudiants ne trouvent plus de place, ceux qui tournent à moitié
// vides. Le tableau complet est dans « Inscriptions ».
export function SyntheseProgramme({
  r,
  onVoirDetail,
}: {
  r: RemplissageSession;
  onVoirDetail: () => void;
}) {
  if (r.cours.length === 0)
    return (
      <p className="text-sm text-muted-foreground">
        Aucun groupe publié pour ce programme à la session {libelleSession(r.session_id)}.
      </p>
    );
  const complets = coursComplets(r.cours);
  const obligatoiresComplets = complets.filter((c) => c.est_obligatoire).length;
  const sousRemplis = coursSousRemplis(r.cours);
  const libres = placesLibres(r.cours);
  return (
    <div className="entree space-y-10">
      <header className="space-y-2">
        <h2 className="titre text-3xl text-primary sm:text-4xl">
          {sessionDansLaPhrase(r.session_id).replace(/^./, (c) => c.toUpperCase())},{" "}
          {part(r.inscrits, r.places)} % des places sont prises.
        </h2>
        <p className="chiffres text-sm text-muted-foreground">
          {nombre(r.inscrits)} inscrits pour {nombre(r.places)} places, dans {nombre(r.groupes)}{" "}
          groupes. Relevé dans {ECOLE.portail} le {dateCourte(r.releve_le)}.
        </p>
      </header>

      <ul className="border-b border-border">
        <Constat
          estAlerte
          chiffre={nombre(obligatoiresComplets)}
          phrase={`${accorder(obligatoiresComplets, obligatoiresComplets === 0 ? "cours obligatoire complet" : "cours obligatoire est complet", "cours obligatoires sont complets")}.`}
          consequence={
            obligatoiresComplets === 0
              ? "Aucun étudiant du programme n'est retenu par un obligatoire sans place."
              : "L'étudiant qui n'y entre pas attend la session suivante. Si le cours n'est offert qu'une fois l'an, il attend un an."
          }
        />
        <Constat
          chiffre={nombre(sousRemplis.length)}
          phrase={`${accorder(sousRemplis.length, "cours tourne", "cours tournent")} à moins de la moitié.`}
          consequence={
            <>
              <strong className="font-semibold text-foreground">
                {pluriel(libres, "place libre", "places libres")}
              </strong>{" "}
              dans ces cours. Un cours partagé avec d'autres programmes compte tous ses inscrits.
            </>
          }
        />
        <Constat
          chiffre={nombre(complets.length - obligatoiresComplets)}
          phrase={`${accorder(
            complets.length - obligatoiresComplets,
            complets.length === obligatoiresComplets
              ? "cours à option complet"
              : "cours à option est complet",
            "cours à option sont complets",
          )}.`}
          consequence="L'étudiant se rabat sur une autre option : c'est là que la demande annoncée aide à ouvrir un groupe de plus."
        />
      </ul>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <ListeAgir titre="Complets" vide="Aucun cours complet.">
          {complets.slice(0, LIGNES_VUE_ENSEMBLE).map((c) => (
            <LigneCours
              key={c.code}
              cours={c}
              detail={pluriel(c.groupes_complets, "groupe complet", "groupes complets")}
            />
          ))}
        </ListeAgir>
        <ListeAgir titre="À moitié vides" vide="Aucun cours sous la moitié.">
          {sousRemplis.slice(0, LIGNES_VUE_ENSEMBLE).map((c) => (
            <LigneCours key={c.code} cours={c} detail={`${c.inscrits} sur ${c.places} places`} />
          ))}
        </ListeAgir>
      </div>

      <button type="button" className="btn-secondary" onClick={onVoirDetail}>
        Tous les cours, ligne par ligne <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
