"""Vecteurs denses des cours et des requêtes d'évaluation, calculés hors ligne.

Usage : python3 scripts/interets/vectoriser_cours.py MODELE DOSSIER_SORTIE
Entrées : data/clean/descriptions-cours.json et les requêtes d'évaluation de src/test/interets/jeux/.
Sortie : DOSSIER_SORTIE/cours.json et un fichier par jeu de requêtes ({ "ids": [...], "dim": n, "vecteurs": [[...]] }), vecteurs normalisés.
Dépendances (hors projet, non installées en production) : sentence-transformers, numpy.
Les modèles de la famille E5 demandent les préfixes « passage: » et « query: ».
"""

import json
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
FICHIERS_REQUETES = ["requetes.json", "requetes-validation.json", "requetes-hors-ia.json", "requetes-validation-2.json", "requetes-validation-3.json"]


def prefixes(modele):
    return ("passage: ", "query: ") if "e5" in modele.lower() else ("", "")


def texte_du_cours(code, fiche):
    return f"{fiche.get('titre') or ''}. {fiche['description']}"


def ecrire(chemin, ids, matrice):
    vecteurs = [[round(float(x), 5) for x in ligne] for ligne in matrice]
    chemin.write_text(json.dumps({"ids": ids, "dim": len(vecteurs[0]), "vecteurs": vecteurs}), encoding="utf-8")


def main(modele, sortie):
    from sentence_transformers import SentenceTransformer

    dossier = Path(sortie)
    dossier.mkdir(parents=True, exist_ok=True)
    descriptions = json.loads((RACINE / "data/clean/descriptions-cours.json").read_text(encoding="utf-8"))
    prefixe_doc, prefixe_requete = prefixes(modele)
    transformer = SentenceTransformer(modele)
    transformer.max_seq_length = 512
    ids = list(descriptions)
    docs = transformer.encode(
        [prefixe_doc + texte_du_cours(i, descriptions[i]) for i in ids],
        batch_size=16,
        normalize_embeddings=True,
        show_progress_bar=False,
    )
    ecrire(dossier / "cours.json", ids, docs)
    for nom in FICHIERS_REQUETES:
        requetes = json.loads((RACINE / "src/test/interets/jeux" / nom).read_text(encoding="utf-8"))
        qs = transformer.encode(
            [prefixe_requete + r["requete"] for r in requetes], normalize_embeddings=True, show_progress_bar=False
        )
        ecrire(dossier / nom, [r["id"] for r in requetes], qs)
    print(f"{modele}: {len(ids)} cours, dim {docs.shape[1]} -> {dossier}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
