"""Lit les pages « Structure du programme » de hec.ca telles qu'archivées par la Wayback Machine (archive.org).

Usage : python3 scripts/collecte/extraire_archive_hec_ca.py 2025-2026 data/raw/hec-ca-2025-2026

hec.ca ne publie que la version courante des programmes. La version d'une année universitaire passée se lit dans
l'archive : pour chaque page de structure, la dernière capture prise de mai à décembre de la première année, quand
la version est en vigueur. Une capture de janvier à avril n'est pas lue : HEC peut déjà y publier l'année suivante,
et une structure d'une autre année présentée comme celle de l'admission serait pire que l'avertissement.
L'ancienne mise en page range chaque cheminement dans un bloc (« dd105898-promem ») nommé par son menu, chaque bloc
de cours sous un h2 et un h3, chaque cours dans une ligne (code, titre).

Écrit structures.jsonl : une page par ligne, réduite à la suite de ses événements (menu, cheminement, titres, cours,
textes), avec l'adresse de la capture. Une requête par seconde au plus ; une page déjà lue n'est pas relue.
"""

import http.client
import json
import re
import sys
import time
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

from extraire_hec_ca import AGENT, DELAI_S, deja_lues

INDEX_ARCHIVE = (
    "https://web.archive.org/cdx/search/cdx?url=hec.ca/programmes/&matchType=prefix&from={debut}&to={fin}"
    "&output=json&fl=timestamp,original&filter=statuscode:200&filter=original:.*/structure/.*&limit=20000"
)
# Capture brute, sans la barre de navigation ajoutée par l'archive.
CAPTURE = "https://web.archive.org/web/{horodatage}id_/{url}/index.html"
ANNEE = re.compile(r"^(\d{4})-(\d{4})$")
# Captures lues : de mai à décembre de la première année de la version.
MOIS_DEBUT, MOIS_FIN = "05", "12"
BALISES_TITRE = ("title", "h1", "h2", "h3", "h4")
BLOC_CHEMINEMENT = re.compile(r"^dd\d+-(.+)$")
DOCUMENT = re.compile(r"\.(pdf|docx?|xlsx?)$", re.IGNORECASE)
DELAI_INDEX_S = 170
ESSAIS_INDEX = 3


def lire(url, delai=30):
    requete = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(requete, timeout=delai) as reponse:
        return reponse.read().decode("utf-8", errors="replace")


def adresse_de_la_page(original):
    """Adresse d'une page de structure sans paramètres, sans « index.html » ni barre finale, en https."""
    return original.split("?")[0].replace("http://", "https://").removesuffix("index.html").rstrip("/")


def dernieres_captures(lignes):
    """[horodatage, adresse] -> la capture la plus récente de chaque page."""
    captures = {}
    for horodatage, original in lignes:
        page = adresse_de_la_page(original)
        # Un document joint (« profils.pdf ») n'est pas une page de structure.
        if DOCUMENT.search(page):
            continue
        if horodatage > captures.get(page, ""):
            captures[page] = horodatage
    return captures


def index_de_l_annee(annee):
    debut, _ = ANNEE.match(annee).groups()
    url = INDEX_ARCHIVE.format(debut=f"{debut}{MOIS_DEBUT}", fin=f"{debut}{MOIS_FIN}")
    for essai in range(ESSAIS_INDEX):
        try:
            return json.loads(lire(url, DELAI_INDEX_S))[1:]
        except (OSError, ValueError) as erreur:
            if essai == ESSAIS_INDEX - 1:
                sys.exit(f"Index de l'archive illisible ({url}) : {erreur}")
            time.sleep(DELAI_S * 5)
    return []


class Evenements(HTMLParser):
    """Suite ordonnée de ce qui compte : le titre de la page, puis dans <main> les menus de cheminement, les blocs,
    les titres h1 à h4, les cours et les textes.

    Un titre peut en contenir un autre (« <h3>Cours à option – 12 crédits<br><h4>Marketing</h4></h3> ») : le titre
    englobant est émis dès que le titre intérieur s'ouvre, avec le texte lu jusque-là (vide pour « <h3><h4>… »)."""

    def __init__(self):
        super().__init__()
        self.evenements = []
        self.dans_main = 0
        self.ignore = 0
        self.pile_div = []
        # Titres ouverts, du plus englobant au plus intérieur : [balise, déjà émis].
        self.titres = []
        self.option = None
        self.colonne = None
        self.cache = 0
        self.code = None
        self.tampon = []

    def handle_starttag(self, tag, attrs):
        attributs = dict(attrs)
        classes = (attributs.get("class") or "").split()
        if tag == "main":
            self.dans_main += 1
        if tag in ("script", "style", "noscript", "svg"):
            self.ignore += 1
        if tag == "span" and "hidden" in classes:
            self.cache += 1
        if tag == "li" and attributs.get("value"):
            self.option, self.tampon = attributs["value"], []
        if tag in BALISES_TITRE:
            if self.titres and not self.titres[-1][1]:
                self.evenements.append([self.titres[-1][0], self.texte_lu()])
                self.titres[-1][1] = True
            self.titres.append([tag, False])
            self.tampon = []
        if tag == "div":
            cheminement = BLOC_CHEMINEMENT.match(attributs.get("id") or "")
            est_bloc = "ddDisplayBlk" in classes and cheminement is not None
            if est_bloc:
                self.evenements.append(["cheminement", cheminement[1]])
            colonne = next((c for c in ("CoursCol1", "CoursCol2") if c in classes), None)
            if colonne:
                self.colonne, self.tampon = colonne, []
            self.pile_div.append(est_bloc)

    def handle_endtag(self, tag):
        if tag == "main":
            self.dans_main -= 1
        if tag in ("script", "style", "noscript", "svg") and self.ignore:
            self.ignore -= 1
        if tag == "span" and self.cache:
            self.cache -= 1
        if tag == "li" and self.option:
            self.evenements.append(["option", self.option, self.texte_lu()])
            self.option = None
        if self.titres and self.titres[-1][0] == tag:
            _, est_emis = self.titres.pop()
            texte = self.texte_lu()
            if not est_emis:
                self.evenements.append([tag, texte])
        if tag == "div" and self.pile_div:
            if self.colonne == "CoursCol1":
                self.code = self.texte_lu()
            elif self.colonne == "CoursCol2" and self.code:
                self.evenements.append(["cours", self.code, self.texte_lu()])
                self.code = None
            self.colonne = None
            if self.pile_div.pop():
                self.evenements.append(["fin_cheminement"])

    def handle_data(self, data):
        est_titre_de_page = bool(self.titres) and self.titres[-1][0] == "title"
        if (not self.dans_main and not est_titre_de_page) or self.ignore or self.cache:
            return
        texte = re.sub(r"\s+", " ", data).strip()
        if not texte:
            return
        if self.option or self.titres or self.colonne:
            self.tampon.append(texte)
        else:
            self.evenements.append(["texte", texte])

    def texte_lu(self):
        texte = re.sub(r"\s+", " ", " ".join(self.tampon)).strip()
        self.tampon = []
        return texte


def evenements_de(page_html):
    analyse = Evenements()
    analyse.feed(page_html)
    return analyse.evenements


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    annee, dossier = sys.argv[1], Path(sys.argv[2])
    if not ANNEE.match(annee):
        sys.exit(f"Année universitaire attendue sous la forme 2025-2026, reçu {annee!r}")
    dossier.mkdir(parents=True, exist_ok=True)
    fichier = dossier / "structures.jsonl"
    lues = deja_lues(fichier)
    captures = dernieres_captures(index_de_l_annee(annee))
    erreurs = []
    with open(fichier, "a", encoding="utf-8") as sortie:
        for page, horodatage in sorted(captures.items()):
            if page in lues:
                continue
            time.sleep(DELAI_S)
            capture = CAPTURE.format(horodatage=horodatage, url=page)
            try:
                evenements = evenements_de(lire(capture))
            except (OSError, http.client.HTTPException) as erreur:
                erreurs.append(f"{capture} : {erreur}")
                continue
            ligne = {"url": page, "capture": capture, "capturee_le": horodatage[:8], "evenements": evenements}
            sortie.write(json.dumps(ligne, ensure_ascii=False) + "\n")
            sortie.flush()
    (dossier / "erreurs.txt").write_text("\n".join(erreurs) + "\n", encoding="utf-8")
    print(f"{len(captures)} pages de structure archivées, {len(erreurs)} en échec (erreurs.txt)")


if __name__ == "__main__":
    main()
