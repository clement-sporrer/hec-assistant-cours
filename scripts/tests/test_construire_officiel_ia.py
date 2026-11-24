"""Conversion des exigences officielles de hec.ca en règles de la direction (scripts/collecte/construire_officiel_ia.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from construire_officiel_ia import exigences_et_variantes  # noqa: E402

CONNUS = {"60105", "60600", "60602", "60619", "70630", "99999"}


def regles(remarque, cours="MATH 99999"):
    fiches = {cours: {"code": cours, "remarques": [remarque], "url_programme": "https://www.hec.ca/x"}}
    return exigences_et_variantes(fiches, CONNUS)[1]


class ExigencesOfficielles(unittest.TestCase):
    def test_ou_donne_des_alternatives(self):
        exigence = regles("Préalable(s) : MATH 60600(A) ou MATH 60602 ou MATH 60619")[0]
        self.assertEqual(exigence["regles"], [
            {"cours": "99999", "type": "prealable", "requis": "60600", "alternatives": ["60602", "60619"]}])

    def test_et_donne_des_regles_separees(self):
        exigence = regles("Préalable(s) : MATH 60600(A) et MATH 60602")[0]
        self.assertEqual([r["requis"] for r in exigence["regles"]], ["60600", "60602"])

    def test_marque_co_donne_un_concomitant(self):
        exigence = regles("Préalable(s) : MATH 60600(A) (Co)")[0]
        self.assertEqual(exigence["regles"][0]["type"], "concomitant")

    def test_etiquette_concomitant_donne_un_concomitant(self):
        exigence = regles("Concomitant(s) : MATH 60600 ou MATH 60602")[0]
        self.assertEqual(exigence["regles"][0]["type"], "concomitant")
        self.assertEqual(exigence["regles"][0]["alternatives"], ["60602"])

    def test_liste_ambigue_reste_non_convertie(self):
        exigence = regles("Préalable(s) : MATH 60600(A), MATH 60603(A), MATH 60629(A)", "MATH 70630")[0]
        self.assertEqual(exigence["regles"], [])
        self.assertIn("l'un d'eux", exigence["raison"])

    def test_code_hors_catalogue_est_signale(self):
        exigence = regles("Préalable(s) : TECH 10701(A)")[0]
        self.assertIn("10701", exigence["raison"])


if __name__ == "__main__":
    unittest.main()
