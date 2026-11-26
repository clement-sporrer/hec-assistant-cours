"""Structure les pages de programmes lues sur hec.ca (data/raw/hec-ca/programmes.jsonl) en blocs de cours.

Usage : python3 scripts/collecte/structurer_hec_ca.py data/raw/hec-ca data/clean/programmes-hec.json

Sur une page de programme, le contenu suit l'ordre des titres. Un h2 qui reprend un choix du menu de la page
(« Mémoire », « Finance ») ouvre un parcours ; les autres titres h2 à h5 forment le chemin jusqu'au cours
(« 6 cours obligatoires (18 crédits) » > « 5 cours de spécialisation »). Chaque cours est un h2 portant son code
(« MARK 60105 ») suivi de sa fiche. Le bloc est le titre du chemin qui annonce des crédits.
Un code dans plusieurs blocs reste listé dans chacun. Rien n'est complété : un champ absent reste null.
"""

import json
import re
import sys
from pathlib import Path

CODE = re.compile(r"^[A-Z]{2,5} \d{5}A?$")
CREDITS = re.compile(r"(\d+(?:[.,]\d+)?)\s*(?:à\s*(\d+(?:[.,]\d+)?)\s*)?crédits?", re.IGNORECASE)
LIBELLES_FICHE = {"Matière", "Programme", "Lieu", "Mode d'enseignement", "Crédits", "Thèmes couverts"}
FIN_COURS = "Voir la page web du cours"
REMARQUES = "Remarques importantes"
DEBUT_MENU = "sélectionner..."
FIN_MENU = "Afficher"
# Le total du programme est le « 45 crédits » suivi de l'infobulle qui définit le crédit, dans l'encadré
# des caractéristiques (ou en tête de page quand l'encadré n'a pas de titre, comme au MBA).
TOTAL_CREDITS = re.compile(r"^(\d+)\s*crédits$")
DEBUT_INFOBULLE_CREDIT = "Le crédit est une unité"
DEBUT_CARACTERISTIQUES = "Caractéristiques"
# L'encadré tient en quelques lignes : plus loin, un « 30 crédits » appartient à un bloc.
PORTEE_CARACTERISTIQUES = 8
# Niveau d'un titre : un titre ferme tous ceux de niveau égal ou plus profond ouverts avant lui.
NIVEAUX = {"h2": 2, "h3": 3, "h4": 4, "h5": 5}


def nombre(texte):
    return float(texte.replace(",", ".")) if texte else None


def credits_du_titre(titre):
    trouve = CREDITS.search(titre or "")
    if not trouve:
        return None, None
    minimum = nombre(trouve[1])
    return minimum, nombre(trouve[2]) if trouve[2] else minimum


def lire_cours(segments, debut):
    """Lit la fiche d'un cours à partir de son h2 ; renvoie la fiche et l'indice où elle s'arrête."""
    code = segments[debut][1]
    textes = []
    i = debut + 1
    while i < len(segments) and segments[i][1] != FIN_COURS and not (segments[i][0] in {"h2", "h3", "h4"}):
        textes.append(segments[i][1])
        i += 1
    credits = None
    if "Crédits" in textes:
        rang = textes.index("Crédits")
        suivant = textes[rang + 1] if rang + 1 < len(textes) else ""
        credits = nombre(suivant) if re.match(r"^\d", suivant) else None
    remarques = []
    if REMARQUES in textes:
        remarques = textes[textes.index(REMARQUES) + 1 :]
    return {"code": code, "titre": textes[0] if textes else None, "credits": credits, "remarques": remarques}, i


def options_des_selecteurs(segments):
    """Libellés proposés par les menus de la page (« Mémoire », « Finance »…), entre « sélectionner... » et « Afficher »."""
    options, dans_menu = set(), False
    for _, texte in segments:
        if texte == DEBUT_MENU:
            dans_menu = True
        elif texte == FIN_MENU:
            dans_menu = False
        elif dans_menu:
            options.add(texte)
    return options


def bloc_du_chemin(chemin):
    """Le bloc est le titre qui annonce des crédits (« 6 cours obligatoires (18 crédits) ») ; à défaut, le plus profond."""
    avec_credits = [titre for titre in chemin if CREDITS.search(titre)]
    bloc = avec_credits[0] if avec_credits else (chemin[-1] if chemin else None)
    sous_bloc = chemin[-1] if chemin and chemin[-1] != bloc else None
    return bloc, sous_bloc


def total_de_l_encadre(textes):
    if DEBUT_CARACTERISTIQUES not in textes:
        return None
    debut = textes.index(DEBUT_CARACTERISTIQUES)
    for texte in textes[debut:debut + PORTEE_CARACTERISTIQUES]:
        trouve = TOTAL_CREDITS.match(texte)
        if trouve:
            return float(trouve[1])
    return None


def total_avant_l_infobulle(textes):
    for rang, texte in enumerate(textes[1:], start=1):
        if not texte.startswith(DEBUT_INFOBULLE_CREDIT):
            continue
        for precedent in reversed(textes[max(0, rang - 2):rang]):
            trouve = TOTAL_CREDITS.match(precedent)
            if trouve:
                return float(trouve[1])
    return None


def credits_du_programme(segments):
    """Total de l'encadré des caractéristiques, sinon celui qui précède l'infobulle du crédit ; null sinon."""
    textes = [texte or "" for _, texte in segments]
    total = total_de_l_encadre(textes)
    return total if total is not None else total_avant_l_infobulle(textes)


# Le h1 « Microprogramme en stratégie (2<sup>e</sup> cycle) » arrive en trois morceaux : « (2 », « e », « cycle) ».
EXPOSANT_CYCLE = re.compile(r"\((\d)\s+(er|e)\s+cycle\)")


def titre_de_la_page(segments, titre_lu):
    """Tous les morceaux du h1, l'exposant recollé à son chiffre ; à défaut, le titre lu à l'extraction."""
    morceaux = [texte for balise, texte in segments if balise == "h1"]
    if not morceaux:
        return titre_lu
    return EXPOSANT_CYCLE.sub(r"(\1\2 cycle)", " ".join(morceaux))


def structurer(page):
    segments = page["segments"]
    options = options_des_selecteurs(segments)
    parcours, pile = None, []
    cours = []
    i = 0
    while i < len(segments):
        balise, texte = segments[i]
        if balise == "h2" and CODE.match(texte):
            fiche, i = lire_cours(segments, i)
            chemin = [titre for _, titre in pile]
            bloc, sous_bloc = bloc_du_chemin(chemin)
            minimum, maximum = credits_du_titre(bloc)
            cours.append({**fiche, "parcours": parcours, "chemin": chemin, "bloc": bloc,
                          "bloc_credits_min": minimum, "bloc_credits_max": maximum, "sous_bloc": sous_bloc})
            continue
        if balise == "h2" and texte in options:
            parcours, pile = texte, []
        elif balise in NIVEAUX:
            niveau = NIVEAUX[balise]
            pile = [(profondeur, titre) for profondeur, titre in pile if profondeur < niveau] + [(niveau, texte)]
        i += 1
    parcours_de_la_page = sorted({membre["parcours"] for membre in cours if membre["parcours"]})
    return {"url": page["url"], "titre": titre_de_la_page(segments, page["titre"]), "credits_total": credits_du_programme(segments),
            "parcours": parcours_de_la_page, "cours": cours}


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    lignes = (dossier / "programmes.jsonl").read_text(encoding="utf-8").splitlines()
    pages = [json.loads(ligne) for ligne in lignes if ligne.strip()]
    programmes = sorted((structurer(page) for page in pages), key=lambda programme: programme["url"])
    sortie.write_text(json.dumps(programmes, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    avec_cours = sum(1 for programme in programmes if programme["cours"])
    print(f"{len(programmes)} programmes, {avec_cours} avec une liste de cours -> {sortie}")


if __name__ == "__main__":
    main()
