"""Construit, pour les programmes en intelligence d'affaires, ce que le moteur reprend des sources officielles de HEC.

Usage : python3 scripts/collecte/construire_officiel_ia.py data/clean data/clean/officiel-ia.json

Entrées (data/clean/) : catalogue.json (le classeur), hec-enligne-complet.json (HEC en ligne), programmes-hec.json (hec.ca).
Sortie :
- cours_ajoutes : cours listés sur la page officielle d'un programme IA mais absents du classeur ;
- equivalences : paires français/anglais déclarées par hec.ca (« Cours en anglais : MATH 60600A ») ;
- credits : crédits officiels par code ;
- titres : titres publiés par hec.ca quand ils diffèrent du classeur ;
- sessions et groupes : horaires officiels de tous ces cours (séances hebdomadaires, ponctuelles, dates, places) ;
- prealables : préalables et concomitants officiels lus sur hec.ca, à valider par la direction (jamais appliqués d'office).
Rien n'est deviné : une règle qu'on ne sait pas exprimer est gardée avec sa raison, sans être convertie.
"""

import json
import sys
from pathlib import Path

from officiel.exigences import CODE, ETIQUETTE_ANGLAIS, TYPE_PAR_ETIQUETTE, lire_exigence, numero, segments_etiquetes
from officiel.groupes import bornes_des_sessions, groupes_uniques

PAGES_IA = ("maitrise-intelligence-affaires", "dess-gestion-intelligence-affaires", "microprogramme-intelligence-affaires")
# Les options du cheminement mémoire sont des cours avancés (maîtrise / doctorat) dans le classeur.
CATEGORIE_OPTION_MEMOIRE = "avance"
CHEMINEMENT_MEMOIRE = "THESIS"
PARCOURS_MEMOIRE = "Mémoire"
SESSIONS = ("A2026", "H2027", "E2027")


def lire(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def cours_des_pages(programmes):
    pages = [page for page in programmes if any(cle in page["url"] for cle in PAGES_IA)]
    fiches = {}
    for page in pages:
        for cours in page["cours"]:
            fiches.setdefault(cours["code"], {**cours, "url_programme": page["url"]})
    return fiches


def groupes_officiels(complet, codes):
    return groupes_uniques((cours, session, liste)
                           for cours in complet["cours"] if cours["code"] in codes
                           for session, liste in cours["sessions"].items() if session in SESSIONS)


def cours_ajoutes(fiches, codes_catalogue, offerts):
    """Options du mémoire listées par le programme mais absentes du classeur, avec leur version anglaise offerte."""
    ajoutes = []
    for code_complet, fiche in sorted(fiches.items()):
        code = numero(code_complet)
        if code in codes_catalogue or "option" not in (fiche["bloc"] or "").lower():
            continue
        if fiche["parcours"] != PARCOURS_MEMOIRE:
            continue
        variantes = [code] if code.endswith("A") else [code, f"{code}A"]
        for variante in variantes:
            if variante in codes_catalogue or (variante != code and variante not in offerts):
                continue
            ajoutes.append({
                "id": f"C_{variante}", "code": variante,
                "titre": (offerts.get(variante) or {}).get("titre") or fiche["titre"],
                "type": "cours", "credits": fiche["credits"], "langue": "en" if variante.endswith("A") else "fr",
                "categorie": CATEGORIE_OPTION_MEMOIRE, "cheminement": CHEMINEMENT_MEMOIRE,
                "domaine": None, "exclu_des_cohortes_des": None,
                "note": f"Ajouté depuis {fiche['url_programme']} ({fiche['sous_bloc']})",
            })
    return ajoutes


def variantes_anglaises(code, texte, connus):
    """« Cours en anglais : MATH 60600A » -> paires (français, anglais) connues du catalogue."""
    for trouve in CODE.finditer(texte):
        anglais = trouve[2] + ("A" if trouve[3] == "A" else "")
        if anglais in connus and anglais != code:
            yield (f"C_{code}", f"C_{anglais}")


def exigences_et_variantes(fiches, connus):
    equivalences, prealables = set(), []
    for code_complet, fiche in sorted(fiches.items()):
        code = numero(code_complet)
        if code not in connus:
            continue
        for remarque in fiche["remarques"]:
            for etiquette, texte in segments_etiquetes(remarque):
                if etiquette == ETIQUETTE_ANGLAIS:
                    equivalences.update(variantes_anglaises(code, texte, connus))
                elif etiquette in TYPE_PAR_ETIQUETTE:
                    regles, raison = lire_exigence(code, texte, connus, TYPE_PAR_ETIQUETTE[etiquette])
                    prealables.append({"cours": code, "texte": texte, "regles": regles, "raison": raison,
                                       "source": fiche["url_programme"]})
    return equivalences, prealables


def titres_publies(fiches, catalogue, offerts):
    """Titres publiés par hec.ca quand ils diffèrent du classeur (coquilles, titres mis à jour)."""
    titres_classeur = {cours["code"]: cours["titre"] for cours in catalogue["cours"]}
    titres = {}
    for code_complet, fiche in fiches.items():
        code = numero(code_complet)
        officiel = (offerts.get(code) or {}).get("titre") or fiche["titre"]
        if code in titres_classeur and officiel and officiel != titres_classeur[code]:
            titres[code] = officiel
    return dict(sorted(titres.items()))


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    catalogue = lire(dossier / "catalogue.json")
    complet = lire(dossier / "hec-enligne-complet.json")
    fiches = cours_des_pages(lire(dossier / "programmes-hec.json"))
    codes_catalogue = {cours["code"] for cours in catalogue["cours"]}
    offerts = {cours["code"]: cours for cours in complet["cours"]}

    ajoutes = cours_ajoutes(fiches, codes_catalogue, offerts)
    connus = codes_catalogue | {cours["code"] for cours in ajoutes}
    equivalences, prealables = exigences_et_variantes(fiches, connus)
    credits = {code: cours["credits"] for code, cours in offerts.items() if code in connus and cours["credits"]}
    groupes = groupes_officiels(complet, connus)
    resultat = {
        "source": "HEC en ligne (recherche de cours) et hec.ca (pages des programmes), lus le 2 nov. 2026",
        "extrait_le": "2026-11-02",
        "sessions": bornes_des_sessions(groupes),
        "credits": credits,
        "titres": titres_publies(fiches, catalogue, offerts),
        "groupes": groupes,
        "cours_ajoutes": ajoutes,
        "equivalences": sorted(equivalences),
        "prealables": prealables,
    }
    sortie.write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(groupes)} groupes, {len(ajoutes)} cours ajoutés, {len(equivalences)} équivalences, "
          f"{len(prealables)} exigences officielles -> {sortie}")


if __name__ == "__main__":
    main()
