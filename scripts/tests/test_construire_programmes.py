"""Catalogue par programme tiré des pages officielles (scripts/collecte/construire_programmes.py)."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "collecte"))

from construire_programmes import (  # noqa: E402
    NATURE_ACTIVITE,
    NATURE_OBLIGATOIRE,
    NATURE_OPTION,
    appliquer_corrections,
    blocs_du_parcours,
    cours_du_programme,
    identifiants_uniques,
    nature_du_bloc,
    parcours_du_programme,
)


def entree(code, bloc, credits=3.0, credits_max=None, parcours=None):
    return {"code": code, "titre": code, "credits": credits, "remarques": [], "parcours": parcours,
            "bloc": bloc, "bloc_credits_min": credits_max, "bloc_credits_max": credits_max}


class NatureDesBlocs(unittest.TestCase):
    def test_le_titre_decide_d_abord(self):
        self.assertEqual(nature_du_bloc("6 cours obligatoires (18 crédits)", [entree("MATH 60600", "x")]),
                         (NATURE_OBLIGATOIRE, "titre"))
        self.assertEqual(nature_du_bloc("Cours du tronc commun (21 crédits)", [entree("MATH 60600", "x")])[0],
                         NATURE_OBLIGATOIRE)
        self.assertEqual(nature_du_bloc("Mémoire (24 crédits)", [entree("MEMO 60000", "x")])[0], NATURE_ACTIVITE)

    def test_un_bloc_qui_exige_tous_ses_credits_est_obligatoire_par_calcul(self):
        entrees = [entree("FINA 10200", "Finance", credits_max=6.0), entree("FINA 10201", "Finance", credits_max=6.0)]
        self.assertEqual(nature_du_bloc("Finance", entrees), (NATURE_OBLIGATOIRE, "calcul"))

    def test_une_activite_obligatoire_est_une_activite_pas_un_cours(self):
        self.assertEqual(nature_du_bloc("Activités obligatoires (24 crédits)", [entree("MEMO 66218", "x")])[0],
                         NATURE_ACTIVITE)

    def test_des_ateliers_recommandes_ne_sont_pas_des_cours_a_option(self):
        self.assertEqual(nature_du_bloc("Activités fortement recommandées", [entree("ATEL 66219", "x")])[0],
                         NATURE_ACTIVITE)

    def test_moins_de_cours_annonces_que_listes_est_un_choix(self):
        entrees = [entree(f"SEM 8000{i}", "Minimum 2 séminaires de méthodologie") for i in range(3)]
        self.assertEqual(nature_du_bloc("Minimum 2 séminaires de méthodologie", entrees), (NATURE_OPTION, "compte"))

    def test_autant_de_cours_annonces_que_listes_sont_tous_exiges(self):
        entrees = [entree("SEM 80001", "1 séminaire de pédagogie"), entree("SEM 80001A", "1 séminaire de pédagogie")]
        self.assertEqual(nature_du_bloc("1 séminaire de pédagogie", entrees), (NATURE_OBLIGATOIRE, "compte"))

    def test_plus_de_cours_annonces_que_listes_reste_a_relire(self):
        entrees = [entree("SEM 80001", "3 séminaires"), entree("SEM 80002", "3 séminaires")]
        self.assertEqual(nature_du_bloc("3 séminaires", entrees)[1], "defaut")

    def test_une_plage_de_credits_n_exige_pas_tous_les_cours(self):
        entrees = [{**entree(f"DRT 6000{i}", "Droit", credits_max=6.0), "bloc_credits_min": 0.0} for i in range(2)]
        self.assertEqual(nature_du_bloc("Cours en droit ou en comptabilité", entrees), (NATURE_OPTION, "defaut"))

    def test_un_bloc_a_choisir_est_a_option_par_defaut(self):
        entrees = [entree(f"FINA 1020{i}", "Finance", credits_max=3.0) for i in range(3)]
        self.assertEqual(nature_du_bloc("Finance", entrees), (NATURE_OPTION, "defaut"))

    def test_sans_credits_publies_le_bloc_est_a_option_par_defaut(self):
        self.assertEqual(nature_du_bloc("Marketing", [entree("MARK 60105", "Marketing")]),
                         (NATURE_OPTION, "defaut"))


class Corrections(unittest.TestCase):
    def parcours(self):
        return [{"nom": None, "blocs": [{"id": "finance", "nature": NATURE_OPTION, "nature_source": "defaut"}]}]

    def test_une_correction_remplace_la_nature_deduite(self):
        parcours = self.parcours()
        appliquer_corrections("p", parcours, {"p": {"finance": {"nature": NATURE_OBLIGATOIRE}}})
        self.assertEqual(parcours[0]["blocs"][0], {"id": "finance", "nature": NATURE_OBLIGATOIRE,
                                                   "nature_source": "correction"})

    def test_une_correction_sur_un_bloc_inconnu_arrete_tout(self):
        with self.assertRaises(SystemExit):
            appliquer_corrections("p", self.parcours(), {"p": {"inconnu": {"nature": NATURE_OPTION}}})

    def test_une_nature_inconnue_arrete_tout(self):
        with self.assertRaises(SystemExit):
            appliquer_corrections("p", self.parcours(), {"p": {"finance": {"nature": "facultatif"}}})


class Blocs(unittest.TestCase):
    def test_un_cours_dans_deux_blocs_garde_le_plus_contraignant(self):
        blocs, doublons = blocs_du_parcours([
            entree("MATH 60600", "Cours à option (6 crédits)", credits_max=6.0),
            entree("MATH 60600", "Cours obligatoires (3 crédits)", credits_max=3.0),
        ])
        self.assertEqual([(b["nature"], b["codes"]) for b in blocs], [(NATURE_OBLIGATOIRE, ["60600"])])
        self.assertEqual(doublons, [{"code": "60600", "bloc_ignore": "Cours à option (6 crédits)"}])

    def test_les_cours_communs_a_tous_les_parcours_vont_dans_chacun(self):
        page = {"parcours": ["Mémoire", "Projet supervisé"], "cours": [
            entree("MATH 60600", "Obligatoires", parcours=None),
            entree("MEMO 60000", "Mémoire", parcours="Mémoire"),
        ]}
        parcours, _ = parcours_du_programme(page)
        codes = {p["nom"]: [c for b in p["blocs"] for c in b["codes"]] for p in parcours}
        self.assertEqual(codes, {"Mémoire": ["60600", "60000"], "Projet supervisé": ["60600"]})


class Cours(unittest.TestCase):
    def test_la_version_anglaise_offerte_devient_une_variante(self):
        page = {"cours": [entree("MATH 60600", "Obligatoires")]}
        offerts = {"60600": {"titre": "Data mining", "credits": 3.0},
                   "60600A": {"titre": "Data Mining", "credits": 3.0}}
        cours, equivalences = cours_du_programme(page, offerts)
        self.assertEqual([(c["code"], c["langue"]) for c in cours], [("60600", "fr"), ("60600A", "en")])
        self.assertEqual(equivalences, [["60600", "60600A"]])

    def test_un_credit_absent_reste_null(self):
        page = {"cours": [entree("MATH 60600", "Obligatoires", credits=None)]}
        cours, _ = cours_du_programme(page, {})
        self.assertIsNone(cours[0]["credits"])


class Identifiants(unittest.TestCase):
    def test_un_meme_nom_a_deux_cycles_donne_deux_identifiants(self):
        pages = [{"url": "https://www.hec.ca/programmes/microprogrammes-1er-cycle/marketing"},
                 {"url": "https://www.hec.ca/programmes/microprogrammes-2e-cycle/marketing"},
                 {"url": "https://www.hec.ca/programmes/dess/fiscalite"}]
        self.assertEqual(sorted(identifiants_uniques(pages).values()),
                         ["fiscalite", "microprogrammes-1er-cycle-marketing", "microprogrammes-2e-cycle-marketing"])


if __name__ == "__main__":
    unittest.main()
