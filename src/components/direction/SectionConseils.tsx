import { useState } from "react";
import { Save, Sparkles } from "lucide-react";
import type { Conseils, ConseilsSaisie } from "@/domain/direction/conseils";
import {
  TEXTE_CONSEILS_MAX,
  TITRE_CONSEILS_MAX,
  TITRE_CONSEILS_PAR_DEFAUT,
  conseilsSaisieSchema,
} from "@/domain/direction/conseils";
import type { ChoixProgramme as Choix } from "@/domain/programmes";
import { PORTEE_IA } from "@/domain/direction/regles";
import { contientEnveloppe, nettoyerCourriel } from "@/lib/texte/conseils-texte";
import { useConseilsDirection } from "@/hooks/direction/use-conseils-direction";
import { useProgrammeDirection } from "@/hooks/direction/use-programme-direction";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ChoixProgramme } from "@/components/assistant/champs/ChoixProgramme";
import { CarteConseils } from "@/components/conseils/CarteConseils";
import { BoutonConfirme } from "@/components/direction/BoutonConfirme";
import { Squelette } from "@/components/mise-en-page/Squelette";

function Editeur({
  portee,
  conseils,
  estOccupe,
  onEnregistrer,
  onRetirer,
}: {
  portee: string;
  conseils: Conseils | null;
  estOccupe: boolean;
  onEnregistrer: (saisie: ConseilsSaisie) => Promise<boolean>;
  onRetirer: () => void;
}) {
  const [titre, setTitre] = useState(conseils?.titre ?? TITRE_CONSEILS_PAR_DEFAUT);
  const [texte, setTexte] = useState(conseils?.texte ?? "");
  const [erreur, setErreur] = useState<string | null>(null);
  const [estEnregistre, setEstEnregistre] = useState(false);
  const modifier = (suite: () => void) => {
    suite();
    setEstEnregistre(false);
  };

  async function enregistrer() {
    const valide = conseilsSaisieSchema.safeParse({ programme: portee, titre, texte });
    if (!valide.success) return setErreur(valide.error.issues[0]?.message ?? "Saisie incomplète.");
    setErreur(null);
    setEstEnregistre(await onEnregistrer(valide.data));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        className="surface space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void enregistrer();
        }}
      >
        <label className="block text-sm">
          Titre
          <input
            className="field mt-1"
            maxLength={TITRE_CONSEILS_MAX}
            value={titre}
            onChange={(e) => modifier(() => setTitre(e.target.value))}
          />
        </label>
        <label className="block text-sm">
          Texte
          <textarea
            className="field mt-1 min-h-72 font-[inherit] leading-relaxed"
            maxLength={TEXTE_CONSEILS_MAX}
            value={texte}
            placeholder="Collez ici votre courriel ou écrivez directement."
            onChange={(e) => modifier(() => setTexte(e.target.value))}
          />
        </label>
        {contientEnveloppe(texte) && (
          <p className="flex flex-wrap items-center gap-3 rounded-lg bg-muted px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              Une salutation ou une signature est présente. Les étudiants n'ont pas besoin de les
              lire.
            </span>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => modifier(() => setTexte(nettoyerCourriel(texte)))}
            >
              <Sparkles className="h-4 w-4" aria-hidden /> Retirer salutation et signature
            </button>
          </p>
        )}
        {erreur && (
          <p role="alert" className="text-sm text-destructive">
            {erreur}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn-primary" disabled={estOccupe}>
            <Save className="h-4 w-4" aria-hidden /> Publier aux étudiants
          </button>
          {estEnregistre && (
            <p role="status" className="text-sm text-muted-foreground">
              Publié : les étudiants le voient déjà.
            </p>
          )}
          {conseils && (
            <BoutonConfirme
              libelle="Retirer les recommandations publiées"
              confirmation="Retirer"
              estOccupe={estOccupe}
              onConfirmer={onRetirer}
            />
          )}
        </div>
      </form>
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-primary">Ce que voit l'étudiant</h2>
        {texte.trim() === "" ? (
          <p className="text-sm text-muted-foreground">L'aperçu apparaît dès que vous écrivez.</p>
        ) : (
          <CarteConseils titre={titre.trim() || TITRE_CONSEILS_PAR_DEFAUT} texte={texte} />
        )}
      </div>
    </div>
  );
}

export function SectionConseils({ programmes }: { programmes: Choix[] }) {
  const choix = useProgrammeDirection();
  const gestion = useConseilsDirection(choix.portee);
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Écrivez ou collez le courriel que vous envoyez d'habitude. Il s'affiche sur la page
        d'accueil des étudiants du programme choisi, mis en forme : cours en évidence, listes, liens
        cliquables. Publier remplace le texte précédent.
      </p>
      <section className="space-y-2" aria-label="Programme">
        <h2 className="text-sm font-semibold text-primary">Programme</h2>
        <ChoixProgramme
          programmes={programmes}
          valeur={choix.programme}
          onChange={choix.setProgramme}
        />
        {choix.portee === PORTEE_IA && (
          <p className="text-xs text-muted-foreground">
            Le texte s'affiche ensemble aux étudiants de la M. Sc., du D.E.S.S. et du microprogramme
            en intelligence d'affaires.
          </p>
        )}
      </section>
      {gestion.estEnMemoire && (
        <p className="rounded-lg bg-warning-soft px-4 py-3 text-sm text-warning-foreground">
          Version de démonstration : le texte publié s'affiche tout de suite, mais il est effacé au
          prochain redémarrage du serveur.
        </p>
      )}
      {gestion.erreur && (
        <BanniereEchec echec={{ titre: "Action refusée", detail: gestion.erreur }} />
      )}
      {!gestion.estCharge && !gestion.erreur && (
        <Squelette message="Chargement des recommandations…" />
      )}
      {gestion.estCharge && (
        <Editeur
          key={choix.portee}
          portee={choix.portee}
          conseils={gestion.conseils}
          estOccupe={gestion.estOccupe}
          onEnregistrer={gestion.enregistrer}
          onRetirer={() => void gestion.retirer()}
        />
      )}
    </div>
  );
}
