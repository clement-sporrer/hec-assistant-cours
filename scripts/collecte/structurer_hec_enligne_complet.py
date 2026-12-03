"""Structure l'extraction complète de HEC en ligne (data/raw/hec-enligne/complet/cours.jsonl), tous cycles confondus.

Usage : python3 scripts/collecte/structurer_hec_enligne_complet.py data/raw/hec-enligne/complet data/clean/hec-enligne-complet.json [data/raw/hec-ca]

Avec le dossier hec-ca, chaque cours reçoit le titre, la description, les thèmes et les remarques (préalables, équivalences,
exclusions) de sa fiche publique sur hec.ca, quand elle existe ; sinon ces champs restent null.

Entrée : une ligne JSON par cours offert, avec ses groupes par session tels qu'affichés, et la liste des séances datées de
chaque groupe. Sortie : un cours par code et cycle, ses groupes avec leurs séances hebdomadaires, leurs séances ponctuelles
(journées de reprise, samedis intensifs), les dates, la salle et l'enseignant de chaque séance.
Le statut d'inscription de la personne qui a extrait (« Inscrit », « Abandonnée ») est retiré : ce n'est pas une donnée du cours.
"""

import json
import re
import sys
from collections import Counter
from pathlib import Path

SEANCES_HEBDO_MIN = 3
JOURS = {"Lundi": 1, "Mardi": 2, "Mercredi": 3, "Jeudi": 4, "Vendredi": 5, "Samedi": 6, "Dimanche": 7}
STATUTS = {"Ouverte": "ouvert", "Liste attente": "liste_attente", "Fermée": "ferme", "Fermé": "ferme"}
HEURES = re.compile(r"(\d{2}:\d{2}) à (\d{2}:\d{2})")
DATES = re.compile(r"(\d{4}-\d{2}-\d{2})\s*-\s*(\d{4}-\d{2}-\d{2})")
GROUPE = re.compile(r"^(\S+) - (\d+)$")
PLACES = re.compile(r"(\d+) de (\d+)")
NON_COMMUNIQUE = "À communiquer"
STATUT_LISTE_ATTENTE = "liste_attente"
# Sous 5 places, un groupe individuel (lecture dirigée) ; au-delà de 200, une capacité sans plafond réel (999).
CAPACITE_MIN = 5
CAPACITE_MAX = 200


def nombre(texte):
    try:
        return float(texte.replace(",", "."))
    except (AttributeError, ValueError):
        return None


def lire_seance(ligne):
    """[dates, jour, heures, lieu, enseignant] -> séance datée, ou None si illisible."""
    if len(ligne) < 3:
        return None
    dates, heures = DATES.search(ligne[0] or ""), HEURES.search(ligne[2] or "")
    jour = JOURS.get((ligne[1] or "").strip())
    if not dates or not heures or not jour:
        return None
    enseignant = ligne[4] if len(ligne) > 4 and ligne[4] and ligne[4] != NON_COMMUNIQUE else None
    return {"date": dates[1], "jour_iso": jour, "debut": heures[1], "fin": heures[2],
            "lieu": ligne[3] if len(ligne) > 3 else None, "enseignant": enseignant}


def seances_du_resume(horaire):
    """Sans liste de séances, l'horaire résumé (« Mardi 15:30 à 18:30 ») donne le créneau de la semaine."""
    morceaux = re.findall(r"(Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)\s+(\d{2}:\d{2}) à (\d{2}:\d{2})",
                          horaire or "")
    return [{"jour_iso": JOURS[jour], "debut": debut, "fin": fin} for jour, debut, fin in morceaux]


def creneau(seance):
    return seance["jour_iso"], seance["debut"], seance["fin"]


def lire_groupe(brut):
    trouve = GROUPE.match((brut.get("groupe") or "").strip())
    statut_texte = (brut.get("statut") or "").split(" / ")[0].strip()
    places = PLACES.search(brut.get("places") or "")
    statut = STATUTS.get(statut_texte, statut_texte or None)
    # Un groupe en liste d'attente publie les places de sa liste, pas celles de la classe : il est complet,
    # son effectif n'est pas mesurable.
    est_complet = statut == STATUT_LISTE_ATTENTE
    dates = DATES.search(brut.get("dates") or "")
    seances = [seance for seance in (lire_seance(ligne) for ligne in (brut.get("seances") or [])) if seance]
    creneaux = Counter(creneau(seance) for seance in seances)
    hebdo = [cle for cle, occurrences in creneaux.items() if occurrences >= SEANCES_HEBDO_MIN]
    if seances:
        seances_hebdo = [{"jour_iso": jour, "debut": debut, "fin": fin} for jour, debut, fin in sorted(hebdo)]
    else:
        seances_hebdo = seances_du_resume(brut.get("horaire"))
    enseignants = sorted({seance["enseignant"] for seance in seances if seance["enseignant"]})
    if not enseignants and brut.get("enseignant") and brut["enseignant"] != NON_COMMUNIQUE:
        enseignants = [nom.strip() for nom in brut["enseignant"].split(",") if nom.strip()]
    return {
        "numero": trouve[1] if trouve else brut.get("groupe"),
        "numero_classe": trouve[2] if trouve else None,
        "statut": statut,
        "type_session": brut.get("session"),
        "debut": dates[1] if dates else None,
        "fin": dates[2] if dates else None,
        "lieu": brut.get("lieu"),
        "enseignants": enseignants,
        "places": {"restantes": int(places[1]), "capacite": int(places[2]),
                   "est_liste_attente": "attente" in (brut.get("places") or "")} if places else None,
        "est_complet": est_complet,
        "est_mesurable": bool(places) and not est_complet and CAPACITE_MIN <= int(places[2]) <= CAPACITE_MAX,
        "seances_hebdo": seances_hebdo,
        "seances_ponctuelles": [seance for seance in seances if creneau(seance) not in hebdo],
        "seances": seances,
        "est_seances_completes": brut.get("seances") is not None,
    }


def lire_cours(brut):
    sigle, _, numero = (brut.get("code") or "").partition(" ")
    return {
        "code": numero or None,
        "sigle": sigle or None,
        "cycle": brut.get("cycle"),
        "cheminement": brut.get("cheminement"),
        "crse_id": brut.get("crse_id"),
        "credits": nombre(brut.get("credits")),
        "bareme": brut.get("bareme"),
        "volets": brut.get("volets"),
        "sessions": {session: [lire_groupe(groupe) for groupe in groupes]
                     for session, groupes in sorted(brut.get("sessions", {}).items())},
    }


def fiches_hec_ca(dossier):
    """Fiches publiques par code complet (« MATH 60619 »)."""
    if dossier is None:
        return {}
    fichier = dossier / "cours.jsonl"
    fiches = [json.loads(ligne) for ligne in fichier.read_text(encoding="utf-8").splitlines() if ligne.strip()]
    return {fiche["code"]: fiche for fiche in fiches if fiche.get("code")}


def completer(cours, fiches):
    fiche = fiches.get(f"{cours['sigle']} {cours['code']}") or {}
    return {
        **cours,
        "titre": fiche.get("titre"),
        "description": fiche.get("description"),
        "themes": fiche.get("themes", []),
        "remarques": fiche.get("remarques", []),
        "mode": fiche.get("mode"),
        "url_fiche": fiche.get("url"),
    }


def main():
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    fiches = fiches_hec_ca(Path(sys.argv[3]) if len(sys.argv) == 4 else None)
    lignes = (dossier / "cours.jsonl").read_text(encoding="utf-8").splitlines()
    bruts = [json.loads(ligne) for ligne in lignes if ligne.strip()]
    vus = {}
    for brut in bruts:
        # Une reprise d'extraction peut renvoyer un cours deux fois : la dernière lecture l'emporte.
        vus[(brut.get("crse_id"), brut.get("offre"), brut.get("cycle"))] = brut
    cours = sorted((completer(lire_cours(brut), fiches) for brut in vus.values()),
                   key=lambda fiche: (fiche["code"] or "", fiche["cycle"] or ""))
    groupes = [groupe for fiche in cours for liste in fiche["sessions"].values() for groupe in liste]
    sans_seances = sum(1 for groupe in groupes if not groupe["est_seances_completes"])
    sortie.write_text(json.dumps({"source": "HEC en ligne, recherche de cours", "cours": cours},
                                 ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    avec_fiche = sum(1 for fiche in cours if fiche["url_fiche"])
    print(f"{len(cours)} cours ({avec_fiche} avec fiche hec.ca), {len(groupes)} groupes "
          f"({sans_seances} sans liste de séances) -> {sortie}")


if __name__ == "__main__":
    main()
