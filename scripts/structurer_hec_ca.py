"""Structure les pages de programmes lues sur hec.ca (data/raw/hec-ca/programmes.jsonl) en blocs de cours.

Usage : python3 scripts/structurer_hec_ca.py data/raw/hec-ca data/clean/programmes-hec.json

Sur une page de programme, le contenu suit l'ordre des titres :
h2 cheminement (« Mémoire »), h3 bloc (« 6 cours obligatoires (18 crédits) »), h4 sous-bloc (« 5 cours de spécialisation »),
puis pour chaque cours un h2 portant son code (« MARK 60105 ») suivi de sa fiche (matière, crédits, remarques).
Un code dans plusieurs blocs reste listé dans chacun. Rien n'est complété : un champ absent reste null.
"""

import json
import re
import sys
from pathlib import Path

CODE = re.compile(r"^[A-Z]{2,5} \d{5}A?$")
CREDITS = re.compile(r"(\d+(?:[.,]\d+)?)\s*(?:à\s*(\d+(?:[.,]\d+)?)\s*)?crédits?", re.IGNORECASE)
LIBELLES_FICHE = {"Matière", "Programme", "Lieu", "Mode d'enseignement", "Crédits", "Thèmes couverts"}
FIN_COURS = "Voir la page web du cours"
REMARQUES = "Remarques importantes"


def nombre(texte):
    return float(texte.replace(",", ".")) if texte else None


def credits_du_titre(titre):
    trouve = CREDITS.search(titre or "")
    if not trouve:
        return None, None
    minimum = nombre(trouve[1])
    return minimum, nombre(trouve[2]) if trouve[2] else minimum


def lire_cours(segments, debut):
    """Lit la fiche d'un cours à partir de son h2 ; renvoie la fiche et l'indice où elle s'arrête."""
    code = segments[debut][1]
    textes = []
    i = debut + 1
    while i < len(segments) and segments[i][1] != FIN_COURS and not (segments[i][0] in {"h2", "h3", "h4"}):
        textes.append(segments[i][1])
        i += 1
    credits = None
    if "Crédits" in textes:
        k = textes.index("Crédits")
        credits = nombre(textes[k + 1]) if k + 1 < len(textes) and re.match(r"^\d", textes[k + 1]) else None
    remarques = []
    if REMARQUES in textes:
        remarques = textes[textes.index(REMARQUES) + 1 :]
    return {"code": code, "titre": textes[0] if textes else None, "credits": credits, "remarques": remarques}, i


def structurer(page):
    segments = page["segments"]
    cheminement = bloc = sous_bloc = None
    cours = []
    i = 0
    while i < len(segments):
        balise, texte = segments[i]
        if balise == "h2" and CODE.match(texte):
            fiche, i = lire_cours(segments, i)
            minimum, maximum = credits_du_titre(bloc)
            cours.append({**fiche, "cheminement": cheminement, "bloc": bloc, "bloc_credits_min": minimum,
                          "bloc_credits_max": maximum, "sous_bloc": sous_bloc})
            continue
        if balise == "h2":
            cheminement, bloc, sous_bloc = texte, None, None
        elif balise == "h3":
            bloc, sous_bloc = texte, None
        elif balise == "h4":
            sous_bloc = texte
        i += 1
    return {"url": page["url"], "titre": page["titre"], "cours": cours}


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    dossier, sortie = Path(sys.argv[1]), Path(sys.argv[2])
    pages = [json.loads(l) for l in (dossier / "programmes.jsonl").read_text(encoding="utf-8").splitlines() if l.strip()]
    programmes = sorted((structurer(p) for p in pages), key=lambda p: p["url"])
    sortie.write_text(json.dumps(programmes, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    avec_cours = sum(1 for p in programmes if p["cours"])
    print(f"{len(programmes)} programmes, {avec_cours} avec une liste de cours -> {sortie}")


if __name__ == "__main__":
    main()
