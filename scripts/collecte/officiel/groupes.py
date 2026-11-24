"""Groupes de HEC en ligne au format du moteur, et bornes des sessions."""

STATUTS_CONNUS = ("ouvert", "liste_attente", "ferme")
STATUT_PAR_DEFAUT = "ouvert"


def groupe_officiel(cours, session, groupe):
    return {
        "id": f"{session}_{cours['code']}_{groupe['numero']}",
        "cours_id": f"C_{cours['code']}",
        "session_id": session,
        "numero": groupe["numero"],
        "numero_classe": groupe["numero_classe"] or "",
        "est_provisoire": False,
        "statut": groupe["statut"] if groupe["statut"] in STATUTS_CONNUS else STATUT_PAR_DEFAUT,
        "places": groupe["places"],
        # Édifice et salle tels que publiés (« Côte-des-Neiges, À communiquer ») ; null si absent.
        "lieu": groupe.get("lieu") or None,
        "seances": groupe["seances_hebdo"],
        "seances_ponctuelles": [{"date": seance["date"], "debut": seance["debut"], "fin": seance["fin"]}
                                for seance in groupe["seances_ponctuelles"]],
        "dates": sorted({seance["date"] for seance in groupe["seances"]}),
    }


def bornes_des_sessions(groupes):
    bornes = {}
    for groupe in groupes:
        for date in groupe["dates"]:
            debut, fin = bornes.get(groupe["session_id"], (date, date))
            bornes[groupe["session_id"]] = (min(debut, date), max(fin, date))
    return [{"id": session, "premiere_seance": debut, "derniere_seance": fin}
            for session, (debut, fin) in sorted(bornes.items())]
