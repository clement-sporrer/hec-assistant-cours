import type { ChoixProgramme as Choix } from "@/domain/programmes";
import { SESSIONS_RELEVEES, VUES_DIRECTION, type VueDirection } from "@/data/direction/direction";
import { libelleSession } from "@/data/sessions";
import { ChoixProgramme } from "@/components/assistant/champs/ChoixProgramme";
import { Segmente } from "@/components/assistant/champs/Segmente";

const OPTIONS_SESSION = SESSIONS_RELEVEES.map((id) => ({
  valeur: id,
  libelle: libelleSession(id),
}));

// De quoi parle la lecture : toute l'école ou un programme, et quelle session. Choisi une fois, gardé d'une
// section à l'autre.
export function PorteeDirection({
  vue,
  onVue,
  session,
  onSession,
  programmes,
  programme,
  onProgramme,
}: {
  vue: VueDirection;
  onVue: (vue: VueDirection) => void;
  session: string;
  onSession: (session: string) => void;
  programmes: Choix[];
  programme: string;
  onProgramme: (id: string) => void;
}) {
  return (
    <div className="space-y-4 print:hidden">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmente label="Portée" options={[...VUES_DIRECTION]} valeur={vue} onChange={onVue} />
        <Segmente label="Session" options={OPTIONS_SESSION} valeur={session} onChange={onSession} />
      </div>
      {vue === "programme" && (
        <div className="max-w-2xl">
          <ChoixProgramme programmes={programmes} valeur={programme} onChange={onProgramme} />
        </div>
      )}
    </div>
  );
}
