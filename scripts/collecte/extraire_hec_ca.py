"""Lit les fiches de cours et les pages de programmes publiques de hec.ca, listées par son plan du site.

Usage : python3 scripts/collecte/extraire_hec_ca.py data/raw/hec-ca

Écrit dans le dossier donné :
- cours.jsonl : une fiche par cours (code, titre, matière, programmes, lieu, mode, crédits, description, thèmes, remarques) ;
- programmes.jsonl : une page par programme, réduite à la suite ordonnée de ses titres et de ses textes.
Une requête par seconde au plus ; une page déjà lue (présente dans le fichier) n'est pas relue.
"""

import html
import json
import re
import sys
import time
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

PLANS_DU_SITE = ["https://www.hec.ca/sitemap-https.xml", "https://www.hec.ca/hec-sitemap/sitemap.xml"]
COURS = re.compile(r"^https://www\.hec\.ca/cours/[a-z]+-\d{5}")
PROGRAMME = re.compile(
    r"^https://www\.hec\.ca/programmes/(maitrises|dess|microprogrammes-(?:1er|2e|3e)-cycle|certificats|phd|mba|baccalaureats?)/[^/]+/?$"
)
# Programmes publiés à la racine de leur type plutôt que sous une page de liste.
PROGRAMMES_RACINE = ["https://www.hec.ca/programmes/mba"]
DELAI_S = 1.0
AGENT = "Mozilla/5.0 (assistant de choix de cours, projet TECH60711)"
LIBELLES = ["Matière", "Programme", "Lieu", "Mode d'enseignement", "Crédits"]
SECTIONS = ["Description", "Thèmes couverts", "Remarques importantes"]
FIN_FICHE = "Partager ce cours"
BALISES_TITRE = {"h1", "h2", "h3", "h4", "h5", "summary"}
BALISES_IGNOREES = {"script", "style", "svg", "noscript"}


class Segments(HTMLParser):
    """Textes de <main> dans l'ordre, chacun avec la balise de titre qui le contient (ou None)."""

    def __init__(self):
        super().__init__()
        self.profondeur_main = 0
        self.ignore = 0
        self.titres = []
        self.segments = []

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.profondeur_main += 1
        if tag in BALISES_IGNOREES:
            self.ignore += 1
        if tag in BALISES_TITRE:
            self.titres.append(tag)

    def handle_endtag(self, tag):
        if tag == "main":
            self.profondeur_main -= 1
        if tag in BALISES_IGNOREES and self.ignore:
            self.ignore -= 1
        if tag in BALISES_TITRE and self.titres:
            self.titres.pop()

    def handle_data(self, data):
        texte = re.sub(r"\s+", " ", html.unescape(data)).strip()
        if self.profondeur_main and not self.ignore and texte:
            self.segments.append((self.titres[-1] if self.titres else None, texte))


def lire(url):
    requete = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(requete, timeout=30) as reponse:
        return reponse.read().decode("utf-8", errors="replace")


def segments_de(page):
    analyse = Segments()
    analyse.feed(page)
    return analyse.segments


def fiche_cours(url, segments):
    textes = [texte for _, texte in segments]
    fin = textes.index(FIN_FICHE) if FIN_FICHE in textes else len(textes)
    textes = textes[:fin]
    reperes = [i for i, texte in enumerate(textes) if texte in LIBELLES or texte in SECTIONS] + [len(textes)]
    champs = {}
    for debut, suivant in zip(reperes, reperes[1:]):
        champs[textes[debut]] = textes[debut + 1 : suivant]
    premier = reperes[0] if reperes else len(textes)
    return {
        "url": url,
        "code": textes[0] if textes else None,
        "titre": " ".join(textes[1:premier]) or None,
        "matiere": " ".join(champs.get("Matière", [])) or None,
        "programmes": champs.get("Programme", []),
        "lieu": " ".join(champs.get("Lieu", [])) or None,
        "mode": " ".join(champs.get("Mode d'enseignement", [])) or None,
        "credits": " ".join(champs.get("Crédits", [])) or None,
        "description": "\n".join(champs.get("Description", [])) or None,
        "themes": champs.get("Thèmes couverts", []),
        "remarques": champs.get("Remarques importantes", []),
    }


def page_programme(url, segments):
    titre = next((texte for balise, texte in segments if balise == "h1"), None)
    return {"url": url, "titre": titre, "segments": [[balise, texte] for balise, texte in segments]}


def deja_lues(fichier):
    if not fichier.exists():
        return set()
    return {json.loads(ligne)["url"] for ligne in fichier.read_text(encoding="utf-8").splitlines() if ligne.strip()}


def extraire(urls, fichier, construire):
    lues = deja_lues(fichier)
    erreurs = []
    with open(fichier, "a", encoding="utf-8") as sortie:
        for url in urls:
            if url in lues:
                continue
            time.sleep(DELAI_S)
            try:
                fiche = construire(url, segments_de(lire(url)))
            except Exception as erreur:  # noqa: BLE001 : une page en échec est notée, les autres continuent
                erreurs.append(f"{url} : {erreur}")
                continue
            sortie.write(json.dumps(fiche, ensure_ascii=False) + "\n")
            sortie.flush()
    return erreurs


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    dossier = Path(sys.argv[1])
    dossier.mkdir(parents=True, exist_ok=True)
    urls = []
    for plan in PLANS_DU_SITE:
        urls += [html.unescape(url) for url in re.findall(r"<loc>([^<]+)</loc>", lire(plan))]
    cours = sorted({url for url in urls if COURS.match(url)})
    programmes = sorted({url for url in urls if PROGRAMME.match(url)} | set(PROGRAMMES_RACINE))
    print(f"{len(cours)} fiches de cours, {len(programmes)} programmes")
    erreurs = extraire(programmes, dossier / "programmes.jsonl", page_programme)
    erreurs += extraire(cours, dossier / "cours.jsonl", fiche_cours)
    (dossier / "erreurs.txt").write_text("\n".join(erreurs) + "\n", encoding="utf-8")
    print(f"Terminé, {len(erreurs)} pages en échec (erreurs.txt)")


if __name__ == "__main__":
    main()
