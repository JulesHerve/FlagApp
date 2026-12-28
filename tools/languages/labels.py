"""What a flag is of, in the Flag Facts widget: "Former kingdom in India". Rules for the regular
ones; the rest are in labels.txt."""
import re

from grammar import in_german, of_short

# Kind → as it's said before "of X" in French, Spanish, German and Portuguese.
KINDS = {
    'Municipality': ('Commune', 'Municipio', 'Gemeinde', 'Município'), 'Province': ('Province', 'Provincia', 'Provinz', 'Província'),
    'Region': ('Région', 'Región', 'Region', 'Região'), 'State': ('État', 'Estado', 'Bundesstaat', 'Estado'),
    'Prefecture': ('Préfecture', 'Prefectura', 'Präfektur', 'Prefeitura'), 'County': ('Comté', 'Condado', 'Bezirk', 'Condado'),
    'Department': ('Département', 'Departamento', 'Departamento', 'Departamento'), 'District': ('District', 'Distrito', 'Distrikt', 'Distrito'),
    'Governorate': ('Gouvernorat', 'Gobernación', 'Gouvernement', 'Governadoria'), 'Canton': ('Canton', 'Cantón', 'Kanton', 'Cantão'),
    'City': ('Ville', 'Ciudad', 'Stadt', 'Cidade'), 'Capital': ('Capitale', 'Capital', 'Hauptstadt', 'Capital'),
    'People': ('Peuple', 'Pueblo', 'Volk', 'Povo'), 'Parish': ('Paroisse', 'Parroquia', 'Gemeinde', 'Paróquia'),
    'Territory': ('Territoire', 'Territorio', 'Territorium', 'Território'), 'Emirate': ('Émirat', 'Emirato', 'Emirat', 'Emirado'),
    'Entity': ('Entité', 'Entidad', 'Entität', 'Entidade'), 'Island': ('Île', 'Isla', 'Insel', 'Ilha'), 'Islands': ('Îles', 'Islas', 'Inseln', 'Ilhas'),
    'Federal territory': ('Territoire fédéral', 'Territorio federal', 'Bundesterritorium', 'Território federal'),
    'Federal district': ('District fédéral', 'Distrito federal', 'Bundesdistrikt', 'Distrito federal'),
    'Autonomous region': ('Région autonome', 'Región autónoma', 'Autonome Region', 'Região autônoma'),
    'Autonomous republic': ('République autonome', 'República autónoma', 'Autonome Republik', 'República autônoma'),
    'Autonomous city': ('Ville autonome', 'Ciudad autónoma', 'Autonome Stadt', 'Cidade autônoma'),
    'Indigenous region': ('Région autochtone', 'Comarca indígena', 'Indigenes Gebiet', 'Região indígena'),
    'Overseas region': ('Région d’outre-mer', 'Región de ultramar', 'Überseeregion', 'Região ultramarina'),
    'Special region': ('Région spéciale', 'Región especial', 'Sonderregion', 'Região especial'),
    'Borough': ('Borough', 'Municipio', 'Borough', 'Borough'), 'Country': ('Pays', 'País', 'Landesteil', 'País'),
    'Historic county': ('Comté historique', 'Condado histórico', 'Historische Grafschaft', 'Condado histórico'),
    'Navy': ('Marine', 'Armada', 'Marine', 'Marinha'), 'Army': ('Armée', 'Ejército', 'Heer', 'Exército'),
    'Air force': ('Armée de l’air', 'Fuerza aérea', 'Luftwaffe', 'Força aérea'), 'Armed forces': ('Forces armées', 'Fuerzas armadas', 'Streitkräfte', 'Forças armadas'),
    'Former municipality': ('Ancienne commune', 'Antiguo municipio', 'Frühere Gemeinde', 'Antigo município'),
    'Former region': ('Ancienne région', 'Antigua región', 'Frühere Region', 'Antiga região'),
    'Former province': ('Ancienne province', 'Antigua provincia', 'Frühere Provinz', 'Antiga província'),
    'Former state': ('Ancien État', 'Antiguo estado', 'Früherer Bundesstaat', 'Antigo estado'),
    'Self-ruled part': ('Partie autonome', 'Parte autónoma', 'Autonomer Teil', 'Parte autônoma'),
    'Self-ruled state': ('État autonome', 'Estado autónomo', 'Autonomer Staat', 'Estado autônomo'),
    'Breakaway region': ('Région séparatiste', 'Región separatista', 'Abtrünnige Region', 'Região separatista'),
    'Capital region': ('Région-capitale', 'Región de la capital', 'Hauptstadtregion', 'Região da capital'),
    'Capital district': ('District de la capitale', 'Distrito capital', 'Hauptstadtdistrikt', 'Distrito capital'),
    'Capital territory': ('Territoire de la capitale', 'Territorio de la capital', 'Hauptstadtterritorium', 'Território da capital'),
}
# Where a country's kind has its own word.
OWN = {
    'State of Austria': ('Land', 'Estado', 'Bundesland', 'Estado'), 'State of Germany': ('Land', 'Estado', 'Bundesland', 'Estado'),
    'State of Myanmar': ('État', 'Estado', 'Staat', 'Estado'), 'Region of Norway': None,
    'County of Croatia': ('Comitat', 'Condado', 'Gespanschaft', 'Condado'), 'County of Hungary': ('Comitat', 'Condado', 'Komitat', 'Condado'),
    'County of Romania': ('Județ', 'Distrito', 'Kreis', 'Condado'), 'County of Norway': ('Comté', 'Provincia', 'Provinz', 'Condado'),
    'County of Sweden': ('Comté', 'Provincia', 'Provinz', 'Condado'), 'County of Estonia': ('Comté', 'Condado', 'Kreis', 'Condado'),
    'County of Albania': ('Préfecture', 'Condado', 'Qark', 'Condado'), 'County of Taiwan': ('Comté', 'Condado', 'Landkreis', 'Condado'),
    'County of Kenya': ('Comté', 'Condado', 'County', 'Condado'), 'County of Liberia': ('Comté', 'Condado', 'County', 'Condado'),
    'Province of Poland': ('Voïvodie', 'Voivodato', 'Woiwodschaft', 'Voivodia'), 'Region of Spain': ('Communauté', 'Comunidad', 'Region', 'Comunidade'),
    'Province of Mongolia': ('Province', 'Provincia', 'Aimag', 'Província'), 'District of Moldova': ('District', 'Distrito', 'Rajon', 'Distrito'),
    'Municipality of Kosovo': ('Commune', 'Municipio', 'Gemeinde', 'Município'), 'Region of Russia': ('Région', 'Región', 'Region', 'Região'),
    'Region of Ukraine': ('Oblast', 'Óblast', 'Oblast', 'Oblast'), 'Region of Belarus': ('Oblast', 'Óblast', 'Oblast', 'Oblast'),
}
# "Former kingdom in X" → "Ancien royaume (X)".
SORTS = {
    'Former state': ('Ancien État', 'Antiguo Estado', 'Früherer Staat', 'Antigo Estado'), 'Former kingdom': ('Ancien royaume', 'Antiguo reino', 'Früheres Königreich', 'Antigo reino'),
    'Former empire': ('Ancien empire', 'Antiguo imperio', 'Früheres Reich', 'Antigo império'), 'Former country': ('Ancien pays', 'Antiguo país', 'Früheres Land', 'Antigo país'),
    'Former city-state': ('Ancienne cité-État', 'Antigua ciudad-Estado', 'Früherer Stadtstaat', 'Antiga cidade-Estado'), 'Former duchy': ('Ancien duché', 'Antiguo ducado', 'Früheres Herzogtum', 'Antigo ducado'),
    'Former homeland': ('Ancien bantoustan', 'Antiguo bantustán', 'Früheres Homeland', 'Antigo bantustão'), 'Former protectorate': ('Ancien protectorat', 'Antiguo protectorado', 'Früheres Protektorat', 'Antigo protetorado'),
    'Former territory': ('Ancien territoire', 'Antiguo territorio', 'Früheres Territorium', 'Antigo território'), 'Former rebel group': ('Ancien groupe rebelle', 'Antiguo grupo rebelde', 'Frühere Rebellengruppe', 'Antigo grupo rebelde'),
    'Former breakaway state': ('Ancien État séparatiste', 'Antiguo Estado separatista', 'Früherer Separatistenstaat', 'Antigo Estado separatista'),
    'Breakaway state': ('État séparatiste', 'Estado separatista', 'Separatistenstaat', 'Estado separatista'), 'Short-lived state': ('État éphémère', 'Estado efímero', 'Kurzlebiger Staat', 'Estado efêmero'),
    'Medieval state': ('État médiéval', 'Estado medieval', 'Staat im Mittelalter', 'Estado medieval'), 'Medieval empire': ('Empire médiéval', 'Imperio medieval', 'Reich im Mittelalter', 'Império medieval'),
    'Separatist flag': ('Drapeau séparatiste', 'Bandera separatista', 'Separatistenflagge', 'Bandeira separatista'), 'Independence flag': ('Drapeau d’indépendance', 'Bandera independentista', 'Unabhängigkeitsflagge', 'Bandeira de independência'),
    'Mongol state': ('État mongol', 'Estado mongol', 'Mongolischer Staat', 'Estado mongol'), 'Independence bid': ('Projet d’indépendance', 'Intento de independencia', 'Unabhängigkeitsversuch', 'Tentativa de independência'),
    'British-ruled': ('Ex-colonie britannique', 'Excolonia británica', 'Britische Kolonie', 'Ex-colônia britânica'), 'German-ruled': ('Ex-colonie allemande', 'Excolonia alemana', 'Deutsche Kolonie', 'Ex-colônia alemã'),
    'French-ruled': ('Ex-colonie française', 'Excolonia francesa', 'Französische Kolonie', 'Ex-colônia francesa'), 'Dutch-ruled': ('Ex-colonie néerlandaise', 'Excolonia neerlandesa', 'Niederländische Kolonie', 'Ex-colônia holandesa'),
    'Belgian-ruled': ('Ex-colonie belge', 'Excolonia belga', 'Belgische Kolonie', 'Ex-colônia belga'), 'Russian-ruled': ('Ex-colonie russe', 'Excolonia rusa', 'Russische Kolonie', 'Ex-colônia russa'),
    'Soviet republic': ('République soviétique', 'República soviética', 'Sowjetrepublik', 'República soviética'), 'Yugoslav republic': ('République yougoslave', 'República yugoslava', 'Jugoslawische Republik', 'República iugoslava'),
}
# Places in these labels that aren't flags in the app under that name.
PLACES = {
    'the UAE': 'United Arab Emirates', 'the US': 'United States', 'DR Congo': 'Democratic Republic of the Congo', 'the Bahamas': 'The Bahamas', 'Bosnia': 'Bosnia and Herzegovina',
    'the UK': 'United Kingdom', 'the Comoros': 'Comoros', 'the Maldives': 'Maldives', 'the Philippines': 'Philippines',
}
AREAS = {
    'Micronesia': ['Micronésie', 'Micronesia', 'Mikronesien', 'Micronésia'],
    'the Caucasus': ['Caucase', 'Cáucaso', 'Kaukasus', 'Cáucaso'], 'central Asia': ['Asie centrale', 'Asia Central', 'Zentralasien', 'Ásia Central'],
    'eastern Europe': ['Europe de l’Est', 'Europa del Este', 'Osteuropa', 'Leste Europeu'], 'central Europe': ['Europe centrale', 'Europa Central', 'Mitteleuropa', 'Europa Central'],
    'central Africa': ['Afrique centrale', 'África Central', 'Zentralafrika', 'África Central'], 'Europe': ['Europe', 'Europa', 'Europa', 'Europa'], 'Asia': ['Asie', 'Asia', 'Asien', 'Ásia'],
    'the Balkans': ['Balkans', 'Balcanes', 'Balkan', 'Bálcãs'], 'the Caribbean': ['Caraïbes', 'Caribe', 'Karibik', 'Caribe'], 'South America': ['Amérique du Sud', 'América del Sur', 'Südamerika', 'América do Sul'],
    'Europe and Asia': ['Europe et Asie', 'Europa y Asia', 'Europa und Asien', 'Europa e Ásia'], 'West Africa': ['Afrique de l’Ouest', 'África Occidental', 'Westafrika', 'África Ocidental'],
    'North Africa': ['Afrique du Nord', 'Norte de África', 'Nordafrika', 'Norte da África'], 'western China': ['ouest de la Chine', 'oeste de China', 'Westchina', 'oeste da China'],
    'the Cook Islands': ['Îles Cook', 'Islas Cook', 'Cookinseln', 'Ilhas Cook'], 'Punjab': ['Pendjab', 'Punyab', 'Punjab', 'Punjab'], 'Tasmania': ['Tasmanie', 'Tasmania', 'Tasmanien', 'Tasmânia'],
    'Alaska': ['Alaska', 'Alaska', 'Alaska', 'Alasca'], 'Easter Island': ['Île de Pâques', 'Isla de Pascua', 'Osterinsel', 'Ilha de Páscoa'], 'Florida': ['Floride', 'Florida', 'Florida', 'Flórida'],
    'Borneo': ['Bornéo', 'Borneo', 'Borneo', 'Bornéu'], 'a US state': ['État américain', 'estado de EE. UU.', 'US-Bundesstaat', 'estado dos EUA'], 'northern Iraq': ['nord de l’Irak', 'norte de Irak', 'Nordirak', 'norte do Iraque'],
}
AND = (' et ', ' y ', ' und ', ' e ')


def label(text, known, of):
    """The four translations of a label the rules cover, or None. `known` gives a place's names, `of` "of" them."""
    def place(name):
        if name in AREAS:
            return AREAS[name]
        found = known(PLACES.get(name, name)) or known(re.sub('^the ', '', name))
        if not found and ' and ' in name:
            parts = [place(p) for p in name.split(' and ')]
            return [AND[i].join(p[i] for p in parts) for i in range(4)] if all(parts) else None
        return found

    m = re.fullmatch(r'(.+?) of (.+)', text)
    if m and m[1] in KINDS and (where := place(m[2])) and ' and ' not in m[2].replace('Bosnia and', '').replace('Trinidad and', '').replace('Wallis and', ''):
        words = OWN.get(text) or KINDS[m[1]]
        out = [f'{word} {w}' for word, w in zip(words, of(where))]
        # "Hauptstadt von Kenia", but "Gemeinde in Slowenien"; "Commune de Slovénie", not "de la".
        if m[1] in ('Capital', 'Navy', 'Army', 'Air force', 'Armed forces'):
            return out
        return [f'{words[0]} {of_short(where[0])}', out[1], f'{words[2]} {in_german(where[2])}', out[3]]
    m = re.fullmatch(r'(.+?)(?:,)? (?:now in|now mostly|now|in) (.+)', text)
    if m and m[1] in SORTS and (where := place(m[2])):
        words = SORTS[m[1]]
        return [f'{words[0]} ({where[0]})', f'{words[1]} ({where[1]})', f'{words[2]}, heute {where[2]}' if ', now' in text else f'{words[2]} ({where[2]})', f'{words[3]} ({where[3]})']
    m = re.fullmatch(r'(.+) until (\d+)', text)
    if m and (where := place(m[1])):
        return [f'{where[0]} jusqu’en {m[2]}', f'{where[1]} hasta {m[2]}', f'{where[2]} bis {m[2]}', f'{where[3]} até {m[2]}']
    m = re.fullmatch(r'(.+?),? (?:from )?(\d+) to (\d+)', text)
    if m and (where := place(m[1])):
        return [f'{where[0]} ({m[2]}–{m[3]})', f'{where[1]} ({m[2]}-{m[3]})', f'{where[2]} ({m[2]}–{m[3]})', f'{where[3]} ({m[2]}–{m[3]})']
    return None
