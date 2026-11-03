// L'école dont viennent les données. Credo peut servir n'importe quelle école : seule cette fiche porte son nom,
// celui de son portail d'inscription et de sa source publique. Aujourd'hui, une seule école est disponible.
export interface Ecole {
  nom: string;
  // Où l'étudiant s'inscrit et confirme ses groupes.
  portail: string;
  // Site public d'où viennent programmes, cours et préalables.
  source: string;
  date_releve: string;
}

export const ECOLE: Ecole = {
  nom: "HEC Montréal",
  portail: "HEC en ligne",
  source: "hec.ca",
  date_releve: "2 nov. 2026",
};

// Les écoles proposées au premier écran ; l'étudiant choisit la sienne avant son programme.
export const ECOLES_DISPONIBLES: readonly Ecole[] = [ECOLE];
