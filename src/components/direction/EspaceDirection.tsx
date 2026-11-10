import { useState } from "react";
import { LogOut } from "lucide-react";
import type { EspaceDirection as Espace } from "@/lib/direction.functions";
import { SECTIONS_DIRECTION, type SectionDirection } from "@/data/direction";
import { RapportSession } from "@/components/direction/RapportSession";
import { SectionConseils } from "@/components/direction/SectionConseils";
import { SectionHoraires } from "@/components/direction/SectionHoraires";
import { SectionRemplissage } from "@/components/direction/SectionRemplissage";
import { SectionRegles } from "@/components/direction/SectionRegles";
import { TableauBord } from "@/components/direction/TableauBord";

export function EspaceDirection({
  espace,
  onDeconnecter,
}: {
  espace: Espace;
  onDeconnecter: () => void;
}) {
  const [section, setSection] = useState<SectionDirection>(SECTIONS_DIRECTION[0].id);
  const titre = SECTIONS_DIRECTION.find((s) => s.id === section)?.libelle;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-primary">{titre}</h1>
        <button type="button" className="btn-secondary print:hidden" onClick={onDeconnecter}>
          <LogOut className="h-4 w-4" /> Se déconnecter
        </button>
      </div>
      <nav aria-label="Sections de l'espace direction" className="segment flex-wrap print:hidden">
        {SECTIONS_DIRECTION.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-current={section === s.id ? "page" : undefined}
            onClick={() => setSection(s.id)}
          >
            {s.libelle}
          </button>
        ))}
      </nav>
      {section === "regles" && <SectionRegles espace={espace} />}
      {section === "conseils" && <SectionConseils programmes={espace.programmes} />}
      {section === "tableau" && <TableauBord />}
      {section === "inscriptions" && <SectionRemplissage programmes={espace.programmes} />}
      {section === "rapport" && <RapportSession />}
      {section === "horaires" && <SectionHoraires />}
    </div>
  );
}
