import type {
  RemplissageEcole as Ecole,
  RemplissageProgramme,
} from "@/domain/direction/remplissage";
import { ECOLE } from "@/data/marque/ecole";
import { dateCourte } from "@/lib/texte/dates";
import { part } from "@/lib/affichage/proportions";
import { pluriel } from "@/lib/affichage/scenario-affichage";
import { BandeauIndicateurs, Indicateur } from "@/components/direction/Indicateurs";

function LigneProgramme({
  programme,
  onOuvrir,
}: {
  programme: RemplissageProgramme;
  onOuvrir: (id: string) => void;
}) {
  const taux = programme.places > 0 ? part(programme.inscrits, programme.places) : null;
  return (
    <tr>
      <td className="pr-4">
        <button
          type="button"
          className="block w-full py-3 text-left font-semibold text-primary underline-offset-4 hover:underline"
          onClick={() => onOuvrir(programme.id)}
        >
          {programme.titre}
        </button>
      </td>
      <td className="chiffres py-2 pr-4 text-right">{programme.cours}</td>
      <td className="chiffres py-2 pr-4 text-right">
        {programme.cours_complets || ""}
        {programme.obligatoires_complets > 0 && (
          <span className="block text-xs font-semibold text-destructive">
            dont {pluriel(programme.obligatoires_complets, "obligatoire")}
          </span>
        )}
      </td>
      <td className="chiffres py-2 pr-4 text-right">{programme.cours_sous_moitie || ""}</td>
      <td className="chiffres whitespace-nowrap py-2 text-right">
        {taux === null ? "" : `${taux} %`}
      </td>
    </tr>
  );
}

// Toute l'école pour une session : où les cours sont complets, où la moitié des places est vide, programme par
// programme. Un clic sur un programme ouvre son détail par cours.
export function RemplissageEcole({
  ecole,
  onOuvrirProgramme,
}: {
  ecole: Ecole;
  onOuvrirProgramme: (id: string) => void;
}) {
  if (ecole.programmes.length === 0)
    return (
      <p className="surface p-5 text-sm text-muted-foreground">
        Aucun groupe publié pour cette session.
      </p>
    );
  const avecObligatoireComplet = ecole.programmes.filter((p) => p.obligatoires_complets > 0);
  return (
    <div className="space-y-6">
      <BandeauIndicateurs>
        <Indicateur
          estPrincipal
          libelle="Places prises"
          valeur={ecole.places > 0 ? `${part(ecole.inscrits, ecole.places)} %` : "non publié"}
          detail={`${ecole.inscrits} inscrits pour ${ecole.places} places`}
        />
        <Indicateur
          libelle="Groupes complets"
          valeur={String(ecole.groupes_complets)}
          detail={`sur ${ecole.groupes}, avec liste d'attente`}
        />
        <Indicateur
          libelle="Groupes sous la moitié"
          valeur={String(ecole.groupes_sous_moitie)}
          detail={`sur ${ecole.groupes_mesures} groupes mesurés`}
        />
        <Indicateur
          libelle="Programmes avec un obligatoire complet"
          valeur={String(avecObligatoireComplet.length)}
          detail={`sur ${ecole.programmes.length} programmes`}
        />
      </BandeauIndicateurs>
      <section className="surface p-5">
        <h2 className="font-semibold text-primary">Par programme</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {ecole.releve_le &&
            `Places relevées dans ${ECOLE.portail} le ${dateCourte(ecole.releve_le)}. `}
          Les programmes où un cours obligatoire est complet viennent en premier. Les totaux
          ci-dessus comptent chaque groupe une fois ; un cours partagé entre programmes apparaît
          dans chacun.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="py-2 pr-4 font-semibold">Programme</th>
                <th className="py-2 pr-4 text-right font-semibold">Cours offerts</th>
                <th className="py-2 pr-4 text-right font-semibold">Complets</th>
                <th className="py-2 pr-4 text-right font-semibold">Sous la moitié</th>
                <th className="py-2 text-right font-semibold">Places prises</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ecole.programmes.map((p) => (
                <LigneProgramme key={p.id} programme={p} onOuvrir={onOuvrirProgramme} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
