"""Notes and pack titles regular enough to translate by rule: dates, and "Country — Provinces"."""
import re

LANGS = ['fr', 'es', 'de', 'pt']

YEARS = r"(?:c\. )?[\d/]+(?:s)?(?:\s?[–-]\s?(?:c\. )?\d+)?"
SPAN = rf"{YEARS}(?:(?:, | and ){YEARS})*"
OPENINGS = {
    'Independent': ('Indépendance : ', 'Independencia: ', 'Unabhängig ', 'Independência: '),
    'Nominally independent': ('Indépendance nominale : ', 'Independencia nominal: ', 'Formal unabhängig ', 'Independência nominal: '),
    'De facto independent': ('Indépendance de fait : ', 'Independencia de facto: ', 'De facto unabhängig ', 'Independência de fato: '),
    'De jure independent': ('Indépendance de droit : ', 'Independencia de iure: ', 'De jure unabhängig ', 'Independência de jure: '),
    'Self-governing': ('Autonomie : ', 'Autogobierno: ', 'Selbstverwaltet ', 'Autogoverno: '),
    'Existed': ('Existence : ', 'Existió: ', 'Bestand ', 'Existiu: '),
    'Used': ('Utilisation : ', 'En uso: ', 'In Gebrauch ', 'Em uso: '),
}
UNTIL = {
    'Independent until': ('Indépendance jusqu’en ', 'Independencia hasta ', 'Unabhängig bis ', 'Independência até '),
    'Until': ('Jusqu’en ', 'Hasta ', 'Bis ', 'Até '),
}
AND = (' et ', ' y ', ' und ', ' e ')
ABOUT = ('v. ', 'c. ', 'um ', 'c. ')


def years(text, i):
    text = text.replace('c. ', ABOUT[i])
    text = re.sub(r'(\d)\s?[-–]\s?', '\\1' + ('-' if i == 1 else '–'), text)
    text = text.replace(' and ', AND[i])
    if i in (0, 1, 3):
        text = re.sub(r'\b(\d{4})s', ('années \\1', 'década de \\1', '', 'década de \\1')[i], text)
    else:
        text = re.sub(r'\b(\d{4})s', '\\1er', text)
    return text


def note(text):
    """The four translations of a note, or None when it has to be written by hand."""
    m = re.fullmatch(rf'({SPAN})\.', text)
    if m:
        return [years(m[1], i) + '.' for i in range(4)]
    for table, inner in ((OPENINGS, SPAN), (UNTIL, r'\d+')):
        for opening, ways in table.items():
            m = re.fullmatch(rf'{opening} ({inner})\.', text)
            if m:
                return [ways[i] + years(m[1], i) + '.' for i in range(4)]
    m = re.fullmatch(r'Historic county of (Scotland|Wales|England)', text)
    if m:
        place = {'Scotland': ('d’Écosse', 'de Escocia', 'Schottlands', 'da Escócia'),
                 'Wales': ('du pays de Galles', 'de Gales', 'von Wales', 'do País de Gales'),
                 'England': ('d’Angleterre', 'de Inglaterra', 'Englands', 'da Inglaterra')}[m[1]]
        return [('Comté historique ', 'Condado histórico ', 'Historische Grafschaft ', 'Condado histórico ')[i] + place[i] for i in range(4)]
    m = re.fullmatch(r'(.+) flies the same flag as (.+), so it isn\'t asked in quizzes\.', text)
    if m:
        return ('SAMEFLAG', m[1], m[2])
    return None


# English → fr, es, de, pt. The second word is for a count: "12 comtés".
KINDS = {
    'Parishes': ('Paroisses', 'Parroquias', 'Gemeinden', 'Paróquias'),
    'Emirates': ('Émirats', 'Emiratos', 'Emirate', 'Emirados'),
    'Counties': ('Comtés', 'Condados', 'Bezirke', 'Condados'),
    'Provinces': ('Provinces', 'Provincias', 'Provinzen', 'Províncias'),
    'States': ('États', 'Estados', 'Staaten', 'Estados'),
    'States & Territories': ('États et territoires', 'Estados y territorios', 'Staaten & Territorien', 'Estados e territórios'),
    'Entities & Cantons': ('Entités et cantons', 'Entidades y cantones', 'Entitäten & Kantone', 'Entidades e cantões'),
    'Governorates': ('Gouvernorats', 'Gobernaciones', 'Gouvernements', 'Governadorias'),
    'Departments': ('Départements', 'Departamentos', 'Departamentos', 'Departamentos'),
    'Regions': ('Régions', 'Regiones', 'Regionen', 'Regiões'),
    'Provinces & Territories': ('Provinces et territoires', 'Provincias y territorios', 'Provinzen & Territorien', 'Províncias e territórios'),
    'Cantons': ('Cantons', 'Cantones', 'Kantone', 'Cantões'),
    'Municipalities': ('Communes', 'Municipios', 'Gemeinden', 'Municípios'),
    'Autonomous Communities': ('Communautés autonomes', 'Comunidades autónomas', 'Autonome Gemeinschaften', 'Comunidades autônomas'),
    'Regional States & Administrations': ('États régionaux et administrations', 'Estados regionales y administraciones', 'Regionalstaaten & Verwaltungen', 'Estados regionais e administrações'),
    'Countries': ('Nations', 'Países', 'Landesteile', 'Países'),
    'Regions & Autonomous Republics': ('Régions et républiques autonomes', 'Regiones y repúblicas autónomas', 'Regionen & autonome Republiken', 'Regiões e repúblicas autônomas'),
    'Han Domains': ('Domaines han', 'Dominios han', 'Han-Lehen', 'Domínios han'),
    'Prefectures': ('Préfectures', 'Prefecturas', 'Präfekturen', 'Prefeituras'),
    'Islands': ('Îles', 'Islas', 'Inseln', 'Ilhas'),
    'Provinces & Cities': ('Provinces et villes', 'Provincias y ciudades', 'Provinzen & Städte', 'Províncias e cidades'),
    'Districts': ('Districts', 'Distritos', 'Distrikte', 'Distritos'),
    'Regions & States': ('Régions et États', 'Regiones y estados', 'Regionen & Staaten', 'Regiões e estados'),
    'Local Councils': ('Conseils locaux', 'Consejos locales', 'Lokalräte', 'Conselhos locais'),
    'States & Federal Territories': ('États et territoires fédéraux', 'Estados y territorios federales', 'Staaten & Bundesterritorien', 'Estados e territórios federais'),
    'Departments & Autonomous Regions': ('Départements et régions autonomes', 'Departamentos y regiones autónomas', 'Departamentos & autonome Regionen', 'Departamentos e regiões autônomas'),
    'Provinces & Indigenous Regions': ('Provinces et comarques indigènes', 'Provincias y comarcas indígenas', 'Provinzen & indigene Regionen', 'Províncias e comarcas indígenas'),
    'Voivodeships': ('Voïvodies', 'Voivodatos', 'Woiwodschaften', 'Voivodias'),
    'Cities & Municipalities': ('Villes et communes', 'Ciudades y municipios', 'Städte & Gemeinden', 'Cidades e municípios'),
    'Federal Subjects': ('Sujets fédéraux', 'Sujetos federales', 'Föderationssubjekte', 'Unidades federativas'),
    'Castelli': ('Castelli', 'Castelli', 'Castelli', 'Castelli'),
    'Regions & Boroughs': ('Régions et boroughs', 'Regiones y municipios', 'Regionen & Boroughs', 'Regiões e boroughs'),
    'Counties & Cities': ('Comtés et villes', 'Condados y ciudades', 'Landkreise & Städte', 'Condados e cidades'),
    'Oblasts': ('Oblasts', 'Óblasts', 'Oblaste', 'Oblasts'),
    'Kingdoms': ('Royaumes', 'Reinos', 'Königreiche', 'Reinos'),
}
# German has its own word for some countries' divisions.
OWN = {
    ('Austria', 'States'): (None, 'Estados', 'Bundesländer', None),
    ('Germany', 'States'): ('Länder', 'Estados federados', 'Bundesländer', None),
    ('Brazil', 'States'): (None, None, 'Bundesstaaten', None),
    ('Mexico', 'States'): (None, None, 'Bundesstaaten', None),
    ('Nigeria', 'States'): (None, None, 'Bundesstaaten', None),
    ('Venezuela', 'States'): (None, None, 'Bundesstaaten', None),
    ('United States', 'States'): (None, None, 'Bundesstaaten', None),
    ('Sudan', 'States'): (None, None, 'Bundesstaaten', None),
    ('South Sudan', 'States'): (None, None, 'Bundesstaaten', None),
    ('Hungary', 'Counties'): (None, None, 'Komitate', None),
    ('Croatia', 'Counties'): ('Comitats', None, 'Gespanschaften', None),
    ('Romania', 'Counties'): ('Județe', 'Distritos', 'Kreise', None),
    ('Estonia', 'Counties'): (None, None, 'Kreise', None),
    ('Kenya', 'Counties'): (None, None, 'Countys', None),
    ('Liberia', 'Counties'): (None, None, 'Countys', None),
    ('Norway', 'Counties'): (None, None, 'Provinzen', None),
    ('Sweden', 'Counties'): (None, 'Provincias', 'Provinzen', None),
    ('Albania', 'Counties'): ('Préfectures', None, 'Qarks', None),
    ('United Kingdom', 'Counties'): (None, None, 'Grafschaften', None),
}


def pack_title(text, name):
    """'Austria — States', given a function from an English country name to its four names."""
    m = re.fullmatch(r'(.+) — (.+)', text)
    if not m or m[2] not in KINDS:
        return None
    own = OWN.get((m[1], m[2]), (None,) * 4)
    return [f'{name(m[1])[i]} — {own[i] or KINDS[m[2]][i]}' for i in range(4)]


def pack_subtitle(text, title):
    """'32 departments' of the pack called `title`."""
    m = re.fullmatch(r'(?:All )?(\d+) (.+)', text)
    if not m:
        return None
    kind = next((k for k in KINDS if k.lower() == m[2]), None)
    if not kind:
        return None
    country = title.split(' — ')[0]
    own = OWN.get((country, kind), (None,) * 4)
    words = [own[i] or KINDS[kind][i] for i in range(4)]
    return [f'{m[1]} {w if i == 2 else w[0].lower() + w[1:]}' for i, w in enumerate(words)]
