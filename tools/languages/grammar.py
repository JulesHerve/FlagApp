"""'of France' in the four languages: de la, de, von/der, da …"""
import re

FR_BARE = set('Bahreïn Chypre Cuba Djibouti Haïti Israël Madagascar Malte Maurice Oman Singapour Taïwan Brunei Tonga Grenade Sao\u00a0Tomé-et-Principe Saint-Christophe-et-Niévès Trinité-et-Tobago'.split()) | {'Sao Tomé-et-Principe', 'Chypre du Nord', 'Saint-Marin', 'Andorre', 'Monaco', 'Jersey', 'Guernesey', 'Kiribati', 'Hong Kong', 'Macao', 'Wallis-et-Futuna', 'Gibraltar', 'Porto Rico'}
FR_MASC = set('Bangladesh Botswana Brésil Chili Gabon Ghana Guatemala Guyana Kazakhstan Kenya Kirghizstan Liberia Malawi Mexique Monténégro Mozambique Myanmar Nigeria Pakistan Panama Paraguay Pérou Portugal Rwanda Salvador Somaliland Soudan Suriname Tadjikistan Togo Turkménistan Vanuatu Venezuela Yémen Zimbabwe Danemark Canada Honduras Japon Maroc Royaume-Uni Cambodge Laos Népal Bhoutan Liban Congo Cameroun Burundi Bénin Mali Niger Tchad Sénégal Lesotho Nicaragua Belize Koweït Qatar Kosovo Liechtenstein Luxembourg Vietnam Groenland Cap-Vert Caucase Québec'.split()) | {'Burkina Faso', 'Costa Rica', 'Pays de Galles', 'Timor oriental', 'Soudan du Sud', 'Sri Lanka', 'Viêt Nam du Sud', 'Yémen du Sud'}
FR_PLURAL = {'Fidji', 'Maldives', 'Seychelles', 'Palaos', 'Philippines', 'Bahamas', 'Émirats arabes unis', 'États-Unis', 'Îles Salomon', 'Tonga', 'Pays-Bas', 'Comores', 'Balkans', 'Îles Cook'}
ES = {'Países Bajos': 'de los Países Bajos', 'Cáucaso': 'del Cáucaso', 'Balcanes': 'de los Balcanes', 'Comoras': 'de las Comoras', 'India': 'de la India', 'Bahamas': 'de las Bahamas', 'Islas Salomón': 'de las Islas Salomón', 'Reino Unido': 'del Reino Unido',
      'Emiratos Árabes Unidos': 'de los Emiratos Árabes Unidos', 'Estados Unidos': 'de los Estados Unidos', 'Maldivas': 'de las Maldivas',
      'República Dominicana': 'de la República Dominicana', 'República Centroafricana': 'de la República Centroafricana',
      'República Democrática del Congo': 'de la República Democrática del Congo'}
DE = {'Mongolei': 'der', 'Schweiz': 'der', 'Krim': 'der', 'Niederlande': 'der', 'Komoren': 'der', 'Kaukasus': 'des Kaukasus', 'Balkan': 'des Balkans', 'Türkei': 'der', 'Slowakei': 'der', 'Ukraine': 'der', 'Dominikanische Republik': 'der Dominikanischen Republik', 'Zentralafrikanische Republik': 'der Zentralafrikanischen Republik',
      'Demokratische Republik Kongo': 'der Demokratischen Republik Kongo', 'Jemen': 'des Jemen', 'Sudan': 'des Sudan', 'Südsudan': 'des Südsudan', 'Philippinen': 'der',
      'Malediven': 'der', 'Seychellen': 'der', 'Vereinigte Staaten': 'der Vereinigten Staaten', 'Vereinigte Arabische Emirate': 'der Vereinigten Arabischen Emirate',
      'Bahamas': 'der', 'Salomonen': 'der', 'Vereinigtes Königreich': 'des Vereinigten Königreichs', 'Republika Srpska': 'der',
      'DDR': 'der', 'Tschechoslowakei': 'der', 'Tschetschenische Republik Itschkerien': 'der Tschetschenischen Republik Itschkerien',
      'Zweite Spanische Republik': 'der Zweiten Spanischen Republik', 'Vereinigte Arabische Republik': 'der Vereinigten Arabischen Republik',
      'Staat Ostindonesien': 'des Staates Ostindonesien'}
PT_BARE = set('Angola Barbados Cuba Israel Portugal Moçambique Madagascar Malta Fiji Chipre Singapura Gana Botsuana Mianmar Omã Uganda Ruanda Palau Honduras Vanuatu Taiwan Maurício Granada Brunei Bangladesh Tonga Montenegro Djibuti Luxemburgo Liechtenstein Andorra Mônaco Jersey Guernsey Kiribati Belize'.split()) | {
    'Burkina Faso', 'São Tomé e Príncipe', 'Trinidad e Tobago', 'São Cristóvão e Névis', 'Serra Leoa', 'Cabo Verde', 'Chipre do Norte', 'San Marino', 'El Salvador', 'Timor-Leste', 'Wallis e Futuna', 'Hong Kong', 'Macau', 'Porto Rico'}
PT_MASC = set('Azerbaijão Brasil Chile Egito Gabão Haiti Cazaquistão Quênia Quirguistão Malaui México Paquistão Panamá Paraguai Peru Sudão Suriname Tajiquistão Togo Turcomenistão Uzbequistão Iêmen Zimbábue Japão Canadá Marrocos Barein Nepal Butão Líbano Iraque Irã Camboja Laos Vietnã Kuwait Catar Benin Mali Níger Chade Senegal Burundi Congo Lesoto Uruguai Equador Cáucaso Kosovo'.split()) | {
    'Afeganistão', 'Alto Volta', 'Iêmen do Sul', 'Reino Unido', 'Sri Lanka', 'Sudão do Sul', 'Vietnã do Sul', 'País de Gales'}
PT_PLURAL = {'Maldivas': 'das', 'Seicheles': 'das', 'Seychelles': 'das', 'Filipinas': 'das', 'Bahamas': 'das', 'Ilhas Salomão': 'das', 'Emirados Árabes Unidos': 'dos', 'Estados Unidos': 'dos', 'Camarões': 'dos', 'Países Baixos': 'dos', 'Comores': 'das', 'Bálcãs': 'dos', 'Ilhas Cook': 'das'}


def of(names):
    """[fr, es, de, pt] names of a country → 'of' it in each."""
    fr, es, de, pt = names
    if fr in FR_PLURAL:
        f = 'des ' + fr
    elif fr in FR_BARE:
        f = ('d’' if re.match('[AEÉIO]', fr) else 'de ') + fr
    elif re.match('[AEÉÎIOU]|Haï', fr):
        f = 'de l’' + fr
    elif fr in FR_MASC:
        f = 'du ' + fr
    elif re.match('Île', fr):
        f = 'de l’' + fr
    else:
        f = 'de la ' + fr
    if re.match('État ', fr):
        f = 'de l’' + fr
    e = ES.get(es) or ('de la ' if re.match('(Segunda )?República', es) else 'del ' if es.startswith('Estado ') else 'de ') + es
    g = DE.get(de)
    g = f'von {de}' if g is None else (f'{g} {de}' if ' ' not in g else g)
    if pt in PT_PLURAL:
        p = f'{PT_PLURAL[pt]} {pt}'
    elif pt in PT_BARE:
        p = f'de {pt}'
    elif pt in PT_MASC or pt.startswith('Estado '):
        p = f'do {pt}'
    else:
        p = f'da {pt}'
    return [f, e, g, p]


def of_short(name):
    """French without the article where it can go: "Commune de Slovénie", but "Commune du Japon"."""
    full = of([name, '', '', ''])[0]
    if name.startswith('République') or name.startswith('Île'):
        return full
    return full.replace('de la ', 'de ', 1).replace('de l’', 'd’', 1) if full.startswith(('de la ', 'de l’')) else full


IN = {'Türkei': 'in der Türkei', 'Slowakei': 'in der Slowakei', 'Ukraine': 'in der Ukraine', 'Mongolei': 'in der Mongolei', 'Schweiz': 'in der Schweiz',
      'Dominikanische Republik': 'in der Dominikanischen Republik', 'Zentralafrikanische Republik': 'in der Zentralafrikanischen Republik',
      'Demokratische Republik Kongo': 'in der Demokratischen Republik Kongo', 'Jemen': 'im Jemen', 'Sudan': 'im Sudan', 'Südsudan': 'im Südsudan', 'Irak': 'im Irak',
      'Kaukasus': 'im Kaukasus', 'Balkan': 'auf dem Balkan', 'Krim': 'auf der Krim', 'Vereinigtes Königreich': 'im Vereinigten Königreich', 'Vereinigte Staaten': 'in den Vereinigten Staaten',
      'Vereinigte Arabische Emirate': 'in den Vereinigten Arabischen Emiraten', 'Niederlande': 'in den Niederlanden', 'Philippinen': 'auf den Philippinen',
      'Salomonen': 'auf den Salomonen', 'Komoren': 'auf den Komoren', 'Malediven': 'auf den Malediven', 'Seychellen': 'auf den Seychellen', 'Bahamas': 'auf den Bahamas',
      'Jersey': 'auf Jersey', 'Guernsey': 'auf Guernsey', 'Malta': 'auf Malta', 'Cabo Verde': 'auf Kap Verde'}


def in_german(name):
    return IN.get(name, f'in {name}')
