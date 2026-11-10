// Texte d'un relevé non officiel de HEC Montréal tel que le PDF le donne, d'après un vrai relevé du 2 nov. 2026.
// Nom, adresse, matricule et date de naissance sont inventés ; la structure et les libellés sont ceux de HEC.
export const lignesReleveHec = (programme: string, trimestres: Record<string, string[]>) => [
  "Releve de notes non officiel",
  "Tremblay, Camille",
  "100 Rue Fictive",
  "Montreal, QC",
  "H0H 0H0",
  "Date d'impression :",
  "Matricule du dossier HEC :",
  "2026-11-02",
  "11000000",
  "2000-01-01",
  "Matiere Cours Titre du cours Nombre Credit Note Moyenne Remarque",
  "2e cycle",
  ...Object.entries(trimestres).flatMap(([trimestre, cours]) => [
    trimestre,
    `Programme : ${programme}`,
    ...cours,
    "Moy. trim.: 0.00 Credits acquis : 0.0",
  ]),
  "2e cycle - Total",
  "Fin du releve",
];

export const RELEVE_MSC_IA = lignesReleveHec("M.Sc. Intelligence d'affaires", {
  "Automne 2026": [
    "MATH 60602 Analyse multidimens. appliquee 3.0 **",
    "MATH 60615 Analyse de decision 3.0 **",
    "MATH 60619 Analyse et inference stat. 3.0 **",
    "TECH 60711 Appl. Intelligence artif. 3.0 **",
  ],
});
