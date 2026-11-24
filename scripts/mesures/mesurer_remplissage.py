"""Remplissage des groupes d'une session, d'après la photo de HEC en ligne.

Usage : python3 scripts/mesures/mesurer_remplissage.py data/clean/hec-enligne-complet.json A2026

Un groupe en liste d'attente publie les places de sa liste (5 places, 0 prise), pas celles de la classe :
le compter comme « vide » est faux. Il est compté à part, comme groupe complet.
"""

import json
import statistics
import sys

STATUT_LISTE_ATTENTE = "liste_attente"
# Sous 5 places, un groupe individuel (lecture dirigée) ; au-delà de 200, une capacité sans plafond réel (999).
CAPACITE_MIN = 5
CAPACITE_MAX = 200
SEUILS = (0.5, 0.7)
SEUIL_PLEIN = 0.95


def groupes_de(chemin: str, session: str) -> list[dict]:
    with open(chemin, encoding="utf-8") as fichier:
        cours = json.load(fichier)["cours"]
    return [groupe for c in cours for groupe in c["sessions"].get(session, [])]


def mesurer(groupes: list[dict]) -> dict:
    en_attente = [g for g in groupes if g["statut"] == STATUT_LISTE_ATTENTE]
    classes = [
        g
        for g in groupes
        if g["statut"] != STATUT_LISTE_ATTENTE
        and g.get("places")
        and CAPACITE_MIN <= g["places"]["capacite"] <= CAPACITE_MAX
    ]
    inscrits = lambda g: g["places"]["capacite"] - g["places"]["restantes"]
    # Un groupe ouvert sans aucun inscrit en cours de session n'est pas mesurable : annulé ou jamais donné.
    suivies = [g for g in classes if inscrits(g) > 0]
    taux = [inscrits(g) / g["places"]["capacite"] for g in suivies]
    return {
        "groupes": len(groupes),
        "en_liste_attente": len(en_attente),
        "sans_inscrit": len(classes) - len(suivies),
        "mesures": len(suivies),
        "sous_seuil": {seuil: sum(t < seuil for t in taux) for seuil in SEUILS},
        "pleins": sum(t >= SEUIL_PLEIN for t in taux),
        "mediane": statistics.median(taux) if taux else None,
    }


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    mesure = mesurer(groupes_de(sys.argv[1], sys.argv[2]))
    total = mesure["mesures"]
    lignes = [
        f"Groupes de la session : {mesure['groupes']}",
        f"En liste d'attente (complets) : {mesure['en_liste_attente']}",
        f"Ouverts sans aucun inscrit (écartés) : {mesure['sans_inscrit']}",
        f"Groupes mesurés ({CAPACITE_MIN} à {CAPACITE_MAX} places, au moins 1 inscrit) : {total}",
    ]
    for seuil, nombre in mesure["sous_seuil"].items():
        part = f" ({100 * nombre / total:.1f} %)" if total else ""
        lignes.append(f"Remplis à moins de {seuil:.0%} : {nombre}{part}")
    lignes.append(f"Remplis à {SEUIL_PLEIN:.0%} et plus : {mesure['pleins']}")
    if mesure["mediane"] is not None:
        lignes.append(f"Remplissage médian : {mesure['mediane']:.0%}")
    sys.stdout.write("\n".join(lignes) + "\n")


if __name__ == "__main__":
    main()
