// Mesure de la recherche retenue dans le cadre de chaque programme : le classement est restreint aux cours
// du programme, comme dans le moteur, et seules comptent les requêtes dont un cours pertinent s'y trouve.
import { readFileSync } from "node:fs";
import { mesurer, moyenne } from "@/test/interets/metriques";
import { classerParInteret, ordreDePertinence } from "@/server/moteur/pertinence/classer";
import type { IndexCours } from "@/server/moteur/pertinence/lexique/index-cours";

const DOSSIER_PROGRAMMES = "data/clean/programmes";
const REQUETES_PAR_PROGRAMME_MIN = 3;
const PIRES_PROGRAMMES = 6;

interface Requete {
  id: string;
  requete: string;
  pertinents: string[];
}
interface ProgrammeIndex {
  id: string;
  type: string;
}
interface ProgrammeFichier {
  cours: Array<{ code: string }>;
}

const lire = <T>(chemin: string) => JSON.parse(readFileSync(chemin, "utf-8")) as T;

export function mesurerParProgramme(index: IndexCours, requetes: Requete[]): string {
  const classements = new Map(
    requetes.map((r) => [r.id, ordreDePertinence(classerParInteret(index, r.requete))]),
  );
  const programmes = lire<ProgrammeIndex[]>(`${DOSSIER_PROGRAMMES}/index.json`);
  const lignes: Array<{ id: string; type: string; n: number; rappel5: number; rr: number }> = [];
  for (const programme of programmes) {
    const codes = new Set(
      lire<ProgrammeFichier>(`${DOSSIER_PROGRAMMES}/${programme.id}.json`).cours.map((c) => c.code),
    );
    const mesures = requetes.flatMap((r) => {
      const pertinents = new Set(r.pertinents.filter((c) => codes.has(c)));
      if (pertinents.size === 0) return [];
      const classement = (classements.get(r.id) as string[]).filter((c) => codes.has(c));
      return [mesurer(classement, pertinents)];
    });
    if (mesures.length > 0)
      lignes.push({
        id: programme.id,
        type: programme.type,
        n: mesures.length,
        rappel5: moyenne(mesures.map((m) => m.rappel5)),
        rr: moyenne(mesures.map((m) => m.rr)),
      });
  }
  const sortie = [
    `${lignes.length} programmes sur ${programmes.length} ont au moins une requête applicable.`,
    "",
    "| Type de programme | Programmes mesurés | Requêtes (moy.) | rappel@5 | MRR |",
    "|---|---|---|---|---|",
  ];
  for (const type of [...new Set(lignes.map((l) => l.type))].sort()) {
    const groupe = lignes.filter((l) => l.type === type);
    sortie.push(
      `| ${type} | ${groupe.length} | ${moyenne(groupe.map((l) => l.n)).toFixed(1)} | ${moyenne(groupe.map((l) => l.rappel5)).toFixed(3)} | ${moyenne(groupe.map((l) => l.rr)).toFixed(3)} |`,
    );
  }
  const fiables = lignes.filter((l) => l.n >= REQUETES_PAR_PROGRAMME_MIN);
  sortie.push(
    "",
    `Pires programmes (au moins ${REQUETES_PAR_PROGRAMME_MIN} requêtes) :`,
    ...[...fiables]
      .sort((a, b) => a.rappel5 - b.rappel5)
      .slice(0, PIRES_PROGRAMMES)
      .map(
        (l) =>
          `- ${l.id} : rappel@5 ${l.rappel5.toFixed(3)}, MRR ${l.rr.toFixed(3)}, ${l.n} requêtes`,
      ),
    `Global (tous programmes pondérés par leur nombre de requêtes) : rappel@5 ${(lignes.reduce((s, l) => s + l.rappel5 * l.n, 0) / lignes.reduce((s, l) => s + l.n, 0)).toFixed(3)}`,
  );
  return sortie.join("\n");
}
