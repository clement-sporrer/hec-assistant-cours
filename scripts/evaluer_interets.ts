// Compare les options de recherche par intérêt sur le jeu d'évaluation.
// Usage : bun run evaluer-interets [dossier de vecteurs denses ...]
import { readFileSync, statSync } from "node:fs";
import { mesurer, moyenne } from "@/test/interets/metriques";
import { mesurerParProgramme } from "./interets/par-programme";
import { construireIndexCours, type FicheIndexee } from "@/server/moteur/pertinence/index-cours";
import { dense, plusProchesVoisins } from "./interets/dense";
import {
  avecVoisins,
  bm25,
  bm25Scores,
  bm25Trigrammes,
  etiquettesActuelles,
  fusionRrf,
  type Corpus,
  type Systeme,
} from "./interets/systemes";

interface Requete {
  id: string;
  requete: string;
  langue: string;
  pertinents: string[];
}

const CHEMIN_CORPUS = "data/clean/descriptions-cours.json";
const JEUX: Array<[string, string]> = [
  ["calibrage", "requetes.json"],
  [
    "validation (rédigé après le glossaire, jamais utilisé pour le régler)",
    "requetes-validation.json",
  ],
  [
    "hors IA (RH, finance, marketing, opérations, comptabilité, droit, sport, culture, économie)",
    "requetes-hors-ia.json",
  ],
  [
    "validation 2 (paraphrases et anglais, rédigé avant la révision du glossaire)",
    "requetes-validation-2.json",
  ],
  [
    "validation 3 (rédigé après la révision du glossaire : le seul jeu non utilisé pour le régler)",
    "requetes-validation-3.json",
  ],
];
const DOSSIER_REQUETES = "src/test/interets";
const REPETITIONS_LATENCE = 20;

const corpus = JSON.parse(readFileSync(CHEMIN_CORPUS, "utf-8")) as Corpus;
let requeteCourante = "";
const systemes: Array<[string, Systeme]> = [
  ["(d) étiquettes actuelles", etiquettesActuelles()],
  ["(a0) BM25 sans racines", bm25(corpus, { racines: false, poidsTitre: 1 })],
  ["(a1) BM25 + racines", bm25(corpus, { racines: true, poidsTitre: 1 })],
  ["(a2) BM25 + racines + titre x3", bm25(corpus, { racines: true, poidsTitre: 3 })],
  ["(a3) BM25 trigrammes", bm25Trigrammes(corpus)],
  [
    "(a4) BM25 + racines + titre x3 + synonymes",
    bm25(corpus, { racines: true, poidsTitre: 3, synonymes: true }),
  ],
];
const lexical = bm25(corpus, { racines: true, poidsTitre: 3, synonymes: true });
const trigrammes = bm25Trigrammes(corpus);
systemes.push([
  "(a6) RRF racines + synonymes et trigrammes",
  (q) => fusionRrf(lexical(q), trigrammes(q)),
]);
for (const dossier of process.argv.slice(2)) {
  const lexicalScores = bm25Scores(corpus, { racines: true, poidsTitre: 3, synonymes: true });
  for (const [k, part] of [
    [5, 0.5],
    [5, 1],
    [10, 1],
  ] as const)
    systemes.push([
      `(a5) BM25 + synonymes + ${k} voisins x${part} (${dossier.split("/").pop()})`,
      avecVoisins(lexicalScores, plusProchesVoisins(dossier, k), part),
    ]);
  const nom = dossier.split("/").pop() as string;
  const d = dense(dossier, () => requeteCourante);
  systemes.push([`(b) dense ${nom}`, d]);
  systemes.push([`(c) hybride RRF ${nom}`, (q) => fusionRrf(lexical(q), d(q))]);
}

console.log(
  `${Object.keys(corpus).length} cours (${(statSync(CHEMIN_CORPUS).size / 1e6).toFixed(2)} Mo)`,
);
for (const [nomJeu, fichier] of JEUX) {
  const requetes = JSON.parse(readFileSync(`${DOSSIER_REQUETES}/${fichier}`, "utf-8")) as Requete[];
  const lignes: string[] = [];
  const echecs: Record<string, string[]> = {};
  for (const [nom, systeme] of systemes) {
    const mesures = requetes.map((r) => {
      requeteCourante = `${fichier}:${r.id}`;
      return mesurer(systeme(r.requete), new Set(r.pertinents));
    });
    const debut = performance.now();
    for (let i = 0; i < REPETITIONS_LATENCE; i++)
      for (const r of requetes) {
        requeteCourante = `${fichier}:${r.id}`;
        systeme(r.requete);
      }
    const latence = (performance.now() - debut) / (REPETITIONS_LATENCE * requetes.length);
    echecs[nom] = requetes.filter((_, i) => (mesures[i]?.rappel5 ?? 0) === 0).map((r) => r.id);
    lignes.push(
      `| ${nom} | ${moyenne(mesures.map((m) => m.rappel5)).toFixed(3)} | ${moyenne(mesures.map((m) => m.rappel10)).toFixed(3)} | ${moyenne(mesures.map((m) => m.rr)).toFixed(3)} | ${moyenne(mesures.map((m) => m.ndcg10)).toFixed(3)} | ${latence.toFixed(2)} |`,
    );
  }
  console.log(`\n### Jeu ${nomJeu} : ${requetes.length} requêtes\n`);
  console.log(
    "| Option | rappel@5 | rappel@10 | MRR | nDCG@10 | ms/requête |\n|---|---|---|---|---|---|",
  );
  console.log(lignes.join("\n"));
  console.log("\nRequêtes sans aucun résultat pertinent dans le top 5 :");
  for (const [nom, ids] of Object.entries(echecs))
    console.log(`- ${nom} : ${ids.join(", ") || "aucune"}`);
}

const toutesRequetes = JEUX.flatMap(([, fichier]) =>
  (JSON.parse(readFileSync(`${DOSSIER_REQUETES}/${fichier}`, "utf-8")) as Requete[]).map((r) => ({
    ...r,
    id: `${fichier}:${r.id}`,
  })),
);
console.log(
  `\n### Par programme (recherche retenue, ${toutesRequetes.length} requêtes, classement restreint aux cours du programme)\n`,
);
console.log(
  mesurerParProgramme(construireIndexCours(corpus as Record<string, FicheIndexee>), toutesRequetes),
);
