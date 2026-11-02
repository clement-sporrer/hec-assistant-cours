"""Structure l'extraction de HEC en ligne (data/raw/hec-enligne/) en horaires et crédits lisibles par le moteur.

Usage : python3 scripts/structurer_hec_enligne.py data/raw/hec-enligne data/clean/horaires-hec-enligne.json

credits.txt : une ligne « code ~ crédits » par cours trouvé.
seances.txt : une ligne par groupe, champs séparés par « ~ » :
code ~ session ~ groupe/numéro de classe ~ statut ~ places ~ créneaux ~ année ~ dates
- créneaux : « jour@début-fin » séparés par des virgules (jour ISO, 1 = lundi) ;
- dates : « MMJJ » ou « MMJJ:rang du créneau » quand le groupe a plusieurs créneaux ; vide si inconnues.

Un créneau qui revient au moins SEANCES_HEBDO_MIN fois est hebdomadaire. Les autres sont des séances ponctuelles
(journées de reprise d'un jour férié, samedi intensif) : gardées avec leur date, jamais placées dans la grille de la semaine.
Aucune donnée personnelle : le statut d'inscription de la personne qui a extrait est retiré à la source.
"""

import json
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

SEANCES_HEBDO_MIN = 3
SOURCE = "HEC en ligne, recherche de cours (enligne.hec.ca)"
STATUTS = {"Ouverte": "ouvert", "Liste attente": "liste_attente", "Fermée": "ferme"}
CODE = re.compile(r"^\d{5}A?$")
SESSION = re.compile(r"^[AHE]\d{4}$")
GROUPE = re.compile(r"^([A-Z]+\d+)/(\d+)$")
CRENEAU = re.compile(r"^([1-7])@(\d{2}:\d{2})-(\d{2}:\d{2})$")
PLACES = re.compile(r"(\d+) de (\d+)")


class ErreurExtraction(Exception):
    pass


def lire_creneaux(texte, ligne):
    creneaux = []
    for morceau in texte.split(","):
        trouve = CRENEAU.match(morceau)
        if not trouve:
            raise ErreurExtraction(f"ligne {ligne} : créneau « {morceau} » illisible")
        creneaux.append({"jour_iso": int(trouve[1]), "debut": trouve[2], "fin": trouve[3]})
    return creneaux


def lire_dates(texte, annee, nombre_creneaux, ligne):
    if not texte:
        return []
    dates = []
    for morceau in texte.split(","):
        jour, _, rang = morceau.partition(":")
        if len(jour) != 4 or not jour.isdigit():
            raise ErreurExtraction(f"ligne {ligne} : date « {morceau} » illisible")
        indice = int(rang) if rang else 0
        if indice >= nombre_creneaux:
            raise ErreurExtraction(f"ligne {ligne} : la date {morceau} renvoie à un créneau absent")
        dates.append((f"{annee}-{jour[:2]}-{jour[2:]}", indice))
    return dates


def lire_places(texte):
    trouve = PLACES.search(texte)
    if not trouve:
        return None
    return {"restantes": int(trouve[1]), "capacite": int(trouve[2]), "est_liste_attente": "attente" in texte}


def lire_groupe(champs, ligne):
    if len(champs) != 8:
        raise ErreurExtraction(f"ligne {ligne} : 8 champs attendus, {len(champs)} trouvés")
    code, session, groupe, statut, places, creneaux_texte, annee, dates_texte = champs
    if not CODE.match(code) or not SESSION.match(session):
        raise ErreurExtraction(f"ligne {ligne} : code « {code} » ou session « {session} » invalide")
    trouve = GROUPE.match(groupe)
    if not trouve or statut not in STATUTS:
        raise ErreurExtraction(f"ligne {ligne} : groupe « {groupe} » ou statut « {statut} » invalide")
    creneaux = lire_creneaux(creneaux_texte, ligne)
    dates = lire_dates(dates_texte, annee, len(creneaux), ligne)
    occurrences = Counter(indice for _, indice in dates)
    # Sans dates connues, le seul créneau affiché est l'horaire de la semaine.
    hebdo = [i for i in range(len(creneaux)) if not dates or occurrences[i] >= SEANCES_HEBDO_MIN]
    return {
        "id": f"{session}_{code}_{trouve[1]}",
        "cours_id": f"C_{code}",
        "session_id": session,
        "numero": trouve[1],
        "numero_classe": trouve[2],
        "est_provisoire": False,
        "statut": STATUTS[statut],
        "places": lire_places(places),
        "seances": [creneaux[i] for i in hebdo],
        "seances_ponctuelles": [
            {"date": date, **{k: creneaux[i][k] for k in ("debut", "fin")}} for date, i in dates if i not in hebdo
        ],
        "dates": [date for date, _ in dates],
    }


def lire_credits(texte):
    credits = {}
    for ligne, contenu in enumerate(texte.splitlines(), start=1):
        if not contenu.strip():
            continue
        code, _, valeur = contenu.partition("~")
        try:
            credits[code] = float(valeur)
        except ValueError:
            raise ErreurExtraction(f"credits.txt, ligne {ligne} : « {contenu} » illisible") from None
        if not CODE.match(code):
            raise ErreurExtraction(f"credits.txt, ligne {ligne} : code « {code} » invalide")
    return credits


def bornes_sessions(groupes):
    """Première et dernière séance observées par session : sert aux dates de l'agenda."""
    bornes = {}
    for g in groupes:
        for date in g["dates"]:
            debut, fin = bornes.get(g["session_id"], (date, date))
            bornes[g["session_id"]] = (min(debut, date), max(fin, date))
    return [{"id": s, "premiere_seance": d, "derniere_seance": f} for s, (d, f) in sorted(bornes.items())]


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    entree = dossier / "seances.txt"
    lignes = [l for l in entree.read_text(encoding="utf-8").splitlines() if l.strip()]
    try:
        groupes = [lire_groupe(l.split("~"), i + 1) for i, l in enumerate(lignes)]
        credits = lire_credits((dossier / "credits.txt").read_text(encoding="utf-8"))
    except ErreurExtraction as erreur:
        sys.exit(f"Extraction refusée : {erreur}")
    ids = Counter(g["id"] for g in groupes)
    doublons = [i for i, n in ids.items() if n > 1]
    if doublons:
        sys.exit(f"Extraction refusée : groupes en double {doublons}")
    horaires = {
        "source": SOURCE,
        "extrait_le": datetime.fromtimestamp(entree.stat().st_mtime, timezone.utc).date().isoformat(),
        "sessions": bornes_sessions(groupes),
        "credits": credits,
        "groupes": sorted(groupes, key=lambda g: g["id"]),
    }
    sortie.write_text(json.dumps(horaires, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(groupes)} groupes, {len(horaires['sessions'])} sessions -> {sortie}")


if __name__ == "__main__":
    main()
