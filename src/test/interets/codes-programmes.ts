import { readFileSync } from "node:fs";

// Numéros de cours de chaque programme, lus tels quels dans data/clean/programmes : bien plus vite que de valider
// les 153 fichiers, et c'est tout ce dont les mesures de couverture ont besoin.
const DOSSIER = "data/clean/programmes";

interface ProgrammeIndex {
  id: string;
}

export function codesParProgramme(): Map<string, string[]> {
  const index = JSON.parse(readFileSync(`${DOSSIER}/index.json`, "utf-8")) as ProgrammeIndex[];
  return new Map(
    index.map(({ id }) => [
      id,
      (
        JSON.parse(readFileSync(`${DOSSIER}/${id}.json`, "utf-8")) as {
          cours: Array<{ code: string }>;
        }
      ).cours.map((c) => c.code),
    ]),
  );
}
