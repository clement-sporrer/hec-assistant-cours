"""Relie programmes, cours et groupes en un seul référentiel : chaque cours sait à quels programmes il appartient
(parcours, bloc, sous-bloc) et dans quels groupes il est offert ; chaque programme liste ses cours.

Usage : python3 scripts/collecte/relier_hec.py data/clean data/clean/referentiel-hec.json

Entrées (data/clean/) : hec-enligne-complet.json (cours offerts et leurs groupes, avec la fiche hec.ca)
et programmes-hec.json (structure des programmes). La clé d'un cours est son code complet, sigle et numéro
(« MATH 60619 ») ; la version anglaise (« MATH 60619A ») est un cours distinct, relié par « variante_de ».
Un cours listé par un programme mais non offert en 2026-2027 est gardé, avec des offres vides.
"""

import json
import re
import sys
from pathlib import Path

TYPES_PROGRAMME = {
    "baccalaureat": "baccalaureat", "baccalaureats": "baccalaureat", "certificats": "certificat",
    "maitrises": "maitrise", "dess": "dess", "mba": "mba", "phd": "doctorat",
    "microprogrammes-1er-cycle": "microprogramme_1er_cycle", "microprogrammes-2e-cycle": "microprogramme_2e_cycle",
    "microprogrammes-3e-cycle": "microprogramme_3e_cycle",
}
SEGMENT = re.compile(r"/programmes/([^/]+)(?:/([^/]+))?/?$")


def lire(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def identifier(url):
    trouve = SEGMENT.search(url)
    if not trouve:
        return url, None
    return (trouve[2] or trouve[1]), TYPES_PROGRAMME.get(trouve[1])


def cours_vide(code, fiche):
    sigle, numero = code.split(" ")
    return {"code": numero, "sigle": sigle, "cycle": None, "cheminement": None, "crse_id": None,
            "credits": fiche.get("credits"), "bareme": None, "volets": None, "sessions": {},
            "titre": fiche.get("titre"), "description": None, "themes": [], "remarques": fiche.get("remarques", []),
            "mode": None, "url_fiche": None}


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    offerts = lire(dossier / "hec-enligne-complet.json")["cours"]
    pages = lire(dossier / "programmes-hec.json")

    cours = {}
    for offre in offerts:
        cle = f"{offre['sigle']} {offre['code']}"
        existant = cours.get(cle)
        if existant:
            # Un même cours peut être offert sous deux cycles (M. Sc. et D.E.S.S.) : ses groupes s'additionnent.
            existant["cycles"] = sorted(set(existant["cycles"]) | {offre["cycle"]})
            for session, groupes in offre["sessions"].items():
                vus = {groupe["numero_classe"] for groupe in existant["sessions"].get(session, [])}
                existant["sessions"].setdefault(session, []).extend(
                    groupe for groupe in groupes if groupe["numero_classe"] not in vus)
            continue
        cours[cle] = {**{champ: valeur for champ, valeur in offre.items() if champ not in ("cycle", "crse_id")},
                      "cycles": [offre["cycle"]],
                      "programmes": []}

    programmes = []
    for page in pages:
        if not page["cours"]:
            continue
        identifiant, type_programme = identifier(page["url"])
        programmes.append({"id": identifiant, "type": type_programme, "titre": page["titre"], "url": page["url"],
                           "parcours": page["parcours"], "cours": sorted({membre["code"] for membre in page["cours"]})})
        for membre in page["cours"]:
            cible = cours.setdefault(membre["code"], {**cours_vide(membre["code"], membre), "cycles": [],
                                                      "programmes": []})
            cible["programmes"].append({champ: membre[champ] for champ in ("parcours", "bloc", "sous_bloc", "bloc_credits_min",
                                                           "bloc_credits_max")} | {"programme": identifiant})
            if cible.get("titre") is None:
                cible["titre"] = membre["titre"]

    for cle, fiche in cours.items():
        fiche["variante_de"] = cle[:-1] if cle.endswith("A") and cle[:-1] in cours else None
        fiche["est_offert"] = any(fiche["sessions"].values())
    # La version anglaise appartient aux mêmes blocs que sa version française : les pages ne la citent qu'en remarque.
    for fiche in cours.values():
        if fiche["variante_de"] and not fiche["programmes"]:
            fiche["programmes"] = [{**appartenance, "par_variante": True}
                                   for appartenance in cours[fiche["variante_de"]]["programmes"]]
    resultat = {
        "sources": ["HEC en ligne, recherche de cours (2 nov. 2026)", "hec.ca, fiches de cours et pages de programmes (2 nov. 2026)"],
        "programmes": sorted(programmes, key=lambda programme: programme["id"]),
        "cours": [dict(code_complet=cle, **fiche) for cle, fiche in sorted(cours.items())],
    }
    sortie.write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    sans_programme = sum(1 for fiche in cours.values() if not fiche["programmes"])
    non_offerts = sum(1 for fiche in cours.values() if not fiche["est_offert"])
    print(f"{len(programmes)} programmes, {len(cours)} cours ({non_offerts} non offerts en 2026-2027, "
          f"{sans_programme} hors des pages de programmes) -> {sortie}")


if __name__ == "__main__":
    main()
