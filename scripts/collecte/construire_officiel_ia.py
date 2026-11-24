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
import re
import sys
from pathlib import Path

from officiel.exigences import CODE, ETIQUETTE_ANGLAIS, TYPE_PAR_ETIQUETTE, lire_exigence, segments_etiquetes
from officiel.groupes import bornes_des_sessions, groupe_officiel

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
    groupes = {}
    for cours in complet["cours"]:
        if cours["code"] not in codes:
            continue
        for session, liste in cours["sessions"].items():
            if session not in SESSIONS:
                continue
            for groupe in liste:
                cle = (session, groupe["numero_classe"] or groupe["numero"])
                if cle in groupes or not groupe["seances_hebdo"]:
                    continue
                groupes[cle] = groupe_officiel(cours, session, groupe)
    return sorted(groupes.values(), key=lambda groupe: groupe["id"])


def cours_ajoutes(fiches, codes_catalogue, offerts):
    """Options du mémoire listées par le programme mais absentes du classeur, avec leur version anglaise offerte."""
    ajoutes = []
    for code_complet, fiche in sorted(fiches.items()):
        numero = code_complet.split()[1]
        if numero in codes_catalogue or "option" not in (fiche["bloc"] or "").lower():
            continue
        if fiche["parcours"] != PARCOURS_MEMOIRE:
            continue
        variantes = [numero] if numero.endswith("A") else [numero, f"{numero}A"]
        for variante in variantes:
            if variante in codes_catalogue or (variante != numero and variante not in offerts):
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


def exigences_et_variantes(fiches, connus):
    equivalences, prealables = set(), []
    for code_complet, fiche in sorted(fiches.items()):
        numero = code_complet.split()[1]
        for remarque in fiche["remarques"]:
            for etiquette, texte in segments_etiquetes(remarque):
                if etiquette == ETIQUETTE_ANGLAIS:
                    for trouve in CODE.finditer(texte):
                        anglais = trouve[2] + ("A" if trouve[3] == "A" else "")
                        if numero in connus and anglais in connus and anglais != numero:
                            equivalences.add((f"C_{numero}", f"C_{anglais}"))
                elif etiquette in TYPE_PAR_ETIQUETTE and numero in connus:
                    regles, raison = lire_exigence(numero, texte, connus, TYPE_PAR_ETIQUETTE[etiquette])
                    prealables.append({"cours": numero, "texte": texte, "regles": regles, "raison": raison,
                                       "source": fiche["url_programme"]})
    return equivalences, prealables


def titres_publies(fiches, catalogue, offerts):
    """Titres publiés par hec.ca quand ils diffèrent du classeur (coquilles, titres mis à jour)."""
    titres_classeur = {cours["code"]: cours["titre"] for cours in catalogue["cours"]}
    titres = {}
    for code_complet, fiche in fiches.items():
        numero = code_complet.split()[1]
        officiel = (offerts.get(numero) or {}).get("titre") or fiche["titre"]
        if numero in titres_classeur and officiel and officiel != titres_classeur[numero]:
            titres[numero] = officiel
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
