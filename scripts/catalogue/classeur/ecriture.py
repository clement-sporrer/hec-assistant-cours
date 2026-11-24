"""Écrit un XLSX lisible : en-tête en gras figé, filtres, largeurs de colonnes ajustées.

Chaque onglet est (nom, en-têtes, lignes). Les nombres restent des nombres, tout le reste est du texte.
"""

import zipfile
from xml.sax.saxutils import escape

LARGEUR_MIN = 8
LARGEUR_MAX = 70
STYLE_ENTETE = 1
STYLE_TEXTE_LONG = 2

TYPES_CONTENU = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
{onglets}
</Types>"""

RELATIONS_RACINE = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>"""

STYLES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFDCE6F1"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="3">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>
</cellXfs>
</styleSheet>"""


def _lettre_colonne(index):
    lettres = ""
    index += 1
    while index:
        index, reste = divmod(index - 1, 26)
        lettres = chr(65 + reste) + lettres
    return lettres


def _cellule(reference, valeur, style):
    attribut_style = f' s="{style}"' if style else ""
    if valeur is None or valeur == "":
        return f'<c r="{reference}"{attribut_style}/>'
    if isinstance(valeur, (int, float)) and not isinstance(valeur, bool):
        return f'<c r="{reference}"{attribut_style}><v>{valeur}</v></c>'
    texte = escape(str(valeur))
    return f'<c r="{reference}" t="inlineStr"{attribut_style}><is><t xml:space="preserve">{texte}</t></is></c>'


def _largeurs(entetes, lignes):
    largeurs = []
    for i, entete in enumerate(entetes):
        longueur = max([len(str(entete))] + [len(str(l[i])) for l in lignes if l[i] is not None])
        largeurs.append(min(LARGEUR_MAX, max(LARGEUR_MIN, longueur + 2)))
    return largeurs


def _xml_onglet(entetes, lignes):
    largeurs = _largeurs(entetes, lignes)
    derniere = _lettre_colonne(len(entetes) - 1)
    colonnes = "".join(f'<col min="{i + 1}" max="{i + 1}" width="{w}" customWidth="1"/>' for i, w in enumerate(largeurs))
    contenu = []
    for n, ligne in enumerate([entetes, *lignes], start=1):
        cellules = "".join(
            _cellule(
                f"{_lettre_colonne(i)}{n}",
                valeur,
                STYLE_ENTETE if n == 1 else (STYLE_TEXTE_LONG if largeurs[i] == LARGEUR_MAX else 0),
            )
            for i, valeur in enumerate(ligne)
        )
        contenu.append(f'<row r="{n}">{cellules}</row>')
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
        f"<cols>{colonnes}</cols><sheetData>{''.join(contenu)}</sheetData>"
        f'<autoFilter ref="A1:{derniere}{len(lignes) + 1}"/></worksheet>'
    )


def ecrire_classeur(chemin, onglets):
    with zipfile.ZipFile(chemin, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr(
            "[Content_Types].xml",
            TYPES_CONTENU.format(
                onglets="\n".join(
                    f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
                    for i in range(1, len(onglets) + 1)
                )
            ),
        )
        archive.writestr("_rels/.rels", RELATIONS_RACINE)
        archive.writestr("xl/styles.xml", STYLES)
        feuilles = "".join(
            f'<sheet name="{escape(nom)}" sheetId="{i}" r:id="rId{i}"/>' for i, (nom, _, _) in enumerate(onglets, start=1)
        )
        archive.writestr(
            "xl/workbook.xml",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            f"<sheets>{feuilles}</sheets></workbook>",
        )
        relations = "".join(
            f'<Relationship Id="rId{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i}.xml"/>'
            for i in range(1, len(onglets) + 1)
        )
        style = len(onglets) + 1
        relations += f'<Relationship Id="rId{style}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
        archive.writestr(
            "xl/_rels/workbook.xml.rels",
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            f'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">{relations}</Relationships>',
        )
        for i, (_, entetes, lignes) in enumerate(onglets, start=1):
            archive.writestr(f"xl/worksheets/sheet{i}.xml", _xml_onglet(entetes, lignes))
