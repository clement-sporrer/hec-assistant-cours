// Qualité des familles d'intérêts : précision@10 jugée à la main, rappel@5 sur les cours jugés pertinents,
// couverture par programme (familles proposées, familles masquées), et top des cours à relire.
// Usage : bun run evaluer-familles [--top] [id de famille ...]
import { readFileSync } from "node:fs";
import { FAMILLES_INTERETS } from "@/data/interets/familles-interets";
import {
  COURS_PAR_FAMILLE_MIN,
  coursDeLaFamille,
  famillesDisponibles,
} from "@/server/moteur/pertinence/familles";
import {
  construireIndexCours,
  type FicheIndexee,
} from "@/server/moteur/pertinence/lexique/index-cours";
import { SEUIL_FAMILLE } from "@/server/moteur/pertinence/lecture";

interface Jugement {
  attendus: string[];
  acceptes: string[];
  faux: string[];
}
interface ProgrammeIndex {
  id: string;
  type: string;
}

const lire = <T>(chemin: string) => JSON.parse(readFileSync(chemin, "utf-8")) as T;
const corpus = lire<Record<string, FicheIndexee>>("data/clean/descriptions-cours.json");
const jugements = lire<Record<string, Jugement>>("src/test/interets/jeux/familles-attendues.json");
const index = construireIndexCours(corpus);
const args = process.argv.slice(2);
const avecTop = args.includes("--top");
const voulues = args.filter((a) => a !== "--top");
const moyenne = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

console.log(
  `Seuil de famille ${SEUIL_FAMILLE}, au moins ${COURS_PAR_FAMILLE_MIN} cours pour proposer une famille.\n`,
);
console.log(
  "| Famille | Cours (corpus) | rappel@5 | précision@10 | attendus dans le top 30 | cours à juger |\n|---|---|---|---|---|---|",
);
const rappels: number[] = [];
const precisions: number[] = [];
const independants: number[] = [];
const tops: string[] = [];
for (const f of FAMILLES_INTERETS.filter((x) => voulues.length === 0 || voulues.includes(x.id))) {
  const p = coursDeLaFamille(index, f, { avecExplications: false });
  const ordre = [...p.entries()]
    .sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0]))
    .map(([code]) => code);
  const j = jugements[f.id] ?? { attendus: [], acceptes: [], faux: [] };
  const pertinents = new Set([...j.attendus, ...j.acceptes]);
  const nonJuges = ordre.slice(0, 10).filter((c) => !pertinents.has(c) && !j.faux.includes(c));
  const rappel5 =
    ordre.slice(0, 5).filter((c) => pertinents.has(c)).length / Math.min(5, pertinents.size);
  const precision10 = ordre.slice(0, 10).filter((c) => pertinents.has(c)).length / 10;
  rappels.push(rappel5);
  independants.push(
    ordre.slice(0, 30).filter((c) => j.attendus.includes(c)).length / j.attendus.length,
  );
  precisions.push(precision10);
  const membres = ordre.length;
  console.log(
    `| ${f.libelle} | ${membres} | ${rappel5.toFixed(2)} | ${precision10.toFixed(2)} | ${ordre.slice(0, 30).filter((c) => j.attendus.includes(c)).length}/${j.attendus.length} | ${nonJuges.join(" ") || "aucun"} |`,
  );
  tops.push(
    `\n## ${f.libelle}\n` +
      ordre
        .slice(0, 10)
        .map(
          (c) =>
            `${pertinents.has(c) ? "+" : j.faux.includes(c) ? "-" : "?"} ${(p.get(c)?.score ?? 0).toFixed(2)} ${c} ${corpus[c]?.titre ?? ""}`,
        )
        .join("\n"),
  );
}
console.log(
  `\nMoyenne : rappel@5 ${moyenne(rappels).toFixed(3)}, précision@10 ${moyenne(precisions).toFixed(3)} (${FAMILLES_INTERETS.length} familles) ; cours attendus écrits à part retrouvés dans le top 30 : ${moyenne(independants).toFixed(3)}`,
);
if (avecTop) console.log(tops.join("\n"));

// Couverture : pour chaque programme, les familles proposées.
const programmes = lire<ProgrammeIndex[]>("data/clean/programmes/index.json");
const parType = new Map<string, number[]>();
const parFamille = new Map<string, number>(FAMILLES_INTERETS.map((f) => [f.id, 0]));
const vides: string[] = [];
const rares: string[] = [];
for (const programme of programmes) {
  const codes = lire<{ cours: Array<{ code: string }> }>(
    `data/clean/programmes/${programme.id}.json`,
  ).cours.map((c) => c.code);
  const proposees = famillesDisponibles(index, codes);
  for (const f of proposees) parFamille.set(f.id, (parFamille.get(f.id) ?? 0) + 1);
  parType.set(programme.type, [...(parType.get(programme.type) ?? []), proposees.length]);
  if (proposees.length === 0) vides.push(programme.id);
  else if (proposees.length < 3) rares.push(`${programme.id} (${proposees.length})`);
}
console.log("\n### Couverture : familles proposées par programme\n");
console.log(
  "| Type de programme | Programmes | Familles proposées (moy.) | min | max |\n|---|---|---|---|---|",
);
for (const [type, comptes] of [...parType].sort())
  console.log(
    `| ${type} | ${comptes.length} | ${moyenne(comptes).toFixed(1)} | ${Math.min(...comptes)} | ${Math.max(...comptes)} |`,
  );
console.log(`\nProgrammes sans aucune famille : ${vides.join(", ") || "aucun"}`);
console.log(`Programmes avec moins de 3 familles : ${rares.join(", ") || "aucun"}`);
console.log("\nProgrammes où chaque famille est proposée (sur " + programmes.length + ") :");
for (const f of FAMILLES_INTERETS) console.log(`- ${f.libelle} : ${parFamille.get(f.id)}`);
