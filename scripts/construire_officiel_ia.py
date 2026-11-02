"""Construit, pour les programmes en intelligence d'affaires, ce que le moteur reprend des sources officielles de HEC.

Usage : python3 scripts/construire_officiel_ia.py data/clean data/clean/officiel-ia.json

Entrées (data/clean/) : catalogue.json (le classeur), hec-enligne-complet.json (HEC en ligne), programmes-hec.json (hec.ca).
Sortie :
- cours_ajoutes : cours listés sur la page officielle d'un programme IA mais absents du classeur ;
- equivalences : paires français/anglais déclarées par hec.ca (« Cours en anglais : MATH 60600A ») ;
- credits : crédits officiels par code ;
- titres : titres publiés par hec.ca quand ils diffèrent du classeur ;
- sessions et groupes : horaires officiels de tous ces cours (séances hebdomadaires, ponctuelles, dates, places) ;
- prealables : préalables officiels lus sur hec.ca, à valider par la direction (jamais appliqués d'office).
Rien n'est deviné : une règle qu'on ne sait pas exprimer est gardée avec sa raison, sans être convertie.
"""

import json
import re
import sys
from pathlib import Path

PAGES_IA = ("maitrise-intelligence-affaires", "dess-gestion-intelligence-affaires", "microprogramme-intelligence-affaires")
CODE = re.compile(r"\b([A-Z]{2,5}) (\d{5})(\(A\)|A)?")
ETIQUETTE = re.compile(r"(Préalable\(s\)|Concomitant\(s\)|Cours équivalent\(s\)|Cours mutuellement exclusif\(s\)|Cours en anglais)\s*:")
ALTERNATIVES_MAX = 4
# Les options du cheminement mémoire sont des cours avancés (maîtrise / doctorat) dans le classeur.
CATEGORIE_OPTION_MEMOIRE = "avance"
CHEMINEMENT_MEMOIRE = "THESIS"
SESSIONS = ("A2026", "H2027", "E2027")


def lire(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def segments_etiquetes(remarque):
    """« Cours en anglais : X Préalable(s) : Y » -> [(étiquette, texte qui suit jusqu'à l'étiquette suivante)]."""
    reperes = list(ETIQUETTE.finditer(remarque))
    return [(m[1], remarque[m.end():(reperes[i + 1].start() if i + 1 < len(reperes) else len(remarque))].strip())
            for i, m in enumerate(reperes)]


def lire_prealable(cours, texte, connus):
    """Une phrase de préalables -> règles exprimables, ou une raison de ne pas convertir."""
    codes = [m[2] for m in CODE.finditer(texte)]
    if not codes:
        return [], "aucun code de cours"
    if "," in texte.split(".")[0] and " et " not in texte and " ou " not in texte:
        return [], "liste sans « et » ni « ou » : on ne sait pas s'il faut tous les cours ou l'un d'eux"
    hors = sorted({c for c in codes if c not in connus})
    reste = re.sub(r"\(A\)", "", texte)
    regles = []
    for partie in re.split(r"\s+et\s+", reste):
        options = [m[2] for m in CODE.finditer(partie)]
        options = [c for c in options if c in connus]
        if not options:
            continue
        # « (Co) » : le cours peut être suivi la même session (concomitant), sinon il doit être réussi avant.
        type_regle = "concomitant" if "(Co)" in partie else "prealable"
        regles.append({"cours": cours, "type": type_regle, "requis": options[0],
                       "alternatives": options[1:ALTERNATIVES_MAX + 1]})
    raison = None
    if hors:
        raison = f"codes hors du catalogue ignorés : {', '.join(hors)}"
    if "Doctorat" in texte or "admis" in texte:
        raison = (raison + " ; " if raison else "") + "une condition d'admission ne s'exprime pas en règle de cours"
    return regles, raison


def cours_des_pages(programmes):
    pages = [p for p in programmes if any(k in p["url"] for k in PAGES_IA)]
    fiches = {}
    for page in pages:
        for c in page["cours"]:
            fiches.setdefault(c["code"], {**c, "url_programme": page["url"]})
    return fiches


def groupes_officiels(complet, codes):
    groupes = {}
    for cours in complet["cours"]:
        if cours["code"] not in codes:
            continue
        for session, liste in cours["sessions"].items():
            if session not in SESSIONS:
                continue
            for g in liste:
                cle = (session, g["numero_classe"] or g["numero"])
                if cle in groupes or not g["seances_hebdo"]:
                    continue
                groupes[cle] = {
                    "id": f"{session}_{cours['code']}_{g['numero']}",
                    "cours_id": f"C_{cours['code']}",
                    "session_id": session,
                    "numero": g["numero"],
                    "numero_classe": g["numero_classe"] or "",
                    "est_provisoire": False,
                    "statut": g["statut"] if g["statut"] in ("ouvert", "liste_attente", "ferme") else "ouvert",
                    "places": g["places"],
                    "seances": g["seances_hebdo"],
                    "seances_ponctuelles": [{"date": s["date"], "debut": s["debut"], "fin": s["fin"]}
                                            for s in g["seances_ponctuelles"]],
                    "dates": sorted({s["date"] for s in g["seances"]}),
                }
    return sorted(groupes.values(), key=lambda g: g["id"])


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    catalogue = lire(dossier / "catalogue.json")
    complet = lire(dossier / "hec-enligne-complet.json")
    fiches = cours_des_pages(lire(dossier / "programmes-hec.json"))
    codes_catalogue = {c["code"] for c in catalogue["cours"]}
    offerts = {c["code"]: c for c in complet["cours"]}

    ajoutes = []
    for code_complet, fiche in sorted(fiches.items()):
        numero = code_complet.split()[1]
        if numero in codes_catalogue or fiche["bloc"] is None or "option" not in (fiche["bloc"] or "").lower():
            continue
        if fiche["parcours"] != "Mémoire":
            continue
        for variante in (numero, f"{numero}A" if not numero.endswith("A") else None):
            if variante is None or variante in codes_catalogue:
                continue
            if variante != numero and variante not in offerts:
                continue
            ajoutes.append({
                "id": f"C_{variante}", "code": variante,
                "titre": (offerts.get(variante) or {}).get("titre") or fiche["titre"],
                "type": "cours", "credits": fiche["credits"], "langue": "en" if variante.endswith("A") else "fr",
                "categorie": CATEGORIE_OPTION_MEMOIRE, "cheminement": CHEMINEMENT_MEMOIRE,
                "domaine": None, "exclu_des_cohortes_des": None,
                "note": f"Ajouté depuis {fiche['url_programme']} ({fiche['sous_bloc']})",
            })
    connus = codes_catalogue | {c["code"] for c in ajoutes}

    equivalences, prealables = set(), []
    for code_complet, fiche in sorted(fiches.items()):
        numero = code_complet.split()[1]
        for remarque in fiche["remarques"]:
            for etiquette, texte in segments_etiquetes(remarque):
                if etiquette == "Cours en anglais":
                    for m in CODE.finditer(texte):
                        anglais = m[2] + ("A" if m[3] == "A" else "")
                        if numero in connus and anglais in connus and anglais != numero:
                            equivalences.add((f"C_{numero}", f"C_{anglais}"))
                elif etiquette == "Préalable(s)" and numero in connus:
                    regles, raison = lire_prealable(numero, texte, connus)
                    prealables.append({"cours": numero, "texte": texte, "regles": regles, "raison": raison,
                                       "source": fiche["url_programme"]})

    # Titres publiés par hec.ca quand ils diffèrent du classeur (coquilles, titres mis à jour).
    titres_classeur = {c["code"]: c["titre"] for c in catalogue["cours"]}
    titres = {}
    for code_complet, fiche in fiches.items():
        numero = code_complet.split()[1]
        officiel = (offerts.get(numero) or {}).get("titre") or fiche["titre"]
        if numero in titres_classeur and officiel and officiel != titres_classeur[numero]:
            titres[numero] = officiel

    codes_officiels = connus
    credits = {code: c["credits"] for code, c in offerts.items() if code in codes_officiels and c["credits"]}
    groupes = groupes_officiels(complet, codes_officiels)
    bornes = {}
    for g in groupes:
        for d in g["dates"]:
            debut, fin = bornes.get(g["session_id"], (d, d))
            bornes[g["session_id"]] = (min(debut, d), max(fin, d))
    resultat = {
        "source": "HEC en ligne (recherche de cours) et hec.ca (pages des programmes), lus le 2 nov. 2026",
        "extrait_le": "2026-11-02",
        "sessions": [{"id": s, "premiere_seance": d, "derniere_seance": f} for s, (d, f) in sorted(bornes.items())],
        "credits": credits,
        "titres": dict(sorted(titres.items())),
        "groupes": groupes,
        "cours_ajoutes": ajoutes,
        "equivalences": sorted(equivalences),
        "prealables": prealables,
    }
    sortie.write_text(json.dumps(resultat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(groupes)} groupes, {len(ajoutes)} cours ajoutés, {len(equivalences)} équivalences, "
          f"{len(prealables)} préalables officiels -> {sortie}")


if __name__ == "__main__":
    main()
