"""Total de crédits lu dans l'encadré des caractéristiques d'une page de programme (scripts/collecte/structurer_hec_ca.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from structurer_hec_ca import credits_du_programme  # noqa: E402


INFOBULLE = "Le crédit est une unité qui permet d'attribuer une valeur numérique à la charge de travail."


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
