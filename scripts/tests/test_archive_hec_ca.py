"""Pages de structure archivées : lecture de l'ancienne mise en page (extraire_archive_hec_ca.py, structurer_archive_hec_ca.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from extraire_archive_hec_ca import adresse_de_la_page, dernieres_captures, evenements_de  # noqa: E402
from structurer_archive_hec_ca import structurer  # noqa: E402

PAGE = """<html><head><title>Structure du programme | D.E.S.S. en gestion – test | HEC Montréal</title></head>
<body><main>
<ul class="dropdown-menu"><li value="promem"><a>Mémoire</a></li><li value="prosup"><a>Projet supervisé</a></li></ul>
<div id="dd1-prosup" class="ddDisplayBlk">
  <h2>Cours de la spécialisation – Min. 27 crédits, max. 30 crédits</h2>
  <div><h3>Cours obligatoires – 6 crédits</h3>
    <div class="CoursRow"><div class="CoursCol1">MATH 60600<span class="hidden">was:6-600-09</span></div>
      <div class="CoursCol2"><a>Exploitation de données</a></div></div>
    <div class="CoursRow"><div class="CoursCol1">MATH
      60602</div><div class="CoursCol2"><a>Analyse multidimensionnelle</a></div></div>
  </div>
  <div><h3>Cours à option – Min. 12 crédits, max. 15 crédits<br><h4>Marketing</h4></h3>
    <div class="CoursRow"><div class="CoursCol1">MARK 60151</div><div class="CoursCol2"><a>Analyse de la demande</a></div></div>
  </div>
  <div><h3><h4>Finance</h4></h3>
    <div class="CoursRow"><div class="CoursCol1">FINA 60200A</div><div class="CoursCol2"><a>Corporate Finance</a></div></div>
  </div>
</div>
<div id="dd1-promem" class="ddDisplayBlk">
  <h2>Cours obligatoire du programme</h2><h3>3 crédits</h3>
  <div class="CoursRow"><div class="CoursCol1">GEST 60401</div><div class="CoursCol2"><a>Regards croisés</a></div></div>
</div>
<p>Crédits</p><p>30 Crédits</p>
</main></body></html>"""

FICHES = {"MATH60600": {"titre": "Exploitation de données", "credits": 3.0, "remarques": ["Préalable(s) : MATH 60619"]}}


def page_structuree():
    page = {"url": "https://www.hec.ca/programmes/dess/dess-test/structure", "capture": "https://web.archive.org/x",
            "capturee_le": "20251010", "evenements": evenements_de(PAGE)}
    return structurer(page, FICHES, {})


def blocs(programme):
    return {(c["parcours"], c["code"]): (c["bloc"], c["sous_bloc"], c["bloc_credits_min"], c["bloc_credits_max"])
            for c in programme["cours"]}


class LectureDeLAncienneMiseEnPage(unittest.TestCase):
    def test_titre_total_et_cheminements(self):
        programme = page_structuree()
        self.assertEqual(programme["titre"], "D.E.S.S. en gestion – test")
        self.assertEqual(programme["credits_total"], 30.0)
        self.assertEqual(programme["parcours"], ["Mémoire", "Projet supervisé"])
        self.assertEqual(programme["url"], "https://www.hec.ca/programmes/dess/dess-test")

    def test_le_bloc_est_le_titre_le_plus_precis_qui_annonce_des_credits(self):
        lus = blocs(page_structuree())
        self.assertEqual(lus[("Projet supervisé", "MATH 60600")], ("Cours obligatoires – 6 crédits", None, 6.0, 6.0))

    def test_une_plage_min_max_et_une_famille_en_h4(self):
        lus = blocs(page_structuree())
        option = "Cours à option – Min. 12 crédits, max. 15 crédits"
        self.assertEqual(lus[("Projet supervisé", "MARK 60151")], (option, "Marketing", 12.0, 15.0))

    def test_un_h3_vide_continue_le_bloc_precedent(self):
        lus = blocs(page_structuree())
        self.assertEqual(lus[("Projet supervisé", "FINA 60200A")][:2],
                         ("Cours à option – Min. 12 crédits, max. 15 crédits", "Finance"))

    def test_un_titre_de_credits_seul_complete_le_titre_au_dessus(self):
        lus = blocs(page_structuree())
        self.assertEqual(lus[("Mémoire", "GEST 60401")][0], "Cours obligatoire du programme (3 crédits)")

    def test_code_coupe_et_ancien_numero_cache_sont_normalises(self):
        codes = [c["code"] for c in page_structuree()["cours"]]
        self.assertIn("MATH 60602", codes)
        self.assertNotIn("was:6-600-09", " ".join(codes))

    def test_credits_et_prealables_viennent_de_la_fiche_actuelle(self):
        cours = next(c for c in page_structuree()["cours"] if c["code"] == "MATH 60600")
        self.assertEqual((cours["credits"], cours["remarques"]), (3.0, ["Préalable(s) : MATH 60619"]))

    def test_un_programme_renomme_garde_l_adresse_de_son_nom_actuel(self):
        page = {"url": "https://www.hec.ca/programmes/dess/ancien/structure", "capture": "x", "capturee_le": "20251010",
                "evenements": evenements_de(PAGE)}
        renommes = {"https://www.hec.ca/programmes/dess/ancien": "https://www.hec.ca/programmes/dess/nouveau"}
        self.assertEqual(structurer(page, FICHES, renommes)["url"], "https://www.hec.ca/programmes/dess/nouveau")


class ChoixDesCaptures(unittest.TestCase):
    def test_garde_la_capture_la_plus_recente_de_chaque_page(self):
        lignes = [["20250901000000", "https://www.hec.ca/programmes/dess/x/structure/index.html"],
                  ["20251101000000", "http://www.hec.ca/programmes/dess/x/structure/"],
                  ["20251001000000", "https://www.hec.ca/programmes/dess/x/structure/index.html?utm_source=a"]]
        self.assertEqual(dernieres_captures(lignes), {"https://www.hec.ca/programmes/dess/x/structure": "20251101000000"})

    def test_ecarte_les_documents_joints(self):
        lignes = [["20250806013752", "https://www.hec.ca/programmes/baa/structure/management/profils.pdf/index.html"]]
        self.assertEqual(dernieres_captures(lignes), {})

    def test_adresse_sans_parametres_ni_index(self):
        self.assertEqual(adresse_de_la_page("http://www.hec.ca/p/structure/index.html?utm=1"), "https://www.hec.ca/p/structure")


if __name__ == "__main__":
    unittest.main()
