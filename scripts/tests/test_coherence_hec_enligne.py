"""Deux vues de HEC en ligne doivent dire la même chose : le résumé d'un groupe et la liste de ses séances datées."""

import json
import re
import unittest
from pathlib import Path

BRUT = Path(__file__).resolve().parents[2] / "data" / "raw" / "hec-enligne" / "complet" / "cours.jsonl"
JOURS = {"Lundi": 1, "Mardi": 2, "Mercredi": 3, "Jeudi": 4, "Vendredi": 5, "Samedi": 6, "Dimanche": 7}
CRENEAU_RESUME = re.compile(rf"({'|'.join(JOURS)})\n(\d{{2}}:\d{{2}}) à (\d{{2}}:\d{{2}})")
HEURES = re.compile(r"(\d{2}:\d{2}) à (\d{2}:\d{2})")


def creneaux_des_seances(groupe: dict) -> set:
    creneaux = set()
    for seance in groupe.get("seances") or []:
        heures = HEURES.search(seance[2] or "") if len(seance) > 2 else None
        if heures and seance[1] in JOURS:
            creneaux.add((seance[1], heures.group(1), heures.group(2)))
    return creneaux


@unittest.skipUnless(BRUT.exists(), "extraction brute absente")
class CoherenceHecEnLigne(unittest.TestCase):
    def test_le_resume_d_un_groupe_figure_dans_ses_seances(self):
        ecarts = []
        compares = 0
        with BRUT.open(encoding="utf-8") as fichier:
            for ligne in fichier:
                cours = json.loads(ligne)
                for session, groupes in cours["sessions"].items():
                    for groupe in groupes:
                        resume = set(CRENEAU_RESUME.findall(groupe.get("horaire") or ""))
                        seances = creneaux_des_seances(groupe)
                        if not resume or not seances:
                            continue
                        compares += 1
                        if not resume <= seances:
                            ecarts.append((cours["code"], session, groupe["groupe"]))
        self.assertGreater(compares, 2000)
        self.assertEqual(ecarts, [])


if __name__ == "__main__":
    unittest.main()
