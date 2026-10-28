"""Lit chaque onglet d'un XLSX en liste de dictionnaires {en-tête: valeur}. Cellule vide = None."""

import re
import zipfile
import xml.etree.ElementTree as ET

NS_MAIN = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
NS_REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def _texte_cellule(cellule, chaines_partagees):
    if cellule.find(NS_MAIN + "is") is not None:
        return "".join(t.text or "" for t in cellule.iter(NS_MAIN + "t"))
    valeur = cellule.find(NS_MAIN + "v")
    if valeur is None:
        return ""
    if cellule.get("t") == "s":
        return chaines_partagees[int(valeur.text)]
    return valeur.text or ""


def _chaines_partagees(archive):
    if "xl/sharedStrings.xml" not in archive.namelist():
        return []
    racine = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    return ["".join(t.text or "" for t in si.iter(NS_MAIN + "t")) for si in racine.findall(NS_MAIN + "si")]


def _lignes_onglet(archive, cible, chaines):
    lignes = []
    for ligne in ET.fromstring(archive.read(cible)).find(NS_MAIN + "sheetData").findall(NS_MAIN + "row"):
        cellules = {}
        for c in ligne.findall(NS_MAIN + "c"):
            colonne = re.match(r"[A-Z]+", c.get("r")).group()
            cellules[colonne] = _texte_cellule(c, chaines)
        lignes.append(cellules)
    return lignes


def lire_classeur(chemin):
    with zipfile.ZipFile(chemin) as archive:
        chaines = _chaines_partagees(archive)
        liens = {r.get("Id"): r.get("Target") for r in ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))}
        onglets = {}
        for onglet in ET.fromstring(archive.read("xl/workbook.xml")).find(NS_MAIN + "sheets"):
            cible = liens[onglet.get(NS_REL + "id")].lstrip("/")
            cible = cible if cible.startswith("xl/") else "xl/" + cible
            lignes = _lignes_onglet(archive, cible, chaines)
            if not lignes:
                onglets[onglet.get("name")] = []
                continue
            entete = lignes[0]
            onglets[onglet.get("name")] = [
                {entete[k]: (ligne.get(k) or None) for k in entete} for ligne in lignes[1:] if any(ligne.values())
            ]
        return onglets
