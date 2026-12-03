import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "mesures"))

from mesurer_remplissage import mesurer  # noqa: E402


def groupe(statut: str, capacite: int, restantes: int, est_mesurable: bool = True) -> dict:
    est_complet = statut == "liste_attente"
    return {
        "statut": statut,
        "places": {"capacite": capacite, "restantes": restantes},
        "est_complet": est_complet,
        "est_mesurable": est_mesurable and not est_complet,
    }


class MesurerRemplissage(unittest.TestCase):
    def test_une_liste_d_attente_n_est_pas_un_groupe_vide(self):
        mesure = mesurer([groupe("liste_attente", 5, 5), groupe("ouvert", 40, 4)])
        self.assertEqual(mesure["en_liste_attente"], 1)
        self.assertEqual(mesure["mesures"], 1)
        self.assertEqual(mesure["sous_seuil"][0.5], 0)

    def test_ecarte_les_groupes_sans_inscrit_et_les_capacites_sans_plafond(self):
        mesure = mesurer([groupe("ouvert", 40, 40), groupe("ouvert", 999, 950, est_mesurable=False), groupe("ouvert", 40, 30)])
        self.assertEqual(mesure["sans_inscrit"], 1)
        self.assertEqual(mesure["mesures"], 1)
        self.assertEqual(mesure["sous_seuil"][0.5], 1)


if __name__ == "__main__":
    unittest.main()
