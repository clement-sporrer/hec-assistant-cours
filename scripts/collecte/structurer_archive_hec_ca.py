"""Structure les pages de structure archivées (extraire_archive_hec_ca.py) dans la forme de programmes-hec.json.

Usage : python3 scripts/collecte/structurer_archive_hec_ca.py data/raw/hec-ca-2025-2026 data/raw/hec-ca data/clean/programmes-hec-2025-2026.json

Sur l'ancienne mise en page, les titres h2 à h4 forment le chemin d'un cours : « Cours de la spécialisation –
Min. 27 crédits, max. 30 crédits » > « Cours à option – Min. 12 crédits, max. 15 crédits » > « Marketing ».
Un titre qui ne dit qu'une quantité (« 15 crédits », « 2 séminaires ») complète le nom du titre au-dessus. Le bloc
est le titre le plus précis qui annonce une quantité ; un titre plus bas, sans quantité, devient son sous-bloc
(une famille). Un titre vide (« <h3><h4>Finance</h4></h3> ») continue le bloc précédent. Un cours hors de tout cheminement
vaut pour chacun.

Crédits et remarques (préalables) d'un cours ne sont pas sur la page de structure : ils viennent de sa fiche
publique actuelle (data/raw/hec-ca/cours.jsonl) quand elle existe ; sinon ils restent null ou vides.
Un programme renommé depuis garde l'adresse de son nom actuel (data/corrections/programmes-renommes.json), pour
que l'étudiant le retrouve sous le même identifiant d'une version à l'autre.
"""

import json
import re
import sys
from pathlib import Path

from structurer_hec_ca import CREDITS, credits_du_titre

SUFFIXE_STRUCTURE = "/structure"
SEPARATEUR_TITRE = " | "
# Total du programme : l'encadré « Caractéristiques » (« Crédits », « 30 Crédits »), sinon « Total : 45 crédits ».
LIBELLES_TOTAL = ("Crédits", "Total :")
TOTAL = re.compile(r"^(\d+(?:[.,]\d+)?)\s*crédits$", re.IGNORECASE)
MINIMUM = re.compile(r"min(?:imum|\.)?\s*(\d+(?:[.,]\d+)?)", re.IGNORECASE)
MAXIMUM = re.compile(r"max(?:imum|\.)?\s*(\d+(?:[.,]\d+)?)", re.IGNORECASE)
# Une quantité : des crédits, ou un nombre de cours ou de séminaires (« 2 séminaires »).
NOMBRE_DE_COURS = re.compile(r"\b\d+\s+(?:cours|séminaires?)\b", re.IGNORECASE)
# Un titre qui ne dit qu'une quantité (« Minimum 15 crédits », « 2 séminaires ») précise le titre au-dessus au lieu
# d'ouvrir un sous-bloc.
RESTE_D_UNE_QUANTITE = re.compile(r"^(minimum|maximum|min\.|max\.|de|à|entre|et|[\s(),–-])*$", re.IGNORECASE)
CODE = re.compile(r"^([A-Z]{2,5})\s*(\d{5}A?)$")
RENOMMES = "programmes-renommes.json"


def lire_jsonl(chemin):
    return [json.loads(ligne) for ligne in chemin.read_text(encoding="utf-8").splitlines() if ligne.strip()]


def titre_de_page(evenements):
    """« Structure du programme | Maîtrise en gestion (M. Sc.) – intelligence d'affaires | HEC Montréal » -> le milieu."""
    brut = next((evenement[1] for evenement in evenements if evenement[0] == "title"), "")
    morceaux = brut.split(SEPARATEUR_TITRE)
    return morceaux[1] if len(morceaux) >= 3 else (brut or None)


def nombre(texte):
    return float(texte.replace(",", "."))


def total_de_la_page(evenements):
    textes = [evenement[1] for evenement in evenements if evenement[0] == "texte"]
    for libelle in LIBELLES_TOTAL:
        for rang, texte in enumerate(textes[:-1]):
            trouve = TOTAL.match(textes[rang + 1]) if texte == libelle else None
            if trouve:
                return nombre(trouve[1])
    return None


def credits_du_bloc(titre):
    """« Min. 12 crédits, max. 15 crédits » -> (12, 15) ; sinon la lecture du titre de la version courante."""
    minimum, maximum = MINIMUM.search(titre or ""), MAXIMUM.search(titre or "")
    if minimum and maximum:
        return nombre(minimum[1]), nombre(maximum[1])
    return credits_du_titre(titre)


def annonce_une_quantite(titre):
    return CREDITS.search(titre) is not None or NOMBRE_DE_COURS.search(titre) is not None


def est_seulement_une_quantite(titre):
    reste = NOMBRE_DE_COURS.sub("", CREDITS.sub("", titre))
    return annonce_une_quantite(titre) and bool(RESTE_D_UNE_QUANTITE.match(reste))


def chemin_lisible(titres):
    """Titres du h2 au h4 ; un titre qui ne dit qu'une quantité complète le nom du titre au-dessus."""
    chemin = []
    for titre in titres:
        if not titre:
            continue
        if est_seulement_une_quantite(titre) and chemin:
            chemin[-1] = f"{chemin[-1]} ({titre})"
        else:
            chemin.append(titre)
    return chemin


def bloc_et_sous_bloc(chemin):
    """Le titre le plus précis qui annonce une quantité ; sans quantité, le plus précis tout court."""
    avec_quantite = [titre for titre in chemin if annonce_une_quantite(titre)]
    bloc = avec_quantite[-1] if avec_quantite else chemin[-1]
    sous_bloc = chemin[-1] if chemin[-1] != bloc else None
    return bloc, sous_bloc


def code_normalise(code):
    trouve = CODE.match(code.strip())
    return f"{trouve[1]} {trouve[2]}" if trouve else None


def structurer(page, fiches, renommes):
    evenements = page["evenements"]
    options = {evenement[1]: evenement[2] for evenement in evenements if evenement[0] == "option"}
    parcours, titres = None, {}
    cours = []
    for evenement in evenements:
        genre = evenement[0]
        if genre == "cheminement":
            parcours, titres = options.get(evenement[1], evenement[1]), {}
        elif genre == "fin_cheminement":
            parcours, titres = None, {}
        elif genre == "h2" and evenement[1]:
            titres = {"h2": evenement[1]}
        elif genre == "h3":
            # Un h3 vide garde le bloc du h3 précédent ; seule la famille (h4) change.
            titres = {**titres, "h3": evenement[1] or titres.get("h3"), "h4": None}
        elif genre == "h4":
            titres = {**titres, "h4": evenement[1]}
        elif genre == "cours" and any(titres.values()):
            code = code_normalise(evenement[1])
            if code is None:
                continue
            chemin = chemin_lisible([titres.get("h2"), titres.get("h3"), titres.get("h4")])
            bloc, sous_bloc = bloc_et_sous_bloc(chemin)
            minimum, maximum = credits_du_bloc(bloc)
            fiche = fiches.get(code.replace(" ", "")) or {}
            cours.append({"code": code, "titre": evenement[2] or fiche.get("titre"),
                          "credits": fiche.get("credits"), "remarques": fiche.get("remarques", []),
                          "parcours": parcours, "chemin": chemin, "bloc": bloc,
                          "bloc_credits_min": minimum, "bloc_credits_max": maximum, "sous_bloc": sous_bloc})
    url = page["url"].removesuffix(SUFFIXE_STRUCTURE)
    return {"url": renommes.get(url, url), "titre": titre_de_page(evenements), "credits_total": total_de_la_page(evenements),
            "capture": page["capture"], "capturee_le": page["capturee_le"],
            "parcours": sorted({membre["parcours"] for membre in cours if membre["parcours"]}), "cours": cours}


def fiches_de_cours(dossier_hec_ca):
    """Fiches publiques actuelles par code sans espace (« MATH60600 ») : crédits et remarques."""
    fiches = {}
    for fiche in lire_jsonl(dossier_hec_ca / "cours.jsonl"):
        code = (fiche.get("code") or "").replace(" ", "")
        credits = re.match(r"^\d+(?:[.,]\d+)?", fiche.get("credits") or "")
        fiches[code] = {"titre": fiche.get("titre"), "remarques": fiche.get("remarques", []),
                        "credits": float(credits[0].replace(",", ".")) if credits else None}
    return fiches


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    archive, dossier_hec_ca, sortie = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    fichier_renommes = sortie.parent.parent / "corrections" / RENOMMES
    renommes = json.loads(fichier_renommes.read_text(encoding="utf-8")) if fichier_renommes.exists() else {}
    fiches = fiches_de_cours(dossier_hec_ca)
    programmes = sorted((structurer(page, fiches, renommes) for page in lire_jsonl(archive / "structures.jsonl")),
                        key=lambda programme: programme["url"])
    sortie.write_text(json.dumps(programmes, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    avec_cours = sum(1 for programme in programmes if programme["cours"])
    print(f"{len(programmes)} programmes, {avec_cours} avec une liste de cours -> {sortie}")


if __name__ == "__main__":
    main()
