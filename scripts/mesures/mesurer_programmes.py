"""Pour chaque programme : obligatoires offerts une seule session par an, et obligatoires saturés.

Usage : python3 scripts/mesures/mesurer_programmes.py data/clean/programmes > docs/pitch/programmes-fenetres-goulots.md

Lit un catalogue par programme (scripts/collecte/construire_programmes.py). Un cours et sa version dans l'autre langue
comptent pour un seul obligatoire. Un groupe en liste d'attente est complet : les places qu'il publie sont celles
de sa liste, pas de la classe.
"""

import json
import sys
from pathlib import Path

NATURE_OBLIGATOIRE = "obligatoire_programme"
# Nature d'un bloc lue dans son titre ou corrigée à la main ; les autres sont déduites, à relire.
SOURCES_SURES = ("correction", "titre")
STATUT_LISTE_ATTENTE = "liste_attente"
SESSION_EN_COURS = "A2026"
SEUIL_PLEIN = 0.95
DEBUT_SOIR = "18:00"
INDEX = "index.json"
PLUS_TOUCHES_MAX = 15


def cle_par_code(programme: dict) -> dict:
    """Un même obligatoire pour un cours et sa version dans l'autre langue."""
    cle = {}
    for paire in programme["equivalences"]:
        racine = min(cle.get(code, code) for code in paire)
        for code in paire:
            cle[code] = racine
    return cle


def est_plein(groupe: dict) -> bool:
    if groupe["statut"] == STATUT_LISTE_ATTENTE:
        return True
    places = groupe.get("places")
    if not places or not places["capacite"]:
        return False
    return (places["capacite"] - places["restantes"]) / places["capacite"] >= SEUIL_PLEIN


def mesurer(programme: dict) -> dict:
    cle = cle_par_code(programme)
    blocs = [bloc for parcours in programme["parcours"] for bloc in parcours["blocs"]]
    obligatoires = {
        cle.get(code, code) for bloc in blocs if bloc["nature"] == NATURE_OBLIGATOIRE for code in bloc["codes"]
    }
    est_nature_sure = all(
        bloc["nature_source"] in SOURCES_SURES for bloc in blocs if bloc["nature"] == NATURE_OBLIGATOIRE
    )
    groupes = {}
    for groupe in programme["groupes"]:
        code = groupe["cours_id"].removeprefix("C_")
        groupes.setdefault(cle.get(code, code), []).append(groupe)

    fenetre_unique, non_offerts, satures, soir_unique = [], [], [], []
    for code in sorted(obligatoires):
        du_cours = groupes.get(code, [])
        sessions = {g["session_id"] for g in du_cours}
        if not sessions:
            non_offerts.append(code)
            continue
        if len(sessions) == 1:
            fenetre_unique.append(code)
        sessions_du_soir = {
            g["session_id"] for g in du_cours if g["seances"] and all(s["debut"] >= DEBUT_SOIR for s in g["seances"])
        }
        if len(sessions_du_soir) == 1 and len(sessions) > 1:
            soir_unique.append(code)
        en_cours = [g for g in du_cours if g["session_id"] == SESSION_EN_COURS]
        if en_cours and all(est_plein(g) for g in en_cours):
            satures.append(code)
    return {
        "id": programme["id"],
        "titre": programme["titre"],
        "type": programme["type"],
        "obligatoires": len(obligatoires),
        "fenetre_unique": fenetre_unique,
        "non_offerts": non_offerts,
        "satures": satures,
        "soir_unique": soir_unique,
        "est_nature_sure": est_nature_sure,
    }


def charger(dossier: Path) -> list[dict]:
    return [
        json.loads(chemin.read_text(encoding="utf-8"))
        for chemin in sorted(dossier.glob("*.json"))
        if chemin.name != INDEX
    ]


def tableau(mesures: list[dict], champ: str) -> list[str]:
    touches = sorted((m for m in mesures if m[champ]), key=lambda m: (-len(m[champ]), m["titre"]))
    lignes = ["| Programme | Obligatoires | Concernés | Cours |", "| --- | --- | --- | --- |"]
    for m in touches[:PLUS_TOUCHES_MAX]:
        lignes.append(f"| {m['titre']} | {m['obligatoires']} | {len(m[champ])} | {', '.join(m[champ])} |")
    return lignes


def rapport(mesures: list[dict]) -> str:
    avec = [m for m in mesures if m["obligatoires"] > 0]
    total = sum(m["obligatoires"] for m in avec)
    compte = lambda champ: (sum(len(m[champ]) for m in avec), sum(1 for m in avec if m[champ]))
    lignes = [
        "# Fenêtres uniques et obligatoires saturés, par programme",
        "",
        "Produit par `python3 scripts/mesures/mesurer_programmes.py data/clean/programmes`. Ne pas modifier à la main.",
        "",
        f"Programmes lus : {len(mesures)}, dont {len(avec)} avec au moins un cours obligatoire reconnu "
        f"({total} obligatoires, un cours et sa version dans l'autre langue comptés une fois).",
        "",
        "| Mesure | Obligatoires, par programme | Cours distincts | Programmes touchés |",
        "| --- | --- | --- | --- |",
    ]
    libelles = [
        ("fenetre_unique", "Offerts une seule session sur les trois"),
        ("non_offerts", "Sans aucun groupe sur les trois sessions"),
        ("soir_unique", "Offerts plusieurs sessions, mais une seule le soir"),
        ("satures", f"Tous leurs groupes pleins ou en liste d'attente, {SESSION_EN_COURS}"),
    ]
    for champ, libelle in libelles:
        cours, programmes = compte(champ)
        distincts = len({code for m in avec for code in m[champ]})
        lignes.append(f"| {libelle} | {cours} | {distincts} | {programmes} sur {len(avec)} |")
    a_relire = sum(1 for m in avec if not m["est_nature_sure"])
    lignes += [
        "",
        f"Un même cours obligatoire dans plusieurs programmes est compté dans chacun. {a_relire} programmes ont un bloc "
        "obligatoire dont la nature est déduite, pas lue dans son titre : leurs chiffres sont à relire.",
    ]
    for champ, libelle in libelles:
        lignes += ["", f"## {libelle} : les {PLUS_TOUCHES_MAX} programmes les plus touchés", ""] + tableau(avec, champ)
    return "\n".join(lignes) + "\n"


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.stdout.write(rapport([mesurer(programme) for programme in charger(Path(sys.argv[1]))]))


if __name__ == "__main__":
    main()
