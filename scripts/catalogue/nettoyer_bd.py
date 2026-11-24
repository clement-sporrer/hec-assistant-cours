"""Produit le classeur de travail lisible à partir de l'export relationnel brut (33 onglets).

Usage : python3 scripts/catalogue/nettoyer_bd.py data/raw/BD_projet_intelligence_affaires.xlsx data/clean/BD_cours_MSc_IA.xlsx

Le classeur produit garde seulement ce qui sert à recommander des cours pour la version la plus récente du programme,
une ligne par fait, en-têtes en français. Il devient la source que l'équipe édite ; l'export brut reste l'archive.
"""

import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

from classeur.ecriture import ecrire_classeur
from classeur.lecture import lire_classeur

MINUTES_PAR_JOUR = 1440
JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]
CATEGORIES = {
    "specialization_required": "obligatoire_specialisation",
    "program_required": "obligatoire_programme",
    "specialization_elective": "option_specialisation",
    "advanced": "avance",
    "free_choice": "au_choix",
    "preparation": "preparation",
    "research_activities": "activite_recherche",
}
TYPES = {"course": "cours", "thesis": "memoire", "supervised_project": "projet_supervise", "research_activity": "activite_recherche"}
CHEMINEMENTS = {None: "tous", "THESIS": "memoire", "PROJECT": "projet"}
SAISONS_ENTREE = {"fall": "automne", "winter": "hiver"}
GRAVITES = {"blocking": "bloquant", "review": "à vérifier", "information": "information"}
PORTEE_MEMOIRE_SEULEMENT = "thesis_a2025_plus_or_legacy"
ORDRE_SESSIONS = {"H": 0, "E": 1, "A": 2}
# Variantes linguistiques absentes de l'export brut, confirmées par l'équipe (code anglais -> code français).
# 70630A Responsible AI est la version anglaise de 70630 IA responsable (confirmé le 29 oct. 2026).
VARIANTES_CONFIRMEES = {"70630A": "70630"}



def heure(fraction):
    if fraction is None:
        return None
    minutes = round(float(fraction) * MINUTES_PAR_JOUR)
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def nombre(valeur):
    if valeur is None:
        return None
    n = float(valeur)
    return int(n) if n.is_integer() else n


def cle_session(session):
    return (int(session[1:]), ORDRE_SESSIONS[session[0]])


def onglet_cours(bd, vid, codes):
    titres = {v["course_id"]: v["title"] for v in bd["course_versions"] if v["program_version_id"] == vid}
    langues = {v["course_id"]: v["language"] for v in bd["course_versions"] if v["program_version_id"] == vid}
    variante_de = {
        r["related_course_id"]: codes[r["course_id"]]
        for r in bd["course_relations"]
        if r["relation_type"] == "language_variant" and r["course_id"] in codes and r["related_course_id"] in codes
    }
    id_du_code = {code: course_id for course_id, code in codes.items()}
    for variante, original in VARIANTES_CONFIRMEES.items():
        if variante in id_du_code and original in id_du_code:
            variante_de.setdefault(id_du_code[variante], original)
    cours = {c["course_id"]: c for c in bd["courses"]}
    lignes = []
    for pc in bd["program_courses"]:
        if pc["program_version_id"] != vid:
            continue
        c = cours[pc["course_id"]]
        cheminement = "memoire" if pc["track_scope"] == PORTEE_MEMOIRE_SEULEMENT else CHEMINEMENTS[pc["track_id"]]
        lignes.append([
            c["code"], titres.get(c["course_id"]) or c["latest_observed_title"], langues.get(c["course_id"]),
            variante_de.get(c["course_id"]), TYPES[c["item_type"]], CATEGORIES[pc["category"]], cheminement,
            pc["subject_area"], nombre(c["credits"]), pc["excluded_from_cohort"], pc["eligibility_note"],
        ])
    lignes.sort(key=lambda l: (l[5], l[0]))
    entetes = ["code", "titre", "langue", "variante_de", "type", "categorie", "cheminement", "domaine", "credits",
               "retire_a_partir_de", "remarque"]
    return ("Cours", entetes, lignes)


def onglet_horaires(bd, codes):
    offres = {o["offering_id"]: o for o in bd["course_offerings"] if o["course_id"] in codes}
    lignes = []
    for s in bd["class_meetings"]:
        o = offres.get(s["offering_id"])
        if not o:
            continue
        lignes.append([
            o["term_id"], codes[o["course_id"]], o["official_group_code"] or o["provisional_group_number"],
            JOURS[int(s["weekday"]) - 1], heure(s["start_time"]), heure(s["end_time"]),
            "oui" if o["interpretation_status"] == "provisional" else "non",
        ])
    lignes.sort(key=lambda l: (cle_session(l[0]), l[1], l[2], JOURS.index(l[3])))
    return ("Horaires", ["session", "code", "groupe", "jour", "debut", "fin", "groupe_provisoire"], lignes)


def onglet_blocs(bd, vid):
    lignes = [
        [CATEGORIES[b["category"]], CHEMINEMENTS[b["track_id"]], b["name"], nombre(b["min_credits"]), nombre(b["max_credits"])]
        for b in bd["credit_blocks"]
        if b["program_version_id"] == vid
    ]
    return ("Blocs", ["categorie", "cheminement", "intitule", "credits_min", "credits_max"], lignes)


def onglet_parcours(bd, codes):
    options = {}
    for o in bd["path_options"]:
        if o["course_id"] in codes:
            options.setdefault(o["step_id"], []).append(codes[o["course_id"]])
    gabarits = {t["template_id"]: t for t in bd["path_templates"]}
    lignes = []
    vues = set()
    for s in bd["path_steps"]:
        t = gabarits[s["template_id"]]
        for code in options.get(s["step_id"], []):
            ligne = (CHEMINEMENTS[t["track_id"]], SAISONS_ENTREE[t["entry_season"]], int(s["term_order"]), s["relative_term_label"], code)
            if ligne not in vues:
                vues.add(ligne)
                lignes.append(list(ligne))
    return ("Parcours_types", ["cheminement", "entree", "ordre", "trimestre", "code"], lignes)


def onglet_points_ouverts(bd):
    lignes = [
        [GRAVITES[q["severity"]], q["table_name"], q["issue"], q["required_action"]]
        for q in bd["quality_issues"]
        if q["status"] == "open"
    ]
    return ("Points_ouverts", ["gravite", "sujet", "constat", "action"], lignes)


def onglet_lisez_moi(version, nom_source):
    lignes = [
        ["version_programme", version["reference_year"]],
        ["source", f"{nom_source} (export relationnel du 6 oct. 2026, archive non modifiée)"],
        ["regle_generale", "Une ligne par fait. Cellule vide = inconnu, jamais zéro ni faux. Ne pas renommer les en-têtes : le moteur les lit."],
        ["Cours", "Un cours du programme par ligne. variante_de = code de l'autre version linguistique (on ne peut pas suivre les deux)."],
        ["Cours.categorie", "obligatoire_specialisation, obligatoire_programme, option_specialisation, avance, au_choix, preparation, activite_recherche"],
        ["Cours.cheminement", "tous, memoire, projet"],
        ["Cours.type", "cours, memoire, projet_supervise, activite_recherche (seuls les « cours » sont planifiés)"],
        ["Horaires", "Une séance par ligne. Plusieurs lignes avec le même session + code + groupe = un groupe qui se réunit plusieurs fois par semaine."],
        ["Blocs", "Crédits requis par catégorie et cheminement. credits_max sert à fermer un bloc déjà rempli."],
        ["Parcours_types", "Ordre conseillé par le programme (conseil, pas obligation). ordre 1 = premier trimestre."],
        ["regles_du_programme", "Préalables et concomitants ne sont pas ici : la direction les gère en direct dans l'interface /direction."],
        ["Points_ouverts", "Limites connues des données, à lever avec la direction du programme. Non lu par le moteur."],
        ["regenerer", "bun run catalogue relit ce classeur et produit data/clean/catalogue.json pour le moteur."],
    ]
    return ("Lisez-moi", ["rubrique", "contenu"], lignes)


def construire_onglets(bd, nom_source):
    version = max(bd["program_versions"], key=lambda v: v["reference_year"])
    vid = version["program_version_id"]
    codes = {pc["course_id"]: None for pc in bd["program_courses"] if pc["program_version_id"] == vid}
    codes = {c["course_id"]: c["code"] for c in bd["courses"] if c["course_id"] in codes}
    return [
        onglet_lisez_moi(version, nom_source),
        onglet_cours(bd, vid, codes),
        onglet_horaires(bd, codes),
        onglet_blocs(bd, vid),
        onglet_parcours(bd, codes),
        onglet_points_ouverts(bd),
    ]


def main():
    if len(sys.argv) != 3:
        sys.exit("Usage : python3 scripts/catalogue/nettoyer_bd.py <export_brut.xlsx> <classeur_propre.xlsx>")
    entree, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    if not entree.is_file():
        sys.exit(f"Export brut introuvable : {entree}")
    try:
        bd = lire_classeur(entree)
    except (zipfile.BadZipFile, KeyError, ET.ParseError) as erreur:
        sys.exit(f"Lecture de l'export impossible ({entree}) : {erreur}")
    onglets = construire_onglets(bd, entree.name)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    ecrire_classeur(sortie, onglets)
    print(", ".join(f"{nom} : {len(lignes)}" for nom, _, lignes in onglets) + f" -> {sortie}")


if __name__ == "__main__":
    main()
