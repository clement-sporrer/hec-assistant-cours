import { useState } from "react";
import type { ChoixProgramme as Choix } from "@/domain/programmes";
import { SESSIONS_RELEVEES } from "@/data/direction";
import { libelleSession } from "@/data/sessions";
import { useProgrammeDirection } from "@/hooks/use-programme-direction";
import { useRemplissage, useRemplissageEcole } from "@/hooks/use-remplissage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { ChoixProgramme } from "@/components/assistant/champs/ChoixProgramme";
import { Segmente } from "@/components/assistant/champs/Segmente";
import { RemplissageDuProgramme } from "@/components/direction/RemplissageDuProgramme";
import { RemplissageEcole } from "@/components/direction/RemplissageEcole";
import { Squelette } from "@/components/mise-en-page/Squelette";

const OPTIONS_SESSION = SESSIONS_RELEVEES.map((id) => ({
  valeur: id,
  libelle: libelleSession(id),
}));

const VUES = [
  { valeur: "ecole", libelle: "Toute l'école" },
  { valeur: "programme", libelle: "Un programme" },
] as const;
type Vue = (typeof VUES)[number]["valeur"];

function VueEcole({ session, onOuvrir }: { session: string; onOuvrir: (titre: string) => void }) {
  const { remplissage, erreur, estOccupe } = useRemplissageEcole(session);
  return (
    <>
      {erreur && <BanniereEchec echec={{ titre: "Inscriptions indisponibles", detail: erreur }} />}
      {!remplissage && !erreur && <Squelette message="Lecture des inscriptions…" lignes={5} />}
      <div className="transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        {remplissage && <RemplissageEcole ecole={remplissage} onOuvrirProgramme={onOuvrir} />}
      </div>
    </>
  );
}

function VueProgramme({ programme, session }: { programme: string; session: string }) {
  const { remplissage, erreur, estOccupe } = useRemplissage(programme, session);
  return (
    <>
      {erreur && <BanniereEchec echec={{ titre: "Inscriptions indisponibles", detail: erreur }} />}
      {!remplissage && !erreur && <Squelette message="Lecture des inscriptions…" lignes={5} />}
      <div className="transition-opacity aria-busy:opacity-60" aria-busy={estOccupe}>
        {remplissage && <RemplissageDuProgramme r={remplissage} />}
      </div>
    </>
  );
}

// Ce qui s'est réellement passé à une session : inscrits et places, pour toute l'école puis programme par
// programme. À lire à côté du rapport de session, qui montre la demande annoncée pour la session à venir.
export function SectionRemplissage({ programmes }: { programmes: Choix[] }) {
  const choix = useProgrammeDirection();
  const [vue, setVue] = useState<Vue>("ecole");
  const [session, setSession] = useState<string>(SESSIONS_RELEVEES[0]);
  const ouvrirProgramme = (titre: string) => {
    const programme = programmes.find((p) => p.titre === titre);
    if (!programme) return;
    choix.setProgramme(programme.id);
    setVue("programme");
  };
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Les inscriptions réelles : où il ne reste plus une place, où la moitié des places est vide.
        Pour une session à venir, les inscriptions ne sont pas encore ouvertes : le rapport de
        session montre alors la demande annoncée.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Segmente label="Vue" options={[...VUES]} valeur={vue} onChange={setVue} />
        <Segmente
          label="Session"
          options={OPTIONS_SESSION}
          valeur={session}
          onChange={setSession}
        />
      </div>
      {vue === "programme" && (
        <section className="space-y-2" aria-label="Programme">
          <h2 className="text-sm font-semibold text-primary">Programme</h2>
          <ChoixProgramme
            programmes={programmes}
            valeur={choix.programme}
            onChange={choix.setProgramme}
          />
        </section>
      )}
      {vue === "ecole" ? (
        <VueEcole session={session} onOuvrir={ouvrirProgramme} />
      ) : (
        <VueProgramme programme={choix.programme} session={session} />
      )}
    </div>
  );
}
