"""Relie programmes, cours et groupes en un seul référentiel : chaque cours sait à quels programmes il appartient
(parcours, bloc, sous-bloc) et dans quels groupes il est offert ; chaque programme liste ses cours.

Usage : python3 scripts/relier_hec.py data/clean data/clean/referentiel-hec.json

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
    for c in offerts:
        cle = f"{c['sigle']} {c['code']}"
        existant = cours.get(cle)
        if existant:
            # Un même cours peut être offert sous deux cycles (M. Sc. et D.E.S.S.) : ses groupes s'additionnent.
            existant["cycles"] = sorted(set(existant["cycles"]) | {c["cycle"]})
            for session, groupes in c["sessions"].items():
                vus = {g["numero_classe"] for g in existant["sessions"].get(session, [])}
                existant["sessions"].setdefault(session, []).extend(g for g in groupes if g["numero_classe"] not in vus)
            continue
        cours[cle] = {**{k: v for k, v in c.items() if k not in ("cycle", "crse_id")}, "cycles": [c["cycle"]],
                      "programmes": []}

    programmes = []
    for page in pages:
        if not page["cours"]:
            continue
        identifiant, type_programme = identifier(page["url"])
        programmes.append({"id": identifiant, "type": type_programme, "titre": page["titre"], "url": page["url"],
                           "parcours": page["parcours"], "cours": sorted({c["code"] for c in page["cours"]})})
        for c in page["cours"]:
            cible = cours.setdefault(c["code"], {**cours_vide(c["code"], c), "cycles": [], "programmes": []})
            cible["programmes"].append({k: c[k] for k in ("parcours", "bloc", "sous_bloc", "bloc_credits_min",
                                                           "bloc_credits_max")} | {"programme": identifiant})
            if cible.get("titre") is None:
                cible["titre"] = c["titre"]

    for cle, c in cours.items():
        c["variante_de"] = cle[:-1] if cle.endswith("A") and cle[:-1] in cours else None
        c["est_offert"] = any(c["sessions"].values())
    # La version anglaise appartient aux mêmes blocs que sa version française : les pages ne la citent qu'en remarque.
    for c in cours.values():
        if c["variante_de"] and not c["programmes"]:
            c["programmes"] = [{**p, "par_variante": True} for p in cours[c["variante_de"]]["programmes"]]
    resultat = {
        "sources": ["HEC en ligne, recherche de cours (2 nov. 2026)", "hec.ca, fiches de cours et pages de programmes (2 nov. 2026)"],
        "programmes": sorted(programmes, key=lambda p: p["id"]),
        "cours": [dict(code_complet=cle, **c) for cle, c in sorted(cours.items())],
    }
    sortie.write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    sans_programme = sum(1 for c in cours.values() if not c["programmes"])
    non_offerts = sum(1 for c in cours.values() if not c["est_offert"])
    print(f"{len(programmes)} programmes, {len(cours)} cours ({non_offerts} non offerts en 2026-2027, "
          f"{sans_programme} hors des pages de programmes) -> {sortie}")


if __name__ == "__main__":
    main()
