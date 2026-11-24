"""Descriptions de cours indexées par numéro (scripts/collecte/construire_descriptions.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from construire_descriptions import descriptions  # noqa: E402


def fiche(code, description, url="https://exemple.test/cours"):
    return {"code": code, "description": description, "url": url}


class Descriptions(unittest.TestCase):
    def test_indexe_par_numero_avec_suffixe_anglais(self):
        resultat = descriptions([fiche("TECH 60701", "Bases de données."), fiche("TECH 60701A", "Databases.")])
        self.assertEqual(sorted(resultat), ["60701", "60701A"])

    def test_garde_le_titre_pour_l_index_des_interets(self):
        resultat = descriptions([{**fiche("TECH 60701", "Bases."), "titre": " Technologies de l'IA "}])
        self.assertEqual(resultat["60701"]["titre"], "Technologies de l'IA")

    def test_omet_les_cours_sans_description(self):
        resultat = descriptions([fiche("ATEL 56104", None), fiche("ATEL 56105", "  ")])
        self.assertEqual(resultat, {})

    def test_refuse_un_numero_en_double(self):
        with self.assertRaises(ValueError):
            descriptions([fiche("TECH 60701", "Un."), fiche("MATH 60701", "Deux.")])


if __name__ == "__main__":
    unittest.main()
