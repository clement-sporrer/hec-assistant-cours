"""Total de crédits lu dans l'encadré des caractéristiques d'une page de programme (scripts/structurer_hec_ca.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from structurer_hec_ca import credits_du_programme  # noqa: E402


class TotalDeCredits(unittest.TestCase):
    def test_lit_le_total_de_l_encadre(self):
        segments = [(None, "Caractéristiques"), (None, "du programme"), (None, "2ᵉ cycle"), (None, "45 crédits")]
        self.assertEqual(credits_du_programme(segments), 45.0)

    def test_ignore_un_bloc_plus_loin_dans_la_page(self):
        segments = [(None, "Caractéristiques"), (None, "du programme")] + [(None, "x")] * 10 + [
            ("h2", "6 cours obligatoires (18 crédits)"), (None, "18 crédits")]
        self.assertIsNone(credits_du_programme(segments))

    def test_reste_null_sans_encadre(self):
        self.assertIsNone(credits_du_programme([(None, "45 crédits")]))


if __name__ == "__main__":
    unittest.main()
