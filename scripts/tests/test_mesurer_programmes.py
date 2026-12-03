import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "mesures"))

from mesurer_programmes import mesurer  # noqa: E402


def groupe(code: str, session: str, statut: str = "ouvert", restantes: int = 10, debut: str = "08:30") -> dict:
    return {
        "cours_id": f"C_{code}",
        "session_id": session,
        "statut": statut,
        "places": {"capacite": 40, "restantes": restantes, "est_liste_attente": statut == "liste_attente"},
        "est_complet": statut == "liste_attente",
        "seances": [{"jour_iso": 1, "debut": debut, "fin": "21:45"}],
    }


def programme(groupes: list, codes: list, equivalences: list | None = None) -> dict:
    bloc = {"nature": "obligatoire_programme", "nature_source": "titre", "codes": codes}
    return {
        "id": "test",
        "titre": "Programme test",
        "type": "maitrise",
        "parcours": [{"nom": None, "blocs": [bloc]}],
        "equivalences": equivalences or [],
        "groupes": groupes,
    }


class MesurerProgrammes(unittest.TestCase):
    def test_un_obligatoire_offert_une_seule_session_est_une_fenetre_unique(self):
        mesure = mesurer(programme([groupe("10001", "H2027"), groupe("10002", "A2026"), groupe("10002", "H2027")], ["10001", "10002"]))
        self.assertEqual(mesure["fenetre_unique"], ["10001"])

    def test_la_version_anglaise_compte_pour_le_meme_obligatoire(self):
        mesure = mesurer(
            programme([groupe("10001", "A2026"), groupe("10001A", "H2027")], ["10001", "10001A"], [["10001", "10001A"]])
        )
        self.assertEqual(mesure["obligatoires"], 1)
        self.assertEqual(mesure["fenetre_unique"], [])

    def test_un_cours_dont_tous_les_groupes_sont_en_liste_d_attente_est_sature(self):
        groupes = [groupe("10001", "A2026", "liste_attente", restantes=5), groupe("10001", "A2026", restantes=1)]
        self.assertEqual(mesurer(programme(groupes, ["10001"]))["satures"], ["10001"])

    def test_un_groupe_avec_des_places_leve_la_saturation(self):
        groupes = [groupe("10001", "A2026", "liste_attente", restantes=5), groupe("10001", "A2026", restantes=20)]
        self.assertEqual(mesurer(programme(groupes, ["10001"]))["satures"], [])

    def test_un_obligatoire_sans_groupe_est_non_offert(self):
        self.assertEqual(mesurer(programme([], ["10001"]))["non_offerts"], ["10001"])

    def test_une_seule_session_du_soir_parmi_plusieurs(self):
        groupes = [groupe("10001", "A2026", debut="18:45"), groupe("10001", "H2027")]
        self.assertEqual(mesurer(programme(groupes, ["10001"]))["soir_unique"], ["10001"])


if __name__ == "__main__":
    unittest.main()
