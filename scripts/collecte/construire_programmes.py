"""Construit un catalogue par programme de HEC à partir des sources officielles, dans la forme que lit le moteur.

Usage : python3 scripts/collecte/construire_programmes.py data/clean data/clean/programmes
        python3 scripts/collecte/construire_programmes.py data/clean data/clean/programmes-2025-2026 2025-2026

Sans année : la version courante, lue sur hec.ca (programmes-hec.json). Avec une année : une version passée, lue dans
l'archive de hec.ca (programmes-hec-<année>.json, structurer_archive_hec_ca.py) ; ses horaires restent ceux des
sessions publiées par HEC en ligne, car un étudiant admis cette année-là planifie les mêmes sessions.

Entrées (data/clean/) : programmes-hec.json (hec.ca), hec-enligne-complet.json (HEC en ligne), referentiel-hec.json (types).
Sorties (un fichier par programme, pour ne charger que celui de l'étudiant) :
- index.json : la liste des programmes, pour le choix dans l'interface ;
- <programme>.json : parcours et blocs, cours et variantes anglaises, groupes des sessions publiées, exigences officielles.

Nature d'un bloc : d'abord son titre (« obligatoire », « tronc commun », « option », « choix », « préparation », « mémoire »…),
sinon l'arithmétique (un bloc qui exige autant de crédits que ses cours en totalisent est obligatoire), sinon à option.
Un cours listé dans deux blocs d'un même parcours garde le bloc le plus contraignant ; c'est noté dans le fichier.
Rien n'est deviné : un crédit ou un titre absent reste null.
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

from officiel.exigences import TYPE_PAR_ETIQUETTE, lire_exigence, numero, segments_etiquetes
from officiel.groupes import bornes_des_sessions, groupes_uniques

NATURE_OBLIGATOIRE = "obligatoire_programme"
NATURE_OPTION = "option_specialisation"
NATURE_PREPARATION = "preparation"
NATURE_ACTIVITE = "activite"
# Mots du titre d'un bloc -> nature, dans l'ordre où on les cherche.
# Une activité passe en premier : « Activités obligatoires (24 crédits) » est le mémoire, et les « Activités
# fortement recommandées » des ateliers sans crédit ; ni l'un ni l'autre n'est un cours à planifier.
MOTS_NATURE = (
    (("activité obligatoire", "activités obligatoires", "fortement recommandé"), NATURE_ACTIVITE),
    (("obligatoire", "tronc commun"), NATURE_OBLIGATOIRE),
    (("préparation", "preparation"), NATURE_PREPARATION),
    (("option", "choix"), NATURE_OPTION),
    (("mémoire", "projet supervisé", "thèse", "stage", "essai"), NATURE_ACTIVITE),
)
# Quand un cours tombe dans deux blocs d'un même parcours, le plus contraignant l'emporte.
RANG_NATURE = {NATURE_PREPARATION: 0, NATURE_OBLIGATOIRE: 1, NATURE_OPTION: 2, NATURE_ACTIVITE: 3}
# D'où vient la nature d'un bloc ; les deux dernières sont à relire par la direction du programme.
SOURCE_CORRECTION = "correction"
SOURCE_TITRE = "titre"
# Le titre annonce combien de cours prendre (« Minimum 3 séminaires ») : moins que la liste, c'est un choix ;
# autant, ils sont tous exigés. Une lecture du titre, pas une supposition.
SOURCE_COMPTE = "compte"
SOURCE_CALCUL = "calcul"
SOURCE_DEFAUT = "defaut"
SOURCES_A_RELIRE = (SOURCE_CALCUL, SOURCE_DEFAUT)
NOMBRE_A_PRENDRE = re.compile(r"(?:^|\(|minimum\s+)(\d+)\s+(?:cours|séminaires?)\b", re.IGNORECASE)
NATURES = (NATURE_OBLIGATOIRE, NATURE_OPTION, NATURE_PREPARATION, NATURE_ACTIVITE)
CORRECTIONS = "natures-blocs.json"
PAGES_COURANTES = "programmes-hec.json"
VERSION_COURANTE = "2026-2027"
SUFFIXE_ANGLAIS = "A"
SOURCE = "HEC en ligne (recherche de cours) et hec.ca (pages des programmes), lus le 2 nov. 2026"
EXTRAIT_LE = "2026-11-02"


def lire(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def identifiant(url):
    return url.rstrip("/").split("/")[-1]


def identifiants_uniques(pages):
    """Dernier segment de l'URL ; en cas de doublon (même nom au 1er et au 2e cycle), préfixé par la section du site."""
    derniers = [identifiant(page["url"]) for page in pages]
    resultat = {}
    for page, dernier in zip(pages, derniers):
        section = page["url"].rstrip("/").split("/")[-2]
        resultat[page["url"]] = dernier if derniers.count(dernier) == 1 else f"{section}-{dernier}"
    return resultat


def slug(texte):
    sans_accents = unicodedata.normalize("NFKD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", sans_accents.lower()).strip("-")[:60]


def nature_du_titre(titre):
    bas = titre.lower()
    for mots, nature in MOTS_NATURE:
        if any(mot in bas for mot in mots):
            return nature
    return None


def nature_du_compte(titre, entrees):
    """Nombre de cours annoncé dans le titre comparé aux cours listés (une version anglaise ne compte pas à part)."""
    trouve = NOMBRE_A_PRENDRE.search(titre)
    if not trouve:
        return None
    a_prendre = int(trouve[1])
    listes = len({numero(entree["code"]).removesuffix(SUFFIXE_ANGLAIS) for entree in entrees})
    if a_prendre < listes:
        return NATURE_OPTION
    # Plus de cours annoncés que listés : la page est incomplète, la nature reste à relire.
    return NATURE_OBLIGATOIRE if a_prendre == listes else None


def nature_du_bloc(titre, entrees):
    """Nature du bloc et d'où elle vient : le titre ou son compte de cours (sûrs), le calcul des crédits,
    ou le défaut (à relire)."""
    nature = nature_du_titre(titre)
    if nature:
        return nature, SOURCE_TITRE
    nature = nature_du_compte(titre, entrees)
    if nature:
        return nature, SOURCE_COMPTE
    credits_min, credits_max = entrees[0]["bloc_credits_min"], entrees[0]["bloc_credits_max"]
    credits = {entree["code"]: entree["credits"] for entree in entrees}
    # Une plage (« 0 à 6 crédits ») laisse le choix : seul un total fixe égal à la somme des cours les exige tous.
    est_total_fixe = credits_max is not None and credits_min == credits_max
    if est_total_fixe and None not in credits.values() and sum(credits.values()) == credits_max:
        return NATURE_OBLIGATOIRE, SOURCE_CALCUL
    return NATURE_OPTION, SOURCE_DEFAUT


def blocs_du_parcours(entrees):
    """Entrées d'un parcours -> blocs ordonnés ; chaque cours dans un seul bloc."""
    par_titre = {}
    for entree in entrees:
        par_titre.setdefault(entree["bloc"], []).append(entree)
    blocs = []
    for titre, liste in par_titre.items():
        nature, source = nature_du_bloc(titre, liste)
        blocs.append({
            "id": slug(titre) or "bloc",
            "nom": titre,
            "nature": nature,
            "nature_source": source,
            "credits_min": liste[0]["bloc_credits_min"],
            "credits_max": liste[0]["bloc_credits_max"],
            "codes": list(dict.fromkeys(numero(entree["code"]) for entree in liste)),
        })
    ids_vus = {}
    for bloc in blocs:
        rang = ids_vus.get(bloc["id"], 0)
        ids_vus[bloc["id"]] = rang + 1
        if rang:
            bloc["id"] = f"{bloc['id']}-{rang + 1}"
    return retirer_doublons(blocs)


def retirer_doublons(blocs):
    doublons = []
    gardien = {}
    for bloc in sorted(blocs, key=lambda b: RANG_NATURE[b["nature"]]):
        for code in bloc["codes"]:
            gardien.setdefault(code, bloc["id"])
    for bloc in blocs:
        retires = [code for code in bloc["codes"] if gardien[code] != bloc["id"]]
        doublons += [{"code": code, "bloc_ignore": bloc["nom"]} for code in retires]
        bloc["codes"] = [code for code in bloc["codes"] if gardien[code] == bloc["id"]]
    return [bloc for bloc in blocs if bloc["codes"]], doublons


def parcours_du_programme(page):
    noms = page["parcours"] or [None]
    resultat, doublons = [], []
    for nom in noms:
        entrees = [entree for entree in page["cours"] if entree["parcours"] in (nom, None)]
        blocs, ignores = blocs_du_parcours(entrees)
        resultat.append({"nom": nom, "blocs": blocs})
        doublons += [{**doublon, "parcours": nom} for doublon in ignores]
    return resultat, doublons


def cours_du_programme(page, offerts):
    """Cours listés par la page, plus leur version anglaise quand HEC en ligne l'offre."""
    fiches = {numero(entree["code"]): entree for entree in page["cours"]}
    cours, equivalences = [], []
    for code, fiche in fiches.items():
        offert = offerts.get(code) or {}
        cours.append({"code": code, "titre": offert.get("titre") or fiche["titre"],
                      "credits": offert.get("credits") or fiche["credits"],
                      "langue": "en" if code.endswith(SUFFIXE_ANGLAIS) else "fr"})
        anglais = f"{code}{SUFFIXE_ANGLAIS}"
        if code.endswith(SUFFIXE_ANGLAIS) or anglais not in offerts or anglais in fiches:
            continue
        cours.append({"code": anglais, "titre": offerts[anglais]["titre"] or fiche["titre"],
                      "credits": offerts[anglais]["credits"] or fiche["credits"], "langue": "en"})
        equivalences.append([code, anglais])
    for code in fiches:
        if code.endswith(SUFFIXE_ANGLAIS) and code[:-1] in fiches:
            equivalences.append([code[:-1], code])
    return cours, equivalences


def groupes_du_programme(codes, offerts):
    return groupes_uniques((offerts[code], session, liste)
                           for code in sorted(codes) if code in offerts
                           for session, liste in offerts[code]["sessions"].items())


def exigences_du_programme(page, connus):
    """Préalables et concomitants publiés : convertis quand ils sont sans ambiguïté, sinon gardés avec leur raison."""
    exigences = []
    for entree in page["cours"]:
        code = numero(entree["code"])
        for remarque in entree["remarques"]:
            for etiquette, texte in segments_etiquetes(remarque):
                if etiquette not in TYPE_PAR_ETIQUETTE:
                    continue
                regles, raison = lire_exigence(code, texte, connus, TYPE_PAR_ETIQUETTE[etiquette])
                exigence = {"cours": code, "texte": texte, "regles": regles, "raison": raison, "source": page["url"]}
                if exigence not in exigences:
                    exigences.append(exigence)
    return exigences


def appliquer_corrections(id_programme, parcours, corrections):
    """Natures relues par une personne (data/corrections/natures-blocs.json) ; un bloc inconnu arrête tout."""
    a_corriger = dict(corrections.get(id_programme, {}))
    for membre in parcours:
        for bloc in membre["blocs"]:
            correction = a_corriger.pop(bloc["id"], None)
            if correction is None:
                continue
            if correction["nature"] not in NATURES:
                sys.exit(f"{id_programme}/{bloc['id']} : nature inconnue {correction['nature']!r}")
            bloc["nature"], bloc["nature_source"] = correction["nature"], SOURCE_CORRECTION
    if a_corriger:
        sys.exit(f"{id_programme} : blocs à corriger introuvables : {', '.join(sorted(a_corriger))}")


def source_et_date(page):
    """Une page archivée porte sa capture ; la version courante, la collecte du 2 nov. 2026."""
    if "capture" not in page:
        return SOURCE, EXTRAIT_LE
    date = page["capturee_le"]
    return f"Archive de hec.ca ({page['capture']}) et HEC en ligne", f"{date[:4]}-{date[4:6]}-{date[6:8]}"


def construire(page, id_programme, offerts, type_programme, corrections, version=VERSION_COURANTE):
    parcours, doublons = parcours_du_programme(page)
    appliquer_corrections(id_programme, parcours, corrections)
    cours, equivalences = cours_du_programme(page, offerts)
    codes = {c["code"] for c in cours}
    groupes = groupes_du_programme(codes, offerts)
    source, extrait_le = source_et_date(page)
    return {
        "id": id_programme,
        "titre": page["titre"],
        "type": type_programme,
        "url": page["url"],
        "credits_total": page.get("credits_total"),
        "version": version,
        "source": source,
        "extrait_le": extrait_le,
        "parcours": parcours,
        "cours": cours,
        "equivalences": equivalences,
        "sessions": bornes_des_sessions(groupes),
        "groupes": groupes,
        "prealables": exigences_du_programme(page, codes),
        "doublons_ignores": doublons,
    }


def entree_index(programme):
    return {
        "id": programme["id"],
        "titre": programme["titre"],
        "type": programme["type"],
        "version": programme["version"],
        "url": programme["url"],
        "credits_total": programme["credits_total"],
        "parcours": [p["nom"] for p in programme["parcours"] if p["nom"]],
        "nombre_cours": len({c["code"].removesuffix(SUFFIXE_ANGLAIS) for c in programme["cours"]}),
        "nombre_groupes": len(programme["groupes"]),
        "blocs_a_relire": len({b["id"] for p in programme["parcours"] for b in p["blocs"]
                               if b["nature_source"] in SOURCES_A_RELIRE}),
    }


def main():
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    version = sys.argv[3] if len(sys.argv) == 4 else VERSION_COURANTE
    est_courante = version == VERSION_COURANTE
    fichier_pages = PAGES_COURANTES if est_courante else f"programmes-hec-{version}.json"
    pages = [page for page in lire(dossier / fichier_pages) if page["cours"]]
    offerts = {cours["code"]: cours for cours in lire(dossier / "hec-enligne-complet.json")["cours"]}
    types = {p["id"]: p["type"] for p in lire(dossier / "referentiel-hec.json")["programmes"]}
    nom_corrections = CORRECTIONS if est_courante else CORRECTIONS.replace(".json", f"-{version}.json")
    fichier_corrections = dossier.parent / "corrections" / nom_corrections
    corrections = lire(fichier_corrections) if fichier_corrections.exists() else {}
    sortie.mkdir(parents=True, exist_ok=True)
    # Le dossier est entièrement généré : un programme retiré de hec.ca ne doit pas y rester.
    for ancien in sortie.glob("*.json"):
        ancien.unlink()
    ids = identifiants_uniques(pages)
    if not est_courante:
        # Une version passée garde l'identifiant de la version courante : l'étudiant choisit un seul programme.
        index_courant = sortie.parent / "programmes" / "index.json"
        courants = {p["url"]: p["id"] for p in lire(index_courant)} if index_courant.exists() else {}
        # Un programme retiré depuis n'est plus proposé au choix : sa version passée ne servirait à personne.
        pages = [page for page in pages if page["url"] in courants]
        ids = {page["url"]: courants[page["url"]] for page in pages}
    index = []
    for page in pages:
        programme = construire(page, ids[page["url"]], offerts, types.get(identifiant(page["url"])), corrections,
                               version)
        (sortie / f"{programme['id']}.json").write_text(
            json.dumps(programme, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        index.append(entree_index(programme))
    index.sort(key=lambda p: (p["type"] or "", p["titre"]))
    (sortie / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    sans_groupe = sum(1 for p in index if p["nombre_groupes"] == 0)
    a_relire = sum(p["blocs_a_relire"] for p in index)
    print(f"{len(index)} programmes ({sans_groupe} sans groupe publié, {a_relire} blocs à relire) -> {sortie}")


if __name__ == "__main__":
    main()
