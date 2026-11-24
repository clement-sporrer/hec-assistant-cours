import { LogOut } from "lucide-react";
import type { EspaceDirection as Espace } from "@/lib/fonctions/direction.functions";
import { GROUPES_DIRECTION, SECTIONS_DIRECTION } from "@/data/direction/direction";
import type { PorteeDirection as Portee } from "@/domain/direction/portee";
import { useProgrammeDirection } from "@/hooks/direction/use-programme-direction";
import { PorteeDirection } from "@/components/direction/PorteeDirection";
import { RapportSession } from "@/components/direction/statistiques/RapportSession";
import { SectionConseils } from "@/components/direction/SectionConseils";
import { SectionRemplissage } from "@/components/direction/inscriptions/SectionRemplissage";
import { SectionRegles } from "@/components/direction/regles/SectionRegles";
import { TableauBord } from "@/components/direction/statistiques/TableauBord";

const LIEN =
  "flex w-full items-center whitespace-nowrap rounded-lg px-3 py-2 text-left pointer-coarse:min-h-11 text-sm font-semibold text-muted-foreground transition-colors duration-150 hover:text-primary active:bg-muted aria-[current=page]:bg-accent-soft aria-[current=page]:text-primary";

// L'espace de la direction : un menu en deux temps (lire, régler) et, pour les lectures, une portée choisie une
// fois (toute l'école ou un programme, quelle session). La vue d'ensemble ouvre l'espace.
export function EspaceDirection({
  espace,
  portee,
  onPortee,
  onDeconnecter,
}: {
  espace: Espace;
  portee: Portee;
  onPortee: (changement: Partial<Portee>) => void;
  onDeconnecter: () => void;
}) {
  const { section, vue, session } = portee;
  const setSection = (s: Portee["section"]) => onPortee({ section: s });
  const choix = useProgrammeDirection();
  const titre = SECTIONS_DIRECTION.find((s) => s.id === section)?.libelle;
  const estLecture = section === "synthese" || section === "inscriptions";
  const ouvrirProgramme = (id: string) => {
    choix.setProgramme(id);
    onPortee({ vue: "programme" });
  };

  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12">
      <nav
        aria-label="Sections de l'espace direction"
        className="-mx-4 mb-8 flex gap-1 overflow-x-auto border-b border-border px-4 pb-3 lg:sticky lg:top-6 lg:mx-0 lg:mb-0 lg:block lg:space-y-6 lg:self-start lg:overflow-visible lg:border-0 lg:p-0 print:hidden"
      >
        {GROUPES_DIRECTION.map((groupe) => (
          <div key={groupe} className="flex gap-1 lg:block lg:space-y-0.5">
            <p className="hidden px-3 pb-1 text-xs font-semibold text-muted-foreground lg:block">
              {groupe}
            </p>
            {SECTIONS_DIRECTION.filter((s) => s.groupe === groupe).map((s) => (
              <button
                key={s.id}
                type="button"
                className={LIEN}
                aria-current={section === s.id ? "page" : undefined}
                onClick={() => setSection(s.id)}
              >
                {s.libelle}
              </button>
            ))}
          </div>
        ))}
        <button type="button" className={`${LIEN} gap-2 lg:mt-6`} onClick={onDeconnecter}>
          <LogOut className="h-4 w-4 shrink-0" aria-hidden /> Se déconnecter
        </button>
      </nav>

      <div className="min-w-0 space-y-8">
        <h1 className="text-2xl text-primary">{titre}</h1>
        {estLecture && (
          <PorteeDirection
            vue={vue}
            onVue={(v) => onPortee({ vue: v })}
            session={session}
            onSession={(s) => onPortee({ session: s as Portee["session"] })}
            programmes={espace.programmes}
            programme={choix.programme}
            onProgramme={choix.setProgramme}
          />
        )}
        {estLecture && (
          <SectionRemplissage
            niveau={section === "synthese" ? "synthese" : "detail"}
            vue={vue}
            session={session}
            programme={choix.programme}
            onOuvrirProgramme={ouvrirProgramme}
            onVoirDetail={() => setSection("inscriptions")}
          />
        )}
        {section === "tableau" && <TableauBord />}
        {section === "rapport" && <RapportSession programmes={espace.programmes} />}
        {section === "conseils" && <SectionConseils programmes={espace.programmes} />}
        {section === "regles" && <SectionRegles espace={espace} />}
      </div>
    </div>
  );
}
