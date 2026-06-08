/**
 * Reusable client-side Turkish profanity and argo filter
 * Matches the server-side validator logic exactly.
 */
export const clientHasProfanity = (text: string): boolean => {
  if (!text) return false;

  // 1. Normalize Turkish characters to English equivalents and lowercase
  const normalized = text.toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u');

  // Words that we want to check with loose spacing/punctuation rules.
  const badWordsList = [
    'am', 'ami', 'amin', 'amina', 'amini', 'amcik', 'amk', 'amq',
    'sik', 'siki', 'sikis', 'siker', 'siktim', 'siktir', 'sikeyim',
    'got', 'gotu', 'gotun', 'gotune', 'gotunu', 'gotveren',
    'orospu', 'pic', 'yarrak', 'yarak', 'pezevenk', 'kahpe', 'kaltak', 'yavsak',
    'oc', 'sg'
  ];

  // Compile loose regexes that allow arbitrary punctuation and spaces between letters
  // e.g. "a.m.i" or "a m i n a" or "g_o_t"
  for (const bWord of badWordsList) {
    const letters = bWord.split('');
    const loosePattern = letters.map((l, idx) => {
      if (idx === letters.length - 1) return l;
      return `${l}[\\s._\\-*()]*`;
    }).join('');

    // Ensure it stands as a separate word, e.g., using robust regex boundaries resistant to symbol bypasses (like dot, underscore, hyphen)
    const regex = new RegExp(`(?<![a-z])${loosePattern}(?![a-z])`, 'i');
    if (regex.test(normalized)) {
      return true;
    }
  }

  // Double check stripped letters-only text for squeezed bypasses (e.g. "aminakoyayim" or "orospucocugu")
  const stripped = normalized.replace(/[^a-z]/g, '');
  const unquestionableStrippedLongs = [
    'aminakoy', 'amnakoy', 'amkoy', 'orospu', 'siktir', 'yarrak', 'yarak', 'pezevenk', 'pezavenk', 
    'gotveren', 'götveren', 'sikeyim', 'sikis', 'amcik', 'amcık', 'gotsiken', 'yavsak', 'kahpe', 
    'kaltak', 'picler', 'picle', 'sikicem', 'sikersin', 'sikert', 'amciklar', 'orospuclari'
  ];

  for (const phrase of unquestionableStrippedLongs) {
    if (stripped.includes(phrase)) {
      return true;
    }
  }

  return false;
};
