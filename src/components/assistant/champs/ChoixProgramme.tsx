import { useState } from "react";
import { Search } from "lucide-react";
import type { ChoixProgramme as Programme } from "@/domain/programmes";
import {
  LIBELLE_TYPE_AUTRE,
  LIBELLE_TYPE_PROGRAMME,
  RESULTATS_PROGRAMME_MAX,
} from "@/data/programmes";
import { chercherProgrammes } from "@/lib/recherche-programme";
import { pluriel } from "@/lib/affichage/scenario-affichage";

const libelleType = (type: string | null) =>
  (type && LIBELLE_TYPE_PROGRAMME[type]) || LIBELLE_TYPE_AUTRE;

// Recherche parmi tous les programmes de HEC ; le programme choisi reste affiché avec de quoi en changer.
export function ChoixProgramme({
  programmes,
  valeur,
  onChange,
  estRechercheOuverte = false,
}: {
  programmes: Programme[];
  valeur: string;
  onChange: (id: string) => void;
  // À la bienvenue, l'étudiant cherche son programme : rien n'est choisi à sa place.
  estRechercheOuverte?: boolean;
}) {
  const choisi = programmes.find((p) => p.id === valeur) ?? null;
  const [estEnRecherche, setEstEnRecherche] = useState(estRechercheOuverte || choisi === null);
  const [recherche, setRecherche] = useState("");
  const resultats = chercherProgrammes(programmes, recherche, RESULTATS_PROGRAMME_MAX);

  if (choisi && !estEnRecherche)
    return (
      <div className="tuile flex-row items-center justify-between gap-4" aria-live="polite">
        <span>
          <span className="block font-semibold text-primary">{choisi.titre}</span>
          <span className="text-sm text-muted-foreground">{libelleType(choisi.type)}</span>
        </span>
        <button type="button" className="btn-secondary" onClick={() => setEstEnRecherche(true)}>
          Changer
        </button>
      </div>
    );

  const choisir = (id: string) => {
    onChange(id);
    setRecherche("");
    setEstEnRecherche(false);
  };
  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Rechercher un programme</span>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          className="field pl-9"
          placeholder="Ex. : maîtrise finance, D.E.S.S. marketing"
          value={recherche}
          autoFocus={choisi !== null}
          aria-controls="programmes-trouves"
          onChange={(e) => setRecherche(e.target.value)}
        />
      </label>
      <p
        role="status"
        className={resultats.length === 0 ? "text-sm text-muted-foreground" : "sr-only"}
      >
        {resultats.length === 0
          ? "Aucun programme ne correspond."
          : pluriel(resultats.length, "programme affiché", "programmes affichés")}
      </p>
      {resultats.length > 0 && (
        <ul id="programmes-trouves" aria-label="Programmes" className="space-y-2">
          {resultats.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={p.id === valeur}
                onClick={() => choisir(p.id)}
                className="tuile w-full text-left"
              >
                <span className="font-semibold text-primary">{p.titre}</span>
                <span className="text-sm text-muted-foreground">
                  {libelleType(p.type)}
                  {p.parcours.length > 1 &&
                    ` · ${pluriel(p.parcours.length, "parcours", "parcours")}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {choisi && !estRechercheOuverte && (
        <button type="button" className="btn-secondary" onClick={() => setEstEnRecherche(false)}>
          Garder {choisi.titre}
        </button>
      )}
    </div>
  );
}
