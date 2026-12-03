"""Places d'un groupe lues une fois à la collecte (scripts/collecte/structurer_hec_enligne_complet.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from structurer_hec_enligne_complet import lire_groupe  # noqa: E402


def groupe(statut: str, places: str | None) -> dict:
    return lire_groupe({"groupe": "A01 - 1234", "statut": statut, "places": places, "horaire": "Mardi 15:30 à 18:30"})


class PlacesDuGroupe(unittest.TestCase):
    def test_une_liste_d_attente_est_complete_et_non_mesurable(self):
        lu = groupe("Liste attente", "5 de 5 (liste d'attente)")
        self.assertTrue(lu["est_complet"])
        self.assertFalse(lu["est_mesurable"])

    def test_une_classe_ouverte_de_taille_ordinaire_est_mesurable(self):
        lu = groupe("Ouverte", "4 de 40")
        self.assertFalse(lu["est_complet"])
        self.assertTrue(lu["est_mesurable"])

    def test_capacite_individuelle_ou_sans_plafond_non_mesurable(self):
        self.assertFalse(groupe("Ouverte", "1 de 2")["est_mesurable"])
        self.assertFalse(groupe("Ouverte", "950 de 999")["est_mesurable"])
        self.assertFalse(groupe("Ouverte", None)["est_mesurable"])


if __name__ == "__main__":
    unittest.main()
