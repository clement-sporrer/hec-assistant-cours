"""Lecture des exigences publiées sur hec.ca (« Préalable(s) : MATH 60600(A) ou MATH 60602 »)."""

import re

CODE = re.compile(r"\b([A-Z]{2,5}) (\d{5})(\(A\)|A)?")
ETIQUETTE = re.compile(r"(Préalable\(s\)|Concomitant\(s\)|Cours équivalent\(s\)|Cours mutuellement exclusif\(s\)|Cours en anglais)\s*:")
# Étiquette d'exigence -> type de règle qu'elle donne par défaut ; « (Co) » dans un préalable donne aussi un concomitant.
TYPE_PAR_ETIQUETTE = {"Préalable(s)": "prealable", "Concomitant(s)": "concomitant"}
MARQUE_CONCOMITANT = "(Co)"
ETIQUETTE_ANGLAIS = "Cours en anglais"
ALTERNATIVES_MAX = 4


def numero(code_complet):
    """« MATH 60600 » -> « 60600 »."""
    return code_complet.split()[1]


def segments_etiquetes(remarque):
    """« Cours en anglais : X Préalable(s) : Y » -> [(étiquette, texte qui suit jusqu'à l'étiquette suivante)]."""
    reperes = list(ETIQUETTE.finditer(remarque))
    segments = []
    for rang, repere in enumerate(reperes):
        fin = reperes[rang + 1].start() if rang + 1 < len(reperes) else len(remarque)
        segments.append((repere[1], remarque[repere.end():fin].strip()))
    return segments


def lire_exigence(cours, texte, connus, type_par_defaut):
    """Une phrase d'exigences -> règles exprimables, ou une raison de ne pas convertir."""
    codes = [trouve[2] for trouve in CODE.finditer(texte)]
    if not codes:
        return [], "aucun code de cours"
    if "," in texte.split(".")[0] and " et " not in texte and " ou " not in texte:
        return [], "liste sans « et » ni « ou » : on ne sait pas s'il faut tous les cours ou l'un d'eux"
    hors_catalogue = sorted({code for code in codes if code not in connus})
    reste = re.sub(r"\(A\)", "", texte)
    regles = []
    for partie in re.split(r"\s+et\s+", reste):
        options = [trouve[2] for trouve in CODE.finditer(partie) if trouve[2] in connus]
        if not options:
            continue
        type_regle = "concomitant" if MARQUE_CONCOMITANT in partie else type_par_defaut
        regles.append({"cours": cours, "type": type_regle, "requis": options[0],
                       "alternatives": options[1:ALTERNATIVES_MAX + 1]})
    raison = None
    if hors_catalogue:
        raison = f"codes hors du catalogue ignorés : {', '.join(hors_catalogue)}"
    if "Doctorat" in texte or "admis" in texte:
        raison = (raison + " ; " if raison else "") + "une condition d'admission ne s'exprime pas en règle de cours"
    return regles, raison
