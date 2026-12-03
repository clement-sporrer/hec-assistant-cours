"""Total de crédits lu dans l'encadré des caractéristiques d'une page de programme (scripts/collecte/structurer_hec_ca.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from structurer_hec_ca import credits_du_programme, titre_de_la_page  # noqa: E402


INFOBULLE = "Le crédit est une unité qui permet d'attribuer une valeur numérique à la charge de travail."


class TitreDuProgramme(unittest.TestCase):
    def test_l_exposant_du_cycle_est_recolle(self):
        segments = [["h1", "Microprogramme en stratégie (2"], ["h1", "e"], ["h1", "cycle)"], [None, "Présentation"]]
        self.assertEqual(titre_de_la_page(segments, "Microprogramme en stratégie (2"),
                         "Microprogramme en stratégie (2e cycle)")

    def test_un_titre_d_un_seul_morceau_reste_intact(self):
        self.assertEqual(titre_de_la_page([["h1", "MBA"]], "MBA"), "MBA")


class TotalDeCredits(unittest.TestCase):
    def test_lit_le_total_a_cote_de_l_infobulle(self):
        segments = [(None, "Caractéristiques"), (None, "2ᵉ cycle"), (None, "45 crédits"),
                    (None, "Show/hide tooltip content"), (None, INFOBULLE)]
        self.assertEqual(credits_du_programme(segments), 45.0)

    def test_lit_le_total_sans_titre_d_encadre(self):
        segments = [(None, "MBA"), (None, "54 crédits"), (None, INFOBULLE)]
        self.assertEqual(credits_du_programme(segments), 54.0)

    def test_lit_l_encadre_meme_sans_infobulle(self):
        segments = [(None, "Caractéristiques"), (None, "du programme"), (None, "30 crédits")]
        self.assertEqual(credits_du_programme(segments), 30.0)

    def test_ignore_les_credits_d_un_bloc(self):
        segments = [("h2", "6 cours obligatoires (18 crédits)"), (None, "18 crédits")]
        self.assertIsNone(credits_du_programme(segments))


if __name__ == "__main__":
    unittest.main()
