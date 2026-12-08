// Deterministic Devanagari -> Hinglish (Roman Hindi/Urdu) engine
// plus cached chunked translation & language-mapping helpers.
import type { QuranEncTranslationEdition } from './types';

const CONS_BASE: Record<string, string> = {
  '\u0915': 'k',
  '\u0916': 'kh',
  '\u0917': 'g',
  '\u0918': 'gh',
  '\u0919': 'ng',
  '\u091A': 'ch',
  '\u091B': 'chh',
  '\u091C': 'j',
  '\u091D': 'jh',
  '\u091E': 'ny',
  '\u091F': 't',
  '\u0920': 'th',
  '\u0921': 'd',
  '\u0922': 'dh',
  '\u0923': 'n',
  '\u0924': 't',
  '\u0925': 'th',
  '\u0926': 'd',
  '\u0927': 'dh',
  '\u0928': 'n',
  '\u0929': 'n',
  '\u092A': 'p',
  '\u092B': 'ph',
  '\u092C': 'b',
  '\u092D': 'bh',
  '\u092E': 'm',
  '\u092F': 'y',
  '\u0930': 'r',
  '\u0931': 'r',
  '\u0932': 'l',
  '\u0933': 'l',
  '\u0934': 'l',
  '\u0935': 'v',
  '\u0936': 'sh',
  '\u0937': 'sh',
  '\u0938': 's',
  '\u0939': 'h',
};

const NUKTA_MAP: Record<string, string> = {
  '\u0915': 'q',
  '\u0916': 'kh',
  '\u0917': 'gh',
  '\u091C': 'z',
  '\u0921': 'r',
  '\u0922': 'rh',
  '\u092B': 'f',
  '\u092F': 'y',
  '\u0939': 'h',
};

const PRECOMPOSED_NUKTA: Record<string, string> = {
  '\u0958': '\u0915\u093C',
  '\u0959': '\u0916\u093C',
  '\u095A': '\u0917\u093C',
  '\u095B': '\u091C\u093C',
  '\u095C': '\u0921\u093C',
  '\u095D': '\u0922\u093C',
  '\u095E': '\u092B\u093C',
  '\u095F': '\u092F\u093C',
};

const INDEP_VOWELS: Record<string, string> = {
  '\u0905': 'a',
  '\u0906': 'aa',
  '\u0907': 'i',
  '\u0908': 'ee',
  '\u0909': 'u',
  '\u090A': 'oo',
  '\u090B': 'ri',
  '\u090D': 'e',
  '\u090E': 'e',
  '\u090F': 'e',
  '\u0910': 'ai',
  '\u0911': 'o',
  '\u0912': 'o',
  '\u0913': 'o',
  '\u0914': 'au',
};

const MATRAS: Record<string, string> = {
  '\u093E': 'aa',
  '\u093F': 'i',
  '\u0940': 'ee',
  '\u0941': 'u',
  '\u0942': 'oo',
  '\u0943': 'ri',
  '\u0945': 'e',
  '\u0946': 'e',
  '\u0947': 'e',
  '\u0948': 'ai',
  '\u0949': 'o',
  '\u094A': 'o',
  '\u094B': 'o',
  '\u094C': 'au',
};

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const ISLAMIC_HINGLISH_LEXICON: Record<string, string> = {
  अल्लाह: 'Allah',
  अल्लाहु: 'Allahu',
  कुरआन: "Qur'an",
  क़ुरआन: "Qur'an",
  कुरान: "Qur'an",
  क़ुरान: "Qur'an",
  मुहम्मद: 'Muhammad',
  मोहम्मद: 'Muhammad',
  इस्लाम: 'Islam',
  इस्लामी: 'Islami',
  नबी: 'Nabi',
  रसूल: 'Rasool',
  पैगंबर: 'Paighambar',
  पैग़ंबर: 'Paighambar',
  हदीस: 'Hadees',
  ह़दीस: 'Hadees',
  अहादीस: 'Ahaadees',
  सहाबा: 'Sahaba',
  सहाबी: 'Sahabi',
  सुन्नत: 'Sunnah',
  नमाज़: 'Namaz',
  नमाज: 'Namaz',
  वुज़ू: 'Wuzoo',
  वज़ू: 'Wuzoo',
  वजू: 'Wuzoo',
  रमज़ान: 'Ramzan',
  रमजान: 'Ramzan',
  ज़कात: 'Zakat',
  जकात: 'Zakat',
  हज: 'Hajj',
  हज्व: 'Hajj',
  उमरा: 'Umrah',
  उमराह: 'Umrah',
  दुआ: 'Dua',
  दुआएं: 'Duayein',
  ईमान: 'Imaan',
  तक़वा: 'Taqwa',
  जन्नत: 'Jannat',
  जहन्नम: 'Jahannam',
  कियामत: 'Qiyamat',
  क़ियामत: 'Qiyamat',
  आखिरत: 'Aakhirat',
  आख़िरत: 'Aakhirat',
  दुनिया: 'duniya',
  इबादत: 'ibaadat',
  तौबा: 'tauba',
  तफ़्सीर: 'Tafseer',
  तफसीर: 'Tafseer',
  सूरा: 'Surah',
  सूरह: 'Surah',
  आयत: 'Ayat',
  आयात: 'Ayaat',
  बिस्मिल्लाह: 'Bismillah',
  अल्हम्दुलिल्लाह: 'Alhamdulillah',
  सुब्हानल्लाह: 'SubhanAllah',
  माशाअल्लाह: 'MashaAllah',
  इंशाअल्लाह: 'InshaAllah',
  अस्तग़फ़िरुल्लाह: 'Astaghfirullah',
  अस्सलामु: 'Assalamu',
  अलैकुम: 'Alaikum',
  वअसलाम: 'Wassalam',
  शैतान: 'Shaitan',
  इब्लीस: 'Iblees',
  फ़रिश्ते: 'farishte',
  फरिश्ते: 'farishte',
  फ़रिश्ता: 'farishta',
  हलाल: 'halaal',
  हराम: 'haraam',
  शिर्क: 'shirk',
  बिदअत: "bid'at",
  रब: 'Rabb',
  रब्ब: 'Rabb',
  रहमान: 'Rahmaan',
  रहीम: 'Raheem',
  मस्जिद: 'Masjid',
  काबा: "Ka'bah",
  मक्का: 'Makkah',
  मदीना: 'Madinah',
  बुख़ारी: 'Bukhari',
  बुखारी: 'Bukhari',
  मुस्लिम: 'Muslim',
  तिर्मिज़ी: 'Tirmidhi',
  तिर्मिजी: 'Tirmidhi',
  जुमा: "Jumu'ah",
  ख़ुत्बा: 'Khutbah',
  खुत्बा: 'Khutbah',
  फ़तवा: 'Fatwa',
  फतवा: 'Fatwa',
  हक़ीक़ी: 'haqeeqi',
  हक़ीक़त: 'haqeeqat',
  तरीक़ा: 'tareeqa',
  तरीका: 'tareeqa',
  वह: 'wah',
  यह: 'yah',
  वाला: 'wala',
  वाले: 'wale',
  वाली: 'wali',
  में: 'mein',
  मैं: 'main',
  हैं: 'hain',
  हूँ: 'hoon',
  है: 'hai',
  और: 'aur',
  पर: 'par',
  से: 'se',
  को: 'ko',
  का: 'ka',
  की: 'ki',
  के: 'ke',
  कि: 'ki',
  जो: 'jo',
  तो: 'to',
  भी: 'bhi',
  ही: 'hi',
  नहीं: 'nahin',
  क्यों: 'kyun',
  क्या: 'kya',
  कैसे: 'kaise',
  खुद: 'khud',
  ख़ुद: 'khud',
  ज़ात: 'zaat',
  क़सम: 'qasam',
  सलात: 'Salaat',
  सलाम: 'Salaam',
  वही: 'wahi',
  वहि: 'wahi',
  उम्मत: 'Ummah',
  उम्मती: 'Ummati',
  शरीअत: "Shari'at",
  शरई: "Shar'i",
  फ़र्ज़: 'farz',
  फर्ज: 'farz',
  वाजिब: 'wajib',
  नफ़्ल: 'nafl',
  रोज़ा: 'Roza',
  रोजा: 'Roza',
  रोज़े: 'Roze',
  सदक़ा: 'Sadaqah',
  सदका: 'Sadaqah',
  नेकी: 'neki',
  गुनाह: 'gunaah',
  मग़फ़िरत: 'maghfirat',
  बरकत: 'barkat',
  रहमत: 'rehmat',
  हिदायत: 'hidayat',
  इल्म: 'ilm',
  आलिम: 'aalim',
  उलमा: 'ulama',
};

function normalizeNuktas(input: string): string {
  return input.replace(/[\u0958-\u095F]/g, (ch) => PRECOMPOSED_NUKTA[ch] || ch);
}

interface Unit {
  onsets: string[]; // consonants before the vowel
  vowel: string; // explicit vowel/matra OR 'a' if inherent schwa
  hasExplicitVowel: boolean;
  nasal: '' | 'n' | 'm';
  visarga: boolean;
  endsWithHalant: boolean;
  isClusterEndKeepSchwa: boolean;
}

function isConsonant(ch: string): boolean {
  return ch in CONS_BASE;
}

function isLabialConsonant(ch: string): boolean {
  return ch === '\u092A' || ch === '\u092B' || ch === '\u092C' || ch === '\u092D' || ch === '\u092E';
}

function convertDevanagariWord(rawWord: string): string {
  const normalized = normalizeNuktas(rawWord);
  if (ISLAMIC_HINGLISH_LEXICON[normalized]) {
    return ISLAMIC_HINGLISH_LEXICON[normalized];
  }
  if (ISLAMIC_HINGLISH_LEXICON[rawWord]) {
    return ISLAMIC_HINGLISH_LEXICON[rawWord];
  }

  const chars = Array.from(normalized);
  const units: Unit[] = [];
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i];

    // Independent vowel
    if (ch in INDEP_VOWELS) {
      let vowel = INDEP_VOWELS[ch];
      i++;
      let nasal: '' | 'n' | 'm' = '';
      let visarga = false;
      if (chars[i] === '\u0902' || chars[i] === '\u0901') {
        const nextC = chars[i + 1];
        nasal = nextC && isLabialConsonant(nextC) ? 'm' : 'n';
        i++;
      } else if (chars[i] === '\u0903') {
        visarga = true;
        i++;
      }
      units.push({
        onsets: [],
        vowel,
        hasExplicitVowel: true,
        nasal,
        visarga,
        endsWithHalant: false,
        isClusterEndKeepSchwa: false,
      });
      continue;
    }

    // Consonant cluster + vowel
    if (isConsonant(ch)) {
      const onsets: string[] = [];
      let endsWithHalant = false;
      let lastClusterPair = '';

      while (i < chars.length && isConsonant(chars[i])) {
        const base = chars[i];
        let rom = CONS_BASE[base];
        i++;

        // Handle nukta
        if (chars[i] === '\u093C') {
          rom = NUKTA_MAP[base] || rom;
          i++;
        }

        // Known conjuncts: क्ष, त्र, ज्ञ, श्र
        if (
          onsets.length > 0 &&
          lastClusterPair === '\u0915' &&
          base === '\u0937'
        ) {
          onsets[onsets.length - 1] = 'ksh';
        } else if (
          onsets.length > 0 &&
          lastClusterPair === '\u091C' &&
          base === '\u091E'
        ) {
          onsets[onsets.length - 1] = 'gy';
        } else {
          onsets.push(rom);
        }

        if (chars[i] === '\u094D') {
          // Halant
          lastClusterPair = base;
          i++;
          // Check ZWNJ / ZWJ
          if (chars[i] === '\u200C' || chars[i] === '\u200D') i++;
          if (i < chars.length && isConsonant(chars[i])) {
            continue;
          } else {
            endsWithHalant = true;
            break;
          }
        } else {
          break;
        }
      }

      let vowel = endsWithHalant ? '' : 'a';
      let hasExplicitVowel = endsWithHalant;

      if (!endsWithHalant && i < chars.length && chars[i] in MATRAS) {
        vowel = MATRAS[chars[i]];
        hasExplicitVowel = true;
        i++;
      }

      let nasal: '' | 'n' | 'm' = '';
      let visarga = false;
      if (chars[i] === '\u0902' || chars[i] === '\u0901') {
        const nextC = chars[i + 1];
        nasal = nextC && isLabialConsonant(nextC) ? 'm' : 'n';
        i++;
      } else if (chars[i] === '\u0903') {
        visarga = true;
        i++;
      }

      const lastOnset = onsets[onsets.length - 1] || '';
      const isClusterEndKeepSchwa =
        onsets.length > 1 && (lastOnset === 'y' || lastOnset === 'r' || lastOnset === 'v');

      units.push({
        onsets,
        vowel,
        hasExplicitVowel,
        nasal,
        visarga,
        endsWithHalant,
        isClusterEndKeepSchwa,
      });
      continue;
    }

    // Stray marks (candrabindu/anusvara/avagraha)
    if (ch === '\u0902' || ch === '\u0901') {
      if (units.length > 0) units[units.length - 1].nasal = 'n';
      i++;
      continue;
    }
    if (ch === '\u093D') {
      // Avagraha
      i++;
      continue;
    }

    i++;
  }

  if (units.length === 0) return rawWord;

  // Determine schwa retention using right-to-left Hindi schwa deletion
  const keepVowel: boolean[] = units.map((u) => {
    if (u.endsWithHalant) return false;
    if (u.hasExplicitVowel) return true;
    if (u.nasal || u.visarga) return true;
    return true;
  });

  // Drop final inherent schwa on multi-syllable words unless cluster requires it
  if (units.length > 1) {
    const lastIdx = units.length - 1;
    const last = units[lastIdx];
    if (!last.hasExplicitVowel && !last.nasal && !last.visarga && !last.isClusterEndKeepSchwa) {
      keepVowel[lastIdx] = false;
    }
  }

  // Right-to-left medial schwa deletion
  for (let idx = units.length - 2; idx >= 1; idx--) {
    const cur = units[idx];
    if (cur.hasExplicitVowel || cur.nasal || cur.visarga || cur.endsWithHalant) continue;
    // Do not drop if inside a conjunct onset
    if (cur.onsets.length > 1) continue;
    const nextHasVowel = keepVowel[idx + 1];
    const prevEndsWithVowel = keepVowel[idx - 1];
    if (nextHasVowel && prevEndsWithVowel) {
      keepVowel[idx] = false;
    }
  }

  // Word-initial 'व' -> 'w' when followed by a/aa/u/oo/i/e (reads warmer in Hinglish like wah, waqt, wuzoo)
  if (units[0]?.onsets.length === 1 && units[0].onsets[0] === 'v') {
    if (!units[0].hasExplicitVowel || units[0].vowel === 'aa' || units[0].vowel === 'u' || units[0].vowel === 'oo' || units[0].vowel === 'e' || units[0].vowel === 'i') {
      units[0].onsets[0] = 'w';
    }
  }

  // Assemble output string
  let out = '';
  for (let idx = 0; idx < units.length; idx++) {
    const u = units[idx];
    const isLast = idx === units.length - 1;
    out += u.onsets.join('');
    if (keepVowel[idx]) {
      // Natural Hinglish trims trailing 'aa' to 'a' and trailing 'ee' to 'i' on multi-syllable words
      if (isLast && u.vowel === 'aa' && !u.nasal && units.length > 1) {
        out += 'a';
      } else if (isLast && u.vowel === 'ee' && !u.nasal && units.length > 1) {
        out += 'i';
      } else {
        out += u.vowel;
      }
    }
    if (u.nasal) {
      // Drop double trailing 'aan' -> 'an' when preceded by certain endings, keep standard nasal
      out += u.nasal;
    }
    if (u.visarga) {
      out += 'h';
    }
  }

  return out;
}

export function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function devanagariToHinglish(text: string): string {
  if (!text) return '';
  let result = text
    .replace(/\u0964\u0964?/g, '. ')
    .replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] || d);

  // Convert contiguous Devanagari words (letters + marks + nukta + halant + ZWJ/ZWNJ)
  result = result.replace(/[\u0900-\u097F\u200C\u200D]+/g, (word) => convertDevanagariWord(word));

  // Polish spacing before punctuation
  return result
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

// ======================================================
// Cached Async Hinglish Translator for English/Urdu Text
// ======================================================

const HINGLISH_MEM_CACHE = new Map<string, string>();

function chunkText(text: string, maxLen = 420): string[] {
  if (text.length <= maxLen) return [text];
  const sentences = text.split(/(?<=[.!?।?\n])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if ((current + ' ' + s).trim().length <= maxLen) {
      current = current ? `${current} ${s}` : s;
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        // Hard split oversized sentence by words
        const words = s.split(/\s+/);
        let part = '';
        for (const w of words) {
          if ((part + ' ' + w).trim().length <= maxLen) {
            part = part ? `${part} ${w}` : w;
          } else {
            if (part) chunks.push(part);
            part = w;
          }
        }
        current = part;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function getCachedHinglish(key: string): string | null {
  if (HINGLISH_MEM_CACHE.has(key)) return HINGLISH_MEM_CACHE.get(key)!;
  try {
    const raw = sessionStorage.getItem(`hinglish:${key}`);
    if (raw) {
      HINGLISH_MEM_CACHE.set(key, raw);
      return raw;
    }
  } catch {
    // ignore storage quota errors
  }
  return null;
}

function setCachedHinglish(key: string, value: string): void {
  HINGLISH_MEM_CACHE.set(key, value);
  try {
    sessionStorage.setItem(`hinglish:${key}`, value);
  } catch {
    // ignore
  }
}

function simpleHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24);
  }
  return (h >>> 0).toString(36);
}

const INFLIGHT_TRANS = new Map<string, Promise<string>>();

function isMyMemoryWarning(text: string): boolean {
  if (!text) return true;
  return /^(MYMEMORY WARNING|PLEASE SELECT TWO DISTINCT LANGUAGES|QUERY LENGTH LIMIT|NO QUERY SPECIFIED)/i.test(
    text.trim()
  );
}

export function isRtlLanguage(code: string): boolean {
  const norm = (code || '').toLowerCase();
  return ['ar', 'ur', 'fa', 'ps', 'prs', 'ug', 'ku', 'sd', 'he', 'yi'].includes(norm);
}

export async function translateTextToHinglish(
  text: string,
  sourceLang?: 'en' | 'ur' | 'ar'
): Promise<string> {
  const trimmed = (text || '').trim();
  if (!trimmed) return '';

  // Direct instant transliteration if already Devanagari Hindi
  if (hasDevanagari(trimmed)) {
    return devanagariToHinglish(trimmed);
  }

  const cacheKey = simpleHash(`${sourceLang || 'detect'}:${trimmed}`);
  const cached = getCachedHinglish(cacheKey);
  if (cached && !isMyMemoryWarning(cached)) return cached;

  const inflightKey = `hi:${cacheKey}`;
  const existing = INFLIGHT_TRANS.get(inflightKey);
  if (existing) return existing;

  const job = (async () => {
    const isArabicOrUrdu = /[\u0600-\u06FF]/.test(trimmed);
    const sl = sourceLang || (isArabicOrUrdu ? 'ur' : 'en');
    const chunks = chunkText(trimmed, 420);

    const translatedChunks: string[] = [];
    let hadApiFailure = false;
    for (const chunk of chunks) {
      const piece = await withTransSlot(async () => {
        try {
          const res = await fetch(
            `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${sl}|hi`
          );
          if (!res.ok) {
            hadApiFailure = true;
            return chunk;
          }
          const json = await res.json();
          const hiText: string = json?.responseData?.translatedText || '';
          if (!hiText || isMyMemoryWarning(hiText)) {
            hadApiFailure = true;
            return chunk;
          }
          return hasDevanagari(hiText) ? devanagariToHinglish(hiText) : hiText;
        } catch {
          hadApiFailure = true;
          return chunk;
        }
      });
      translatedChunks.push(piece);
    }

    const finalOut = translatedChunks.join(' ').trim();
    if (finalOut && !hadApiFailure && !isMyMemoryWarning(finalOut)) {
      setCachedHinglish(cacheKey, finalOut);
    }
    return finalOut || trimmed;
  })();

  INFLIGHT_TRANS.set(inflightKey, job);
  try {
    return await job;
  } finally {
    INFLIGHT_TRANS.delete(inflightKey);
  }
}

// ======================================================
// Global Multi-Language Support & Persistent Mappers
// ======================================================

export const APP_TRANSLATION_LANGUAGES: ReadonlyArray<{ code: string; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hinglish', label: 'Hinglish (Roman Hindi)' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ru', label: 'Русский' },
  { code: 'fa', label: 'فارسی' },
  { code: 'pt', label: 'Português' },
  { code: 'bs', label: 'Bosanski' },
];

export const ISLAMHOUSE_SUPPORTED_LANGS = new Set([
  'en',
  'ar',
  'ur',
  'fr',
  'es',
  'tr',
  'id',
  'bn',
  'hi',
  'de',
  'ru',
  'fa',
  'pt',
  'bs',
  'hinglish',
]);

export function resolveIslamHouseLang(langCode: string): string {
  const norm = (langCode || 'en').toLowerCase();
  return ISLAMHOUSE_SUPPORTED_LANGS.has(norm) ? norm : 'en';
}

const PREFERRED_QURANENC_BY_LANG: Record<string, string> = {
  en: 'english_saheeh',
  hinglish: 'hinglish_omari',
  ar: 'arabic_mokhtasar',
  ur: 'urdu_junagarhi',
  hi: 'hindi_omari',
  fr: 'french_montada',
  es: 'spanish_montada_eu',
  tr: 'turkish_rwwad',
  id: 'indonesian_sabiq',
  bn: 'bengali_zakaria',
  de: 'german_bubenheim',
  ru: 'russian_kuliev',
  fa: 'persian_ih',
  pt: 'portuguese_nasr',
  bs: 'bosnian_rwwad',
};

export function mapLanguageToQuranEdition(
  langCode: string,
  editions: QuranEncTranslationEdition[] = []
): string {
  const norm = (langCode || 'en').toLowerCase();
  if (norm === 'hinglish') return 'hinglish_omari';

  const preferred = PREFERRED_QURANENC_BY_LANG[norm];
  if (preferred) {
    if (editions.length === 0 || editions.some((e) => e.key === preferred)) {
      return preferred;
    }
  }

  const byIso = editions.find((e) => e.language_iso_code.toLowerCase() === norm);
  if (byIso) return byIso.key;

  return preferred || 'english_saheeh';
}

const PREFIX_TO_LANG: Record<string, string> = {
  english: 'en',
  arabic: 'ar',
  urdu: 'ur',
  hindi: 'hi',
  french: 'fr',
  spanish: 'es',
  turkish: 'tr',
  indonesian: 'id',
  bengali: 'bn',
  german: 'de',
  russian: 'ru',
  persian: 'fa',
  portuguese: 'pt',
  bosnian: 'bs',
};

export function mapQuranEditionToLanguage(
  editionKey: string,
  editions: QuranEncTranslationEdition[] = []
): string {
  if (!editionKey) return 'en';
  if (editionKey === 'hinglish_omari') return 'hinglish';

  const found = editions.find((e) => e.key === editionKey);
  if (found?.language_iso_code) {
    return found.language_iso_code.toLowerCase();
  }

  const prefix = editionKey.split('_')[0].toLowerCase();
  return PREFIX_TO_LANG[prefix] || 'en';
}

// Generic cached translation for any target language (using rate-safe queue + in-flight deduplication)
const TRANS_MEM_CACHE = new Map<string, string>();
let activeTransRequests = 0;
const transWaitQueue: Array<() => void> = [];

async function withTransSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activeTransRequests >= 3) {
    await new Promise<void>((resolve) => {
      transWaitQueue.push(resolve);
    });
  }
  activeTransRequests += 1;
  try {
    return await fn();
  } finally {
    activeTransRequests = Math.max(0, activeTransRequests - 1);
    const next = transWaitQueue.shift();
    if (next) next();
  }
}

export async function translateTextToLanguage(
  text: string,
  targetLang: string,
  sourceLang?: 'en' | 'ur' | 'ar'
): Promise<string> {
  const trimmed = (text || '').trim();
  if (!trimmed) return '';

  // Skip pure punctuation or pure numbers
  if (/^[\d\s.,:/\-·#()]+$/.test(trimmed)) return trimmed;

  const tl = (targetLang || 'en').toLowerCase();
  if (tl === 'hinglish') {
    return translateTextToHinglish(trimmed, sourceLang);
  }

  const isDevanagari = hasDevanagari(trimmed);
  const isArabicOrUrdu = /[\u0600-\u06FF]/.test(trimmed);
  const sl = sourceLang || (isDevanagari ? 'hi' : isArabicOrUrdu ? 'ur' : 'en');

  if (tl === sl) return trimmed;

  const cacheKey = simpleHash(`${sl}|${tl}:${trimmed}`);
  const mem = TRANS_MEM_CACHE.get(cacheKey);
  if (mem && !isMyMemoryWarning(mem)) {
    return mem;
  }
  try {
    const stored = sessionStorage.getItem(`tr_${tl}:${cacheKey}`);
    if (stored && !isMyMemoryWarning(stored)) {
      TRANS_MEM_CACHE.set(cacheKey, stored);
      return stored;
    }
  } catch {
    // ignore storage errors
  }

  const inflightKey = `${tl}:${cacheKey}`;
  const existing = INFLIGHT_TRANS.get(inflightKey);
  if (existing) return existing;

  const job = (async () => {
    const chunks = chunkText(trimmed, 420);
    const translatedChunks: string[] = [];
    let hadApiFailure = false;

    for (const chunk of chunks) {
      const piece = await withTransSlot(async () => {
        try {
          const res = await fetch(
            `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${sl}|${encodeURIComponent(tl)}`
          );
          if (!res.ok) {
            hadApiFailure = true;
            return chunk;
          }
          const json = await res.json();
          const out: string = json?.responseData?.translatedText || '';
          if (!out || isMyMemoryWarning(out)) {
            hadApiFailure = true;
            return chunk;
          }
          return out;
        } catch {
          hadApiFailure = true;
          return chunk;
        }
      });
      translatedChunks.push(piece);
    }

    const finalOut = translatedChunks.join(' ').trim();
    if (finalOut && !hadApiFailure && !isMyMemoryWarning(finalOut)) {
      TRANS_MEM_CACHE.set(cacheKey, finalOut);
      try {
        sessionStorage.setItem(`tr_${tl}:${cacheKey}`, finalOut);
      } catch {
        // ignore storage errors
      }
    }
    return finalOut || trimmed;
  })();

  INFLIGHT_TRANS.set(inflightKey, job);
  try {
    return await job;
  } finally {
    INFLIGHT_TRANS.delete(inflightKey);
  }
}

export async function translateBatchStrings(
  texts: string[],
  targetLang: string,
  sourceLang: 'en' | 'ur' | 'ar' = 'en'
): Promise<Record<string, string>> {
  const unique = Array.from(new Set(texts.map((t) => (t || '').trim()).filter(Boolean)));
  const out: Record<string, string> = {};
  if (unique.length === 0) return out;
  if ((targetLang || 'en').toLowerCase() === sourceLang) {
    for (const t of unique) out[t] = t;
    return out;
  }
  await Promise.all(
    unique.map(async (t) => {
      out[t] = await translateTextToLanguage(t, targetLang, sourceLang);
    })
  );
  return out;
}


