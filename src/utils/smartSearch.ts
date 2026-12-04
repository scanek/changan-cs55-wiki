// Smart bilingual (Russian + English) search utility with stemming, synonyms,
// Cyrillic/Latin homoglyph code normalization, and relevance scoring.

const CYR_TO_LAT_MAP: Record<string, string> = {
  'а': 'a',
  'в': 'b',
  'е': 'e',
  'ё': 'e',
  'к': 'k',
  'м': 'm',
  'н': 'h',
  'о': 'o',
  'р': 'p',
  'с': 'c',
  'т': 't',
  'у': 'y',
  'х': 'x',
};

const CYR_TRANSLIT_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'c',
  ч: 'c',
  ш: 's',
  щ: 's',
  ы: 'y',
  э: 'e',
  ю: 'u',
  я: 'y',
};

function translitCode(text: string): string {
  const lower = text.toLowerCase().trim();
  let mapped = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    mapped += CYR_TRANSLIT_MAP[ch] ?? ch;
  }
  return mapped.replace(/[\s\-_/]+/g, '');
}

const RU_STOPWORDS = new Set([
  'где',
  'стоит',
  'находится',
  'какой',
  'какая',
  'какие',
  'какое',
  'отвечает',
  'ответственный',
  'за',
  'на',
  'в',
  'во',
  'для',
  'от',
  'по',
  'и',
  'или',
  'не',
  'нет',
  'работает',
  'сгорел',
  'перегорел',
  'поискать',
  'найти',
  'поиск',
  'чек',
  'проверить',
]);

// Groups of automotive stems/terms treated as synonyms during search.
// Kept focused on genuine equivalents to avoid noisy false positives.
const SYNONYM_GROUPS: string[][] = [
  ['обогрев', 'подогрев', 'нагрев', 'обогревател'],
  ['лобов', 'ветров'],
  ['стекл', 'стекол'],
  ['дворник', 'стеклоочистител'],
  ['щетк', 'щеток'],
  ['прикуривател', 'розетк'],
  ['клаксон', 'сигнал', 'гудок'],
  ['печк', 'отопител'],
  ['магнитол', 'шгу', 'мультимед'],
  ['акб', 'аккумулятор', 'аккумуляторн'],
  ['ручник', 'epb', 'epbi'],
  ['обд', 'obd', 'obd2', 'obdii'],
  ['люк', 'панорам'],
  ['птф', 'противотуман'],
  ['дхо', 'ходов'],
  ['лаунч', 'launch', 'x431', 'thinkdiag', 'diagzone'],
  ['адаптац', 'калибровк', 'обучен'],
  ['развал', 'кастор', 'caster', 'camber'],
  ['салон', 'интерьер'],
  ['моторн', 'подкапотн', 'капот'],
  ['багажник', 'багажн'],
  ['фар', 'головн'],
  ['сайлент', 'сайлентблок'],
  ['стаб', 'стабилизатор'],
];

const SYNONYM_MAP = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
  for (const term of group) {
    const existing = SYNONYM_MAP.get(term) || [];
    for (const other of group) {
      if (!existing.includes(other)) {
        existing.push(other);
      }
    }
    SYNONYM_MAP.set(term, existing);
  }
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[-–—/\\()[\]{}:;.,!?«»"'`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCodeText(text: string): string {
  const lower = text.toLowerCase().trim();
  let mapped = '';
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    mapped += CYR_TO_LAT_MAP[ch] ?? ch;
  }
  return mapped.replace(/[\s\-_/]+/g, '').toUpperCase();
}

const MULTI_CHAR_SUFFIXES = [
  'остями',
  'остям',
  'остью',
  'ества',
  'ество',
  'еств',
  'ами',
  'ями',
  'ого',
  'его',
  'ому',
  'ему',
  'ими',
  'ыми',
  'ться',
  'ых',
  'их',
  'ов',
  'ев',
  'ей',
  'ой',
  'ом',
  'ем',
  'ах',
  'ях',
  'ам',
  'ям',
  'ия',
  'ья',
  'ье',
  'ью',
  'ие',
  'ые',
  'ая',
  'яя',
  'ое',
  'ее',
  'ий',
  'ый',
  'ую',
  'юю',
  'ть',
  'ти',
];

const SINGLE_CHAR_SUFFIXES = ['а', 'я', 'о', 'е', 'у', 'ю', 'ы', 'и', 'ь'];

export function stemRu(word: string): string {
  if (word.length <= 3 || !/[а-я]/.test(word)) {
    return word;
  }

  for (const suffix of MULTI_CHAR_SUFFIXES) {
    if (word.endsWith(suffix) && word.length - suffix.length >= 3) {
      return word.slice(0, -suffix.length);
    }
  }

  for (const suffix of SINGLE_CHAR_SUFFIXES) {
    if (word.endsWith(suffix) && word.length - 1 >= 3) {
      return word.slice(0, -1);
    }
  }

  return word;
}

export interface PreparedQuery {
  rawLower: string;
  normalized: string;
  normalizedCode: string;
  tokenVariants: string[][];
}

export function prepareQuery(query: string): PreparedQuery | null {
  const rawLower = query.toLowerCase().replace(/ё/g, 'е').trim();
  if (!rawLower) return null;

  const normalized = normalizeSearchText(query);
  const normalizedCode = normalizeCodeText(query);
  const rawTokens = normalized.split(' ').filter(Boolean);
  if (rawTokens.length === 0) return null;

  const meaningfulTokens = rawTokens.filter((t) => !RU_STOPWORDS.has(t));
  const tokensToUse = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

  const tokenVariants: string[][] = tokensToUse.map((token) => {
    const variants = new Set<string>();
    variants.add(token);

    const stemmed = stemRu(token);
    variants.add(stemmed);

    const directSyns = SYNONYM_MAP.get(token);
    if (directSyns) {
      directSyns.forEach((s) => variants.add(s));
    }

    const stemmedSyns = SYNONYM_MAP.get(stemmed);
    if (stemmedSyns) {
      stemmedSyns.forEach((s) => variants.add(s));
    }

    // Add ASCII/Latin homoglyph & phonetic translit variants for codes (e.g. "с09", "р0300", "сб03", "дф31")
    const codeVar = normalizeCodeText(token).toLowerCase();
    if (codeVar && codeVar !== token && /^[a-z0-9]{2,12}$/.test(codeVar)) {
      variants.add(codeVar);
    }
    if (/\d/.test(token) && /[а-я]/.test(token)) {
      const translitVar = translitCode(token);
      if (translitVar && /^[a-z0-9]{2,12}$/.test(translitVar)) {
        variants.add(translitVar);
      }
    }

    return Array.from(variants);
  });

  return {
    rawLower,
    normalized,
    normalizedCode,
    tokenVariants,
  };
}

function containsVariant(haystack: string, variant: string, isCodeField: boolean = false): boolean {
  if (!variant) return false;
  if (isCodeField) {
    return variant.length >= 2 ? haystack.includes(variant) : false;
  }
  if (variant.length <= 2) {
    const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|[^a-zа-я0-9])${escaped}(?:$|[^a-zа-я0-9])`);
    return regex.test(haystack);
  }
  if (variant.length <= 5) {
    const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|[^a-zа-я0-9])${escaped}`);
    return regex.test(haystack);
  }
  return haystack.includes(variant);
}

/**
 * Scores a candidate record against a prepared query.
 * Returns 0 if any required token fails to match, otherwise a positive relevance score.
 */
export function scorePreparedMatch(
  pq: PreparedQuery,
  primaryNorm: string,
  secondaryNorm: string = '',
  codeNormUpper: string = ''
): number {
  let score = 0;

  if (codeNormUpper && pq.normalizedCode) {
    if (codeNormUpper === pq.normalizedCode) {
      score += 1000;
    } else if (codeNormUpper.includes(pq.normalizedCode)) {
      score += 450;
    }
  }

  if (pq.normalized && primaryNorm.includes(pq.normalized)) {
    score += 300;
  } else if (pq.normalized && secondaryNorm && secondaryNorm.includes(pq.normalized)) {
    score += 140;
  }

  const combined = secondaryNorm ? `${primaryNorm} ${secondaryNorm}` : primaryNorm;
  const codeLower = codeNormUpper ? codeNormUpper.toLowerCase() : '';

  for (const variants of pq.tokenVariants) {
    let matchedPrimary = false;
    let matchedSecondary = false;
    let matchedCode = false;

    for (const v of variants) {
      if (codeLower && containsVariant(codeLower, v, true)) {
        matchedCode = true;
      }
      if (containsVariant(primaryNorm, v)) {
        matchedPrimary = true;
        break;
      }
      if (secondaryNorm && containsVariant(secondaryNorm, v)) {
        matchedSecondary = true;
      }
    }

    if (!matchedPrimary && !matchedSecondary && !matchedCode) {
      // Fallback: check combined boundary-spanning matches only if not matched individually
      const matchedCombined = variants.some((v) => containsVariant(combined, v));
      if (!matchedCombined) {
        return 0;
      }
    }

    if (matchedCode) score += 120;
    if (matchedPrimary) score += 60;
    else if (matchedSecondary) score += 25;
  }

  return score > 0 ? score : 1;
}
