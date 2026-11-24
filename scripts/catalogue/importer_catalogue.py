"""Convertit le classeur de travail (data/clean/BD_cours_MSc_IA.xlsx) en catalogue JSON pour le moteur.

Usage : python3 scripts/catalogue/importer_catalogue.py data/clean/BD_cours_MSc_IA.xlsx data/clean/catalogue.json

Aucune valeur n'est inventée : une cellule vide devient null. Une valeur hors liste arrête l'import avec la ligne en cause.
"""

import json
import sys
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

from classeur.lecture import lire_classeur

JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]
CHEMINEMENTS = {"tous": None, "memoire": "THESIS", "projet": "PROJECT"}
SAISONS = {"A": ("automne", "Automne"), "H": ("hiver", "Hiver"), "E": ("ete", "Été")}
TYPES = {"cours", "memoire", "projet_supervise", "activite_recherche"}
CATEGORIES = {
    "obligatoire_specialisation",
    "obligatoire_programme",
    "option_specialisation",
    "avance",
    "au_choix",
    "preparation",
    "activite_recherche",
}
LANGUES = {"fr", "en"}


class ErreurClasseur(Exception):
    pass


def valeur_permise(valeur, permises, onglet, ligne, colonne):
    if valeur not in permises:
        raise ErreurClasseur(f"{onglet}, ligne {ligne}, colonne {colonne} : « {valeur} » n'est pas une valeur permise")
    return valeur


def nombre_ou_null(valeur):
    return float(valeur) if valeur is not None else None


def id_cours(code):
    return f"C_{code}"


def lire_cours(classeur):
    cours = []
    for n, l in enumerate(classeur["Cours"], start=2):
        cours.append({
            "id": id_cours(l["code"]),
            "code": l["code"],
            "titre": l["titre"],
            "type": valeur_permise(l["type"], TYPES, "Cours", n, "type"),
            "credits": nombre_ou_null(l["credits"]),
            "langue": valeur_permise(l["langue"], LANGUES | {None}, "Cours", n, "langue"),
            "categorie": valeur_permise(l["categorie"], CATEGORIES, "Cours", n, "categorie"),
            "cheminement": CHEMINEMENTS[valeur_permise(l["cheminement"], CHEMINEMENTS.keys(), "Cours", n, "cheminement")],
            "domaine": l["domaine"],
            "exclu_des_cohortes_des": l["retire_a_partir_de"],
            "note": l["remarque"],
        })
    return cours


def lire_groupes(classeur, codes_connus):
    groupes = {}
    for n, l in enumerate(classeur["Horaires"], start=2):
        if l["code"] not in codes_connus:
            raise ErreurClasseur(f"Horaires, ligne {n} : le code {l['code']} est absent de l'onglet Cours")
        cle = (l["session"], l["code"], l["groupe"])
        groupe = groupes.setdefault(cle, {
            "id": f"{l['session']}_{l['code']}_G{l['groupe']}",
            "cours_id": id_cours(l["code"]),
            "session_id": l["session"],
            "numero": l["groupe"],
            "est_provisoire": l["groupe_provisoire"] == "oui",
            "seances": [],
        })
        jour = valeur_permise(l["jour"], JOURS, "Horaires", n, "jour")
        groupe["seances"].append({"jour_iso": JOURS.index(jour) + 1, "debut": l["debut"], "fin": l["fin"]})
    return list(groupes.values())


def lire_sessions(groupes):
    sessions = []
    for session_id in sorted({g["session_id"] for g in groupes}):
        saison, libelle = SAISONS[session_id[0]]
        sessions.append({"id": session_id, "annee": int(session_id[1:]), "saison": saison, "libelle": f"{libelle} {session_id[1:]}"})
    return sessions


def lire_parcours(classeur):
    parcours = {}
    for l in classeur["Parcours_types"]:
        cle = (CHEMINEMENTS[l["cheminement"]], l["entree"])
        p = parcours.setdefault(cle, {"cheminement": cle[0], "saison_entree": l["entree"], "etapes": []})
        p["etapes"].append({"ordre": int(l["ordre"]), "libelle": l["trimestre"], "cours_ids": [id_cours(l["code"])]})
    return list(parcours.values())



# Un code suivi de A est la version anglaise du même cours : sans lien déclaré, le moteur proposerait les deux.
SUFFIXE_VARIANTE_ANGLAISE = "A"


def verifier_variantes(classeur):
    lignes = classeur["Cours"]
    codes = {l["code"] for l in lignes}
    liees = {frozenset((l["code"], l["variante_de"])) for l in lignes if l["variante_de"]}
    for n, l in enumerate(lignes, start=2):
        code = l["code"]
        original = code[: -len(SUFFIXE_VARIANTE_ANGLAISE)]
        if not code.endswith(SUFFIXE_VARIANTE_ANGLAISE) or original not in codes:
            continue
        if frozenset((code, original)) not in liees:
            raise ErreurClasseur(
                f"Cours, ligne {n} : {code} semble être la version anglaise de {original}, "
                f"mais sa colonne variante_de est vide : indiquez-y {original}"
            )


def construire_catalogue(classeur, nom_source):
    verifier_variantes(classeur)
    infos = {l["rubrique"]: l["contenu"] for l in classeur["Lisez-moi"]}
    cours = lire_cours(classeur)
    groupes = lire_groupes(classeur, {c["code"] for c in cours})
    return {
        "genere_le": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": nom_source,
        "version_programme": {"id": infos["version_programme"], "annee_reference": infos["version_programme"]},
        "sessions": lire_sessions(groupes),
        "cours": cours,
        "equivalences": [[id_cours(l["variante_de"]), id_cours(l["code"])] for l in classeur["Cours"] if l["variante_de"]],
        "groupes": groupes,
        "blocs": [
            {
                "id": f"{l['categorie']}_{l['cheminement']}",
                "categorie": valeur_permise(l["categorie"], CATEGORIES, "Blocs", n, "categorie"),
                "cheminement": CHEMINEMENTS[l["cheminement"]],
                "nom": l["intitule"],
                "credits_min": nombre_ou_null(l["credits_min"]),
                "credits_max": nombre_ou_null(l["credits_max"]),
            }
            for n, l in enumerate(classeur["Blocs"], start=2)
        ],
        "parcours_types": lire_parcours(classeur),
    }


def main():
    if len(sys.argv) != 3:
        sys.exit("Usage : python3 scripts/catalogue/importer_catalogue.py <classeur.xlsx> <sortie.json>")
    entree, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    if not entree.is_file():
        sys.exit(f"Classeur introuvable : {entree} (lancez d'abord bun run nettoyer-bd)")
    try:
        catalogue = construire_catalogue(lire_classeur(entree), entree.name)
    except (zipfile.BadZipFile, ET.ParseError) as erreur:
        sys.exit(f"Lecture du classeur impossible ({entree}) : {erreur}")
    except KeyError as erreur:
        sys.exit(f"Onglet ou colonne manquant dans {entree} : {erreur}")
    except ErreurClasseur as erreur:
        sys.exit(f"Classeur invalide : {erreur}")
    sortie.parent.mkdir(parents=True, exist_ok=True)
    sortie.write_text(json.dumps(catalogue, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(catalogue['cours'])} cours, {len(catalogue['groupes'])} groupes -> {sortie}")


if __name__ == "__main__":
    main()
