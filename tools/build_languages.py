#!/usr/bin/env python3
"""Writes the app's names, notes and pack titles in each language (src/i18n/places/<lang>.json) and
the widgets' words, names and facts (targets/widget/assets/words-<lang>.json, Localizable.xcstrings).

    python3 tools/build_languages.py            # after a pack build and `npm run widget`

What it reads, all in tools/languages:
  names.txt    place and flag names                    country.txt  countries where the ICU name isn't the usual one
  icu.json     country names from ICU                  other.txt    other names that are right when typed
  texts.json   notes and titles written by hand        rules.py     the ones regular enough for a rule
  labels.txt   what a flag is of, in Flag Facts        labels.py    the ones regular enough for a rule
  facts.json   Flag Facts' facts                       widget.json  the widgets' other words
  german_breaks.txt  where long German words may break in the widgets
Fails if a pack has a title or note, or a widget flag a label or fact, without a translation. Names without one stay as they are
in English (most of the world's provinces have one name everywhere): --names lists them.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent / 'languages'
APP = Path(__file__).parent.parent / 'flaggapp'
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
from grammar import of  # noqa: E402
from grammar import of as of_country  # noqa: E402
from labels import label  # noqa: E402
from rules import LANGS, note as note_by_rule, pack_subtitle, pack_title  # noqa: E402

FOUR = range(4)


def table(name):
    out = {}
    for line in (HERE / name).read_text().splitlines():
        if not line or line.startswith('#'):
            continue
        key, _, rest = line.partition('=')
        words = rest.split(';')
        if len(words) != 4:
            raise SystemExit(f'{name}: {line!r} has {len(words)} languages, not 4')
        if key in out and out[key] != words:
            raise SystemExit(f'{name}: {key!r} is there twice')
        out[key] = words
    return out


ICU = json.loads((HERE / 'icu.json').read_text())
COUNTRY = {k: [w or k for w in v] for k, v in table('country.txt').items()}
NAMES = {k: [w or k.split('|')[-1] for w in v] for k, v in table('names.txt').items()}
OTHER = {k: [[a.strip() for a in w.split(',') if a.strip()] for w in v] for k, v in table('other.txt').items()}
LABELS = table('labels.txt')
TEXTS = json.loads((HERE / 'texts.json').read_text())

# The English in "President of …" and "Navy of …" where it isn't the country's name in the packs.
CALLED = {'DR Congo': 'Democratic Republic of the Congo', 'the Czech Republic': 'Czechia', 'Czech Republic': 'Czechia', 'Bahamas': 'The Bahamas', 'the Bahamas': 'The Bahamas', 'Maldives': 'Maldives'}


def known(name, pack=None):
    """The four names of a place, or None."""
    return (NAMES.get(f'{pack}|{name}') if pack else None) or NAMES.get(name) or COUNTRY.get(name) or ICU.get(name)


def country(name):
    name = CALLED.get(name, name)
    found = known(name) or known(re.sub('^the ', '', name)) or known('The ' + name)
    if not found:
        raise SystemExit(f'No names for the country {name!r}')
    return found


# After "of": the usual name where the pack's is a longer or older one.
SHORT_FORM = {
    'the State of East Indonesia': ['État d’Indonésie orientale', 'Estado de Indonesia Oriental', 'Staat Ostindonesien', 'Estado da Indonésia Oriental'],
    'Republika Srpska': ['République serbe de Bosnie', 'República Srpska', 'Republika Srpska', 'República Sérvia'],
}

COUNTY = ('Comitat de {}', 'Condado de {}', 'Gespanschaft {}', 'Condado de {}')
LT_COUNTY = ('Comté de {}', 'Condado de {}', 'Bezirk {}', 'Condado de {}')
SK_REGION = ('Région de {}', 'Región de {}', 'Region {}', 'Região de {}')
CROATIA = {'Istria': ['Istrie', 'Istria', 'Istrien', 'Ístria'], 'Dubrovnik-Neretva': None}


def elide(text):
    return re.sub(r"\bde (?=[AEÉIOUÙ])", 'd’', text)


def name_of(name, pack):
    found = known(name, pack)
    if found:
        return found
    m = re.fullmatch(r'(President|Navy) of (.+?)( \(.+\))?', name)
    if m:
        kind = {'President': ('Président', 'Presidente', 'Präsident', 'Presidente'), 'Navy': ('Marine', 'Armada', 'Marine', 'Marinha')}[m[1]]
        return [f'{kind[i]} {w}{(m[3] or "").replace("–", "-") if i == 1 else m[3] or ""}' for i, w in enumerate(of(SHORT_FORM.get(m[2]) or country(m[2])))]
    for pattern, packs, ways in ((r'(.+) County', 'hr-counties', COUNTY), (r'(.+) County', 'lt-counties', LT_COUNTY), (r'(.+) Region', 'sk-regions', SK_REGION)):
        m = re.fullmatch(pattern, name)
        if m and pack == packs:
            words = CROATIA.get(m[1]) or [m[1]] * 4
            out = [ways[i].format(words[i]) for i in FOUR]
            return [elide(out[0]), *out[1:]]
    if name == 'City of Zagreb':
        return ['Ville de Zagreb', 'Ciudad de Zagreb', 'Stadt Zagreb', 'Cidade de Zagreb']
    return None


ROYAL = {  # "Roi de Suède" → "du roi de Suède"
    'fr': {'Roi ': 'du roi ', 'Émir ': 'de l’émir ', 'Prince ': 'du prince ', 'Sultan ': 'du sultan '},
    'es': {'Rey ': 'del rey ', 'Emir ': 'del emir ', 'Príncipe ': 'del príncipe ', 'Sultán ': 'del sultán '},
    'de': {'König ': 'des Königs ', 'Emir ': 'des Emirs ', 'Fürst ': 'des Fürsten ', 'Sultan ': 'des Sultans '},
    'pt': {'Rei ': 'do rei ', 'Emir ': 'do emir ', 'Príncipe ': 'do príncipe ', 'Sultão ': 'do sultão '},
}
STANDARD = ('L’étendard ', 'El estandarte ', 'Die Standarte ', 'O estandarte ')


def note_of(text):
    """The four translations of a note, or None."""
    if text in TEXTS['notes']:
        return TEXTS['notes'][text]
    found = note_by_rule(text)
    if found and found[0] == 'SAMEFLAG':
        a, b = (known(place) or [place] * 4 for place in found[1:])
        return [f'{a[0]} a le même drapeau que {b[0]} ; il n’est donc pas demandé dans les quiz.',
                f'{a[1]} usa la misma bandera que {b[1]}, así que no sale en los quiz.',
                f'{a[2]} führt dieselbe Flagge wie {b[2]}, kommt daher in Quiz nicht vor.',
                f'{a[3]} usa a mesma bandeira que {b[3]}, por isso não cai nos quizzes.']
    if found:
        return found
    m = re.fullmatch(r'The naval ensign of (.+)\.', text)
    if m:
        w = of(country(m[1]))
        return [f'Le pavillon naval {w[0]}.', f'La enseña naval {w[1]}.', f'Die Seekriegsflagge {w[2]}.', f'O pavilhão naval {w[3]}.']
    m = re.fullmatch(r'The standard of the President of (.+)\.', text)
    if m:
        w = of(SHORT_FORM.get(m[1]) or country(m[1]))
        return [f'L’étendard du président {w[0]}.', f'El estandarte del presidente {w[1]}.', f'Die Standarte des Präsidenten {w[2]}.', f'O estandarte do presidente {w[3]}.']
    m = re.fullmatch(r"The (.+)'s standard\.", text)
    if m and known(m[1]):
        out = []
        for i, lang in enumerate(LANGS):
            royal = known(m[1])[i]
            start = next(s for s in ROYAL[lang] if royal.startswith(s))
            out.append(STANDARD[i] + ROYAL[lang][start] + royal[len(start):] + '.')
        return out
    m = re.fullmatch(r'Split from (.+) in (\d+)\.', text)
    if m:
        w = known(m[1]) or [m[1]] * 4
        return [elide(f'Séparé de {w[0]} en {m[2]}.'), f'Se separó de {w[1]} en {m[2]}.', f'{m[2]} von {w[2]} abgetrennt.', f'Separou-se de {w[3]} em {m[2]}.']
    m = re.fullmatch(r'Signal flag (.)\. On its own: .+', text)
    if m:
        w = TEXTS['signals'][m[1]]
        return [f'Pavillon {m[1]}. Seul : {w[0]}', f'Bandera {m[1]}. Sola: {w[1]}', f'Signalflagge {m[1]}. Allein: {w[2]}', f'Bandeira {m[1]}. Sozinha: {w[3]}']
    m = re.fullmatch(r'Numeral pennant (\d) .+', text)
    if m:
        return [f'Flamme numérique {m[1]}.', f'Gallardete numeral {m[1]}.', f'Zahlenwimpel {m[1]}.', f'Galhardete numeral {m[1]}.']
    m = re.fullmatch(r'Repeats the (first|second|third|fourth) flag of the same kind higher up in the hoist\.', text)
    if m:
        w = {'first': ('le premier', 'la primera', 'erste', 'a primeira'), 'second': ('le deuxième', 'la segunda', 'zweite', 'a segunda'),
             'third': ('le troisième', 'la tercera', 'dritte', 'a terceira'), 'fourth': ('le quatrième', 'la cuarta', 'vierte', 'a quarta')}[m[1]]
        return [f'Répète {w[0]} pavillon du même type placé plus haut.', f'Repite {w[1]} bandera del mismo tipo situada más arriba.',
                f'Wiederholt die {w[2]} Flagge derselben Art weiter oben.', f'Repete {w[3]} bandeira do mesmo tipo mais acima.']
    return None


def title_of(text, pack_name=None):
    if text in TEXTS['titles']:
        return TEXTS['titles'][text]
    return pack_title(text, country) or (pack_subtitle(text, pack_name) if pack_name else None)


def spaced(lang, text):
    """French puts a space that doesn't break before ; : ? ! % » and after «."""
    return re.sub(r' (?=[?!;:»%])', '\u00a0', text).replace('« ', '«\u00a0') if lang == 'fr' else text


BREAKS = {w.replace('|', ''): w.replace('|', '\u00ad') for w in (HERE / 'german_breaks.txt').read_text().split('\n') if w and w[0] != '#'}


def breakable(lang, text):
    """German words that are too long for the small widget, with soft hyphens to break at."""
    if lang != 'de':
        return text
    text = re.sub(r'\w+', lambda m: BREAKS.get(m[0], m[0]), text)
    long = [w for w in re.findall(r'[\w]+', text) if len(w) > 20]
    if long:
        raise SystemExit(f'Too long for the small widget: {long} (add it to german_breaks.txt)')
    return text


# Words that don't matter in a typed answer. "" is for every pack; the rest by the English word a pack ignores.
IGNORED = {
    'fr': {'': 'le la les l un une de du des d', 'provinces': 'province', 'states': 'état', 'county': 'comté comitat', 'counties': 'comté comitat', 'regions': 'région',
           'region': 'région', 'republic': 'république', 'departments': 'département', 'kingdom': 'royaume', 'state': 'état', 'province': 'province',
           'municipality': 'commune', 'autonomous': 'autonome', 'flag': 'drapeau pavillon', 'territories': 'territoire', 'territory': 'territoire', 'city': 'ville',
           'cities': 'ville', 'free': 'libre', 'oblast': 'oblast', "people's": 'populaire', 'district': 'district', 'royal': 'royal royale', 'standard': 'étendard',
           'federal': 'fédéral fédérale', 'canton': 'canton', 'governorates': 'gouvernorat', 'ensign': 'pavillon enseigne', 'islands': 'îles île', 'soviet': 'soviétique',
           'socialist': 'socialiste', 'grand': 'grand', 'community': 'communauté', 'parish': 'paroisse', 'principality': 'principauté', 'empire': 'empire',
           'president': 'président', 'presidential': 'présidentiel', 'navy': 'marine', 'king': 'roi', 'sultanate': 'sultanat', 'duchy': 'duché', 'krai': 'kraï'},
    'es': {'': 'el la los las un una de del', 'provinces': 'provincia', 'states': 'estado', 'county': 'condado', 'counties': 'condado', 'regions': 'región', 'region': 'región',
           'republic': 'república', 'departments': 'departamento', 'kingdom': 'reino', 'state': 'estado', 'province': 'provincia', 'municipality': 'municipio',
           'autonomous': 'autónomo autónoma', 'flag': 'bandera', 'territories': 'territorio', 'territory': 'territorio', 'city': 'ciudad', 'cities': 'ciudad',
           'free': 'libre', 'oblast': 'óblast', "people's": 'popular', 'district': 'distrito', 'royal': 'real', 'standard': 'estandarte', 'federal': 'federal',
           'canton': 'cantón', 'governorates': 'gobernación', 'ensign': 'enseña', 'islands': 'islas isla', 'soviet': 'soviética', 'socialist': 'socialista',
           'grand': 'gran', 'community': 'comunidad', 'parish': 'parroquia', 'principality': 'principado', 'empire': 'imperio', 'president': 'presidente',
           'presidential': 'presidencial', 'navy': 'armada marina', 'king': 'rey', 'sultanate': 'sultanato', 'duchy': 'ducado', 'krai': 'krai'},
    'de': {'': 'der die das des dem den von vom', 'provinces': 'provinz', 'states': 'staat bundesstaat', 'county': 'bezirk gespanschaft komitat kreis', 'counties': 'bezirk kreis komitat',
           'regions': 'region', 'region': 'region', 'republic': 'republik', 'departments': 'departamento', 'kingdom': 'königreich', 'state': 'staat', 'province': 'provinz',
           'municipality': 'gemeinde bezirk', 'autonomous': 'autonome autonomer', 'flag': 'flagge fahne', 'territories': 'territorium', 'territory': 'territorium gebiet',
           'city': 'stadt', 'cities': 'stadt', 'free': 'freie freies', 'oblast': 'oblast', "people's": 'volksrepublik', 'district': 'distrikt', 'royal': 'königliche',
           'standard': 'standarte', 'federal': 'föderale', 'canton': 'kanton', 'governorates': 'gouvernement', 'ensign': 'flagge', 'islands': 'inseln insel',
           'soviet': 'sowjetische', 'socialist': 'sozialistische', 'grand': 'groß', 'community': 'gemeinschaft', 'parish': 'gemeinde', 'principality': 'fürstentum',
           'empire': 'reich', 'president': 'präsident', 'presidential': 'präsidenten', 'navy': 'marine', 'king': 'könig', 'sultanate': 'sultanat', 'duchy': 'herzogtum', 'krai': 'region'},
    'pt': {'': 'o a os as um uma de do da dos das', 'provinces': 'província', 'states': 'estado', 'county': 'condado', 'counties': 'condado', 'regions': 'região', 'region': 'região',
           'republic': 'república', 'departments': 'departamento', 'kingdom': 'reino', 'state': 'estado', 'province': 'província', 'municipality': 'município',
           'autonomous': 'autônomo autônoma', 'flag': 'bandeira', 'territories': 'território', 'territory': 'território', 'city': 'cidade', 'cities': 'cidade',
           'free': 'livre', 'oblast': 'oblast', "people's": 'popular', 'district': 'distrito', 'royal': 'real', 'standard': 'estandarte', 'federal': 'federal',
           'canton': 'cantão', 'governorates': 'governadoria', 'ensign': 'pavilhão', 'islands': 'ilhas ilha', 'soviet': 'soviética', 'socialist': 'socialista',
           'grand': 'grão', 'community': 'comunidade', 'parish': 'paróquia', 'principality': 'principado', 'empire': 'império', 'president': 'presidente',
           'presidential': 'presidencial', 'navy': 'marinha', 'king': 'rei', 'sultanate': 'sultanato', 'duchy': 'ducado', 'krai': 'krai'},
}

# Packs where those words tell two flags apart (Chiayi's city and its county), so only "" is ignored.
WORDS_MATTER = ['tw-counties-cities', 'mx-states']


def packs():
    for file in sorted((APP / 'assets/packs').glob('*.json')):
        data = json.loads(file.read_text())
        if isinstance(data, dict) and 'regions' in data:
            yield data


def widget():
    """The widgets' words. Flags keep the names they have in the app, unless the widget's is shorter."""
    words = json.loads((HERE / 'widget.json').read_text())
    facts = json.loads((HERE / 'facts.json').read_text())
    source = json.loads((Path(__file__).parent / 'flag-facts.json').read_text())['flags']
    daily = json.loads((APP / 'assets/packs/flag-of-the-day.json').read_text())
    target = APP / 'targets/widget'
    in_packs = {}
    for pack in packs():
        for region in pack['regions']:
            if region.get('flag', {}).get('asset'):
                in_packs.setdefault(region['flag']['asset'], []).append((pack['id'], region['name']))

    def called(name, asset):
        pack = next((p for p, n in in_packs[asset] if n == name), None)
        return (None if pack else LABELS.get(name)) or name_of(re.sub('^President, ', 'President of ', name), pack) or [name] * 4

    missing = [fact for *_, fact, _ in source if fact not in facts]
    missing += [of for *_, of in source if of and not (LABELS.get(of) or label(of, known, of_country))]
    if missing:
        print(*missing[:20], sep='\n')
        raise SystemExit(f'{len(missing)} facts or labels have no translation')

    for i, lang in enumerate(LANGS):
        rows = {asset: [breakable(lang, words) for words in
                        (called(name, asset)[i], spaced(lang, (LABELS.get(of) or label(of, known, of_country))[i]) if of else '', spaced(lang, facts[fact][i]))]
                for name, asset, _, _, _, fact, of in source}
        names = {'flag_' + re.sub('[^A-Za-z0-9]', '_', flag['asset']): (name_of(flag['name'], flag['packID']) or [flag['name']] * 4)[i] for flag in daily}
        data = {'words': {k: spaced(lang, v[i]) for k, v in words['words'].items()}, 'names': names, 'facts': rows}
        (target / f'assets/words-{lang}.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    unit = lambda text: {'stringUnit': {'state': 'translated', 'value': text}}  # noqa: E731
    codes = {'fr': 'fr', 'es': 'es', 'de': 'de', 'pt': 'pt-BR'}
    strings = {k: {'extractionState': 'manual', 'localizations': {'en': unit(k), **{codes[lang]: unit(spaced(lang, v[i])) for i, lang in enumerate(LANGS)}}}
               for k, v in words['system'].items()}
    (target / 'Localizable.xcstrings').write_text(json.dumps({'sourceLanguage': 'en', 'strings': strings, 'version': '1.0'}, ensure_ascii=False, indent=2) + '\n')
    print(f'the widgets: {len(source)} facts')


def main():
    names, titles, notes, aliases = ({} for _ in range(4))
    missing, same, ignored = [], {}, set()

    def put(into, key, words):
        if words is None:
            missing.append(key)
        elif key in into and into[key] != words:
            raise SystemExit(f'{key!r} has two translations: {into[key]} and {words}')
        else:
            into[key] = words

    for pack in packs():
        put(titles, pack['title'], title_of(pack['title']))
        if pack.get('subtitle'):
            put(titles, pack['subtitle'], title_of(pack['subtitle'], pack['title']))
        ignored |= set(pack.get('ignoredWords', []))
        for text in filter(None, [pack.get('flagNote'), pack.get('disputedNote'), *(r.get('note') for r in pack['regions'])]):
            put(notes, text, note_of(text))
        for region in pack['regions']:
            name = region['name']
            words = name_of(name, pack['id'])
            if words is None:
                same.setdefault(pack['id'], []).append(name)
                continue
            key = name if name not in names or names[name] == words else f'{pack["id"]}|{name}'
            names[key] = words
            if name in OTHER:
                aliases[name] = OTHER[name]
    for section in json.loads((APP / 'assets/packs/catalog.json').read_text())['sections']:
        put(titles, section['title'], title_of(section['title']))

    if '--names' in sys.argv:
        for pack, untouched in same.items():
            print(f'{pack}: {" | ".join(untouched)}')
    if missing:
        print(*sorted(set(missing)), sep='\n')
        raise SystemExit(f'{len(set(missing))} titles or notes have no translation')

    # A name kept in one pack but translated in another needs saying (Luxembourg the province …).
    out = APP / 'src/i18n/places'
    out.mkdir(parents=True, exist_ok=True)
    for i, lang in enumerate(LANGS):
        data = {
            'names': {k: v[i] for k, v in sorted(names.items()) if v[i] != k},
            'aliases': {k: v[i] for k, v in sorted(aliases.items()) if v[i]},
            'titles': {k: spaced(lang, v[i]) for k, v in sorted(titles.items())},
            'notes': {k: spaced(lang, v[i]) for k, v in sorted(notes.items()) if v[i] != k},
            'ignored': {k: v.split() for k, v in IGNORED[lang].items() if not k or k in ignored}
            | {pack: IGNORED[lang][''].split() for pack in WORDS_MATTER},
        }
        (out / f'{lang}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
        print(f'{lang}: {len(data["names"])} names, {len(titles)} titles, {len(notes)} notes')
    unused = set(TEXTS['notes']) - set(notes) | set(TEXTS['titles']) - set(titles)
    if unused:
        print('Not used any more:', *sorted(unused), sep='\n  ')
    widget()


if __name__ == '__main__':
    main()
