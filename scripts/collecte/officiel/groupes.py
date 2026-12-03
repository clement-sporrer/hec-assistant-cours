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
        "est_complet": groupe["est_complet"],
        "est_mesurable": groupe["est_mesurable"],
        # Édifice et salle tels que publiés (« Côte-des-Neiges, À communiquer ») ; null si absent.
        "lieu": groupe.get("lieu") or None,
        "seances": groupe["seances_hebdo"],
        "seances_ponctuelles": [{"date": seance["date"], "debut": seance["debut"], "fin": seance["fin"]}
                                for seance in groupe["seances_ponctuelles"]],
        "dates": sorted({seance["date"] for seance in groupe["seances"]}),
    }


def groupes_uniques(offres):
    """(cours, session, groupes publiés) -> un groupe par classe et session, seulement s'il a des séances hebdomadaires."""
    groupes = {}
    for cours, session, liste in offres:
        for groupe in liste:
            cle = (session, groupe["numero_classe"] or groupe["numero"])
            if cle in groupes or not groupe["seances_hebdo"]:
                continue
            groupes[cle] = groupe_officiel(cours, session, groupe)
    return sorted(groupes.values(), key=lambda groupe: groupe["id"])


def bornes_des_sessions(groupes):
    bornes = {}
    for groupe in groupes:
        for date in groupe["dates"]:
            debut, fin = bornes.get(groupe["session_id"], (date, date))
            bornes[groupe["session_id"]] = (min(debut, date), max(fin, date))
    return [{"id": session, "premiere_seance": debut, "derniere_seance": fin}
            for session, (debut, fin) in sorted(bornes.items())]
