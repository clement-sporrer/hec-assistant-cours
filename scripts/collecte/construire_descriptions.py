"""Descriptions publiques des cours, pour la fiche qui s'ouvre au clic sur un cours.

Usage : python3 scripts/collecte/construire_descriptions.py data/raw/hec-ca/cours.jsonl data/clean/descriptions-cours.json

Entrée : les fiches de cours lues par extraire_hec_ca.py (une par ligne).
Sortie : { "60701": { "titre": "...", "description": "...", "url": "https://..." }, ... }, indexé par le numéro de cours
(« TECH 60701 » -> « 60701 », « TECH 60701A » -> « 60701A »), comme les codes du moteur.
Un cours sans description publiée est omis : l'interface dit alors qu'elle n'est pas disponible.
"""

import json
import sys
from pathlib import Path


def numero_du_cours(code_complet):
    return code_complet.split()[-1]


def descriptions(fiches):
    resultat = {}
    for fiche in fiches:
        texte = (fiche.get("description") or "").strip()
        if not texte:
            continue
        numero = numero_du_cours(fiche["code"])
        if numero in resultat:
            raise ValueError(f"Numéro de cours en double dans les fiches : {numero} ({fiche['code']})")
        resultat[numero] = {"titre": (fiche.get("titre") or "").strip() or None, "description": texte, "url": fiche.get("url")}
    return dict(sorted(resultat.items()))


def main(entree, sortie):
    with open(entree, encoding="utf-8") as f:
        fiches = [json.loads(ligne) for ligne in f if ligne.strip()]
    resultat = descriptions(fiches)
    Path(sortie).write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(resultat)} descriptions sur {len(fiches)} fiches -> {sortie}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
