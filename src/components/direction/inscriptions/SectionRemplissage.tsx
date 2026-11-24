import type { VueDirection } from "@/data/direction/direction";
import { useRemplissage, useRemplissageEcole } from "@/hooks/direction/use-remplissage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { RemplissageDuProgramme } from "@/components/direction/inscriptions/RemplissageDuProgramme";
import { RemplissageEcole } from "@/components/direction/inscriptions/RemplissageEcole";
import { SyntheseEcole } from "@/components/direction/inscriptions/SyntheseEcole";
import { SyntheseProgramme } from "@/components/direction/inscriptions/SyntheseProgramme";
import { Squelette } from "@/components/mise-en-page/Squelette";

// Ce que la lecture montre : les constats d'abord (vue d'ensemble), ou les tableaux ligne par ligne.
type NiveauLecture = "synthese" | "detail";

interface Props {
  niveau: NiveauLecture;
  session: string;
  onOuvrirProgramme: (id: string) => void;
  onVoirDetail: () => void;
}

function LectureEcole({ niveau, session, onOuvrirProgramme, onVoirDetail }: Props) {
  const { remplissage, erreur, estOccupe } = useRemplissageEcole(session);
  return (
    <>
      {erreur && <BanniereEchec echec={{ titre: "Inscriptions indisponibles", detail: erreur }} />}
      {!remplissage && !erreur && <Squelette message="Lecture des inscriptions…" lignes={5} />}
      <div className="transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        {remplissage && niveau === "synthese" && (
          <SyntheseEcole
            ecole={remplissage}
            onOuvrirProgramme={onOuvrirProgramme}
            onVoirDetail={onVoirDetail}
          />
        )}
        {remplissage && niveau === "detail" && (
          <RemplissageEcole ecole={remplissage} onOuvrirProgramme={onOuvrirProgramme} />
        )}
      </div>
    </>
  );
}

function LectureProgramme({
  niveau,
  session,
  programme,
  onVoirDetail,
}: Props & { programme: string }) {
  const { remplissage, erreur, estOccupe } = useRemplissage(programme, session);
  return (
    <>
      {erreur && <BanniereEchec echec={{ titre: "Inscriptions indisponibles", detail: erreur }} />}
      {!remplissage && !erreur && <Squelette message="Lecture des inscriptions…" lignes={5} />}
      <div className="transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        {remplissage && niveau === "synthese" && (
          <SyntheseProgramme r={remplissage} onVoirDetail={onVoirDetail} />
        )}
        {remplissage && niveau === "detail" && <RemplissageDuProgramme r={remplissage} />}
      </div>
    </>
  );
}

// Ce qui s'est réellement passé à une session, pour toute l'école ou pour un programme : en constats (vue
// d'ensemble) ou en tableaux (inscriptions). La portée et la session se choisissent une fois, au-dessus.
export function SectionRemplissage({
  vue,
  programme,
  ...lecture
}: Props & { vue: VueDirection; programme: string }) {
  return vue === "ecole" ? (
    <LectureEcole {...lecture} />
  ) : (
    <LectureProgramme {...lecture} programme={programme} />
  );
}
