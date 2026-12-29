/**
 * A basic filter for the one thing players can type and others see: a private league's name.
 * Whole words only (with their plurals), in the app's five languages, so Scunthorpe, Essex and
 * "class" are fine. It stops the obvious, not everything: only people with a league's code see it.
 */
const WORDS = new Set([
  // English
  'anal', 'anus', 'arse', 'arsehole', 'ass', 'asshole', 'bastard', 'bitch', 'bollocks', 'boner', 'bullshit', 'chink', 'cock',
  'cum', 'cunt', 'dick', 'dickhead', 'dildo', 'fag', 'faggot', 'fuck', 'fucker', 'fucking', 'fucked', 'gook',
  'hitler', 'jizz', 'kike', 'kkk', 'motherfucker', 'nazi', 'nigga', 'nigger', 'paedo', 'paki', 'pedo', 'penis', 'piss', 'porn',
  'prick', 'pussy', 'rape', 'rapist', 'retard', 'shit', 'shite', 'shitty', 'slut', 'spastic', 'spic', 'tits', 'tranny', 'twat',
  'vagina', 'wank', 'wanker', 'whore',
  // French
  'batard', 'bougnoule', 'connard', 'connasse', 'couille', 'encule', 'merde', 'negre', 'pede', 'putain', 'pute', 'salope',
  // Spanish
  'cabron', 'gilipollas', 'joder', 'maricon', 'mierda', 'pendejo', 'polla', 'puta', 'puto', 'verga',
  // German
  'arsch', 'arschloch', 'fick', 'ficken', 'fotze', 'hure', 'hurensohn', 'kanake', 'schlampe', 'scheisse', 'schwuchtel', 'wichser',
  // Portuguese
  'bicha', 'buceta', 'cacete', 'caralho', 'foda', 'foder', 'merda', 'porra', 'viado',
]);

const LOOKALIKES: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };

const known = (word: string) => WORDS.has(word) || (word.endsWith('s') && WORDS.has(word.slice(0, -1))) || (word.endsWith('es') && WORDS.has(word.slice(0, -2)));

/** The words in a text, and any spelled out one letter at a time ("s h i t") as one. */
function wordsIn(text: string): string[] {
  const words = text.split(/[^a-z]+/).filter(Boolean);
  let spelled = '';
  for (const word of [...words, '  ']) {
    if (word.length === 1) spelled += word;
    else if (spelled) {
      words.push(spelled);
      spelled = '';
    }
  }
  return words;
}

/** Whether a name has a rude word in it, seeing through accents, "sh1t" and "s h i t". */
export function isRude(text: string): boolean {
  // Accents off. The marks are spelled out because not every JS engine supports \p{M}.
  const plain = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  const read = plain.replace(/[013457@$!]/g, (sign) => LOOKALIKES[sign]);
  return [...wordsIn(plain), ...wordsIn(read)].some(known);
}
