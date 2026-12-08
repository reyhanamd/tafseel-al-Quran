import {
  Surah,
  MergedAyah,
  QuranEncTranslationEdition,
  HadeethEncLanguage,
  HadeethEncCategory,
  HadeethEncListItem,
  HadeethEncDetail,
  IslamHouseItem,
  IslamHouseSectionCount,
  IslamHouseCategoryNode,
  IslamHouseRecitationItem,
  IslamHouseRecitationDetail,
  RisalaQuranItem,
  RisalaHadithItem,
  RisalaContentItem,
} from './types';
import { devanagariToHinglish } from './hinglish';

function transformIslamHouseItemToHinglish(item: IslamHouseItem): IslamHouseItem {
  return {
    ...item,
    title: devanagariToHinglish(item.title || ''),
    description: item.description ? devanagariToHinglish(item.description) : item.description,
    full_description: item.full_description
      ? devanagariToHinglish(item.full_description)
      : item.full_description,
    prepared_by: item.prepared_by?.map((p) => ({
      ...p,
      title: p.title ? devanagariToHinglish(p.title) : p.title,
    })),
    attachments: item.attachments?.map((att) => ({
      ...att,
      description: att.description ? devanagariToHinglish(att.description) : att.description,
    })),
  };
}

const ISLAMHOUSE_BASE = 'https://api3.islamhouse.com/v3/paV29H2gm56kvLPy';
const QURANENC_BASE = 'https://quranenc.com/api/v1';
const HADEETHENC_BASE = 'https://hadeethenc.com/api/v1';
const RISALA_BASE = 'https://risala.prh.gov.sa';

export type IslamHouseMediaType =
  | 'videos'
  | 'audios'
  | 'books'
  | 'articles'
  | 'fatwa'
  | 'poster'
  | 'khotab'
  | 'favorites'
  | 'programsv'
  | 'showall';

// ================================
// QURAN (AlQuran Cloud + QuranEnc)
// ================================

export const fetchSurahsList = async (): Promise<Surah[]> => {
  const response = await fetch('https://api.alquran.cloud/v1/surah');
  const data = await response.json();
  return data.data || [];
};

export const fetchQuranEncEditions = async (language?: string): Promise<QuranEncTranslationEdition[]> => {
  try {
    const url = language
      ? `${QURANENC_BASE}/translations/list/${encodeURIComponent(language)}`
      : `${QURANENC_BASE}/translations/list`;
    const res = await fetch(url);
    const json = await res.json();
    return json.translations || [];
  } catch {
    return [];
  }
};

export const fetchSurahAyahs = async (
  surahNumber: number,
  quranEncKey = 'english_saheeh',
  reciterEdition = 'ar.alafasy'
): Promise<MergedAyah[]> => {
  const isHinglish = quranEncKey === 'hinglish_omari';
  const effectiveKey = isHinglish ? 'hindi_omari' : quranEncKey;

  const [arabicRes, quranEncRes] = await Promise.all([
    fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${reciterEdition}`),
    fetch(`${QURANENC_BASE}/translation/sura/${encodeURIComponent(effectiveKey)}/${surahNumber}`).catch(() => null),
  ]);

  const arabicData = await arabicRes.json();
  const arabicAyahs = arabicData?.data?.ayahs || [];

  let quranEncAyahs: Array<{ aya: string; translation: string; footnotes?: string }> = [];
  if (quranEncRes && quranEncRes.ok) {
    try {
      const qData = await quranEncRes.json();
      if (Array.isArray(qData?.result)) {
        quranEncAyahs = qData.result;
      }
    } catch {
      quranEncAyahs = [];
    }
  }

  let fallbackAyahs: Array<{ text: string }> = [];
  if (quranEncAyahs.length === 0) {
    const fallbackEdition = isHinglish ? 'hi.hindi' : 'en.asad';
    const transRes = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${fallbackEdition}`);
    const transData = await transRes.json();
    fallbackAyahs = transData?.data?.ayahs || [];
  }

  return arabicAyahs.map((ayah: any, index: number) => {
    const encMatch =
      quranEncAyahs.find((q) => Number(q.aya) === Number(ayah.numberInSurah)) ||
      quranEncAyahs[index];
    const rawTranslation = encMatch?.translation || fallbackAyahs[index]?.text || '';
    const rawFootnotes = encMatch?.footnotes || '';
    return {
      ...ayah,
      translation: isHinglish ? devanagariToHinglish(rawTranslation) : rawTranslation,
      footnotes: isHinglish && rawFootnotes ? devanagariToHinglish(rawFootnotes) : rawFootnotes,
    };
  });
};

// ================================
// HADITH ENCYCLOPEDIA (HadeethEnc)
// ================================

export const fetchHadeethEncLanguages = async (): Promise<HadeethEncLanguage[]> => {
  const res = await fetch(`${HADEETHENC_BASE}/languages`);
  if (!res.ok) return [];
  return res.json();
};

export const fetchHadeethEncRootCategories = async (language = 'en'): Promise<HadeethEncCategory[]> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    let res = await fetch(`${HADEETHENC_BASE}/categories/roots/?language=${encodeURIComponent(apiLang)}`);
    let data: HadeethEncCategory[] = res.ok ? await res.json() : [];
    if (!Array.isArray(data) || data.length === 0) {
      res = await fetch(`${HADEETHENC_BASE}/categories/roots/?language=en`);
      data = res.ok ? await res.json() : [];
      return Array.isArray(data) ? data : [];
    }
    return isHinglish ? data.map((c) => ({ ...c, title: devanagariToHinglish(c.title) })) : data;
  } catch {
    return [];
  }
};

export const fetchHadeethEncAllCategories = async (language = 'en'): Promise<HadeethEncCategory[]> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    let res = await fetch(`${HADEETHENC_BASE}/categories/list/?language=${encodeURIComponent(apiLang)}`);
    let data: HadeethEncCategory[] = res.ok ? await res.json() : [];
    if (!Array.isArray(data) || data.length === 0) {
      res = await fetch(`${HADEETHENC_BASE}/categories/list/?language=en`);
      data = res.ok ? await res.json() : [];
      return Array.isArray(data) ? data : [];
    }
    return isHinglish ? data.map((c) => ({ ...c, title: devanagariToHinglish(c.title) })) : data;
  } catch {
    return [];
  }
};

export const fetchHadeethEncList = async (
  language = 'en',
  categoryId = '1',
  page = 1,
  perPage = 25
): Promise<{
  data: HadeethEncListItem[];
  meta?: { current_page: number; last_page: number; total_items: number };
  fallbackFromEn?: boolean;
}> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(
      `${HADEETHENC_BASE}/hadeeths/list/?language=${encodeURIComponent(apiLang)}&category_id=${encodeURIComponent(categoryId)}&page=${page}&per_page=${perPage}`
    );
    const json = res.ok ? await res.json() : null;
    if (json && Array.isArray(json.data) && json.data.length > 0) {
      if (isHinglish) {
        json.data = json.data.map((item: HadeethEncListItem) => ({
          ...item,
          title: devanagariToHinglish(item.title),
        }));
      }
      return json;
    }
    if (apiLang !== 'en') {
      const fallbackRes = await fetch(
        `${HADEETHENC_BASE}/hadeeths/list/?language=en&category_id=${encodeURIComponent(categoryId)}&page=${page}&per_page=${perPage}`
      );
      if (fallbackRes.ok) {
        const fbJson = await fallbackRes.json();
        return { ...(fbJson || { data: [] }), fallbackFromEn: true };
      }
    }
    return { data: [] };
  } catch {
    return { data: [] };
  }
};

export const fetchHadeethEncOne = async (
  id: string,
  language = 'en'
): Promise<(HadeethEncDetail & { _fallbackFromEn?: boolean }) | null> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    let res = await fetch(
      `${HADEETHENC_BASE}/hadeeths/one/?id=${encodeURIComponent(id)}&language=${encodeURIComponent(apiLang)}`
    );
    let fallbackFromEn = false;
    if (!res.ok && apiLang !== 'en') {
      res = await fetch(`${HADEETHENC_BASE}/hadeeths/one/?id=${encodeURIComponent(id)}&language=en`);
      fallbackFromEn = true;
    }
    if (!res.ok) return null;
    const detail: HadeethEncDetail = await res.json();
    if (!isHinglish || fallbackFromEn) {
      return fallbackFromEn ? { ...detail, _fallbackFromEn: true } : detail;
    }
    return {
      ...detail,
      title: devanagariToHinglish(detail.title || ''),
      hadeeth: devanagariToHinglish(detail.hadeeth || ''),
      hadeeth_intro: detail.hadeeth_intro ? devanagariToHinglish(detail.hadeeth_intro) : detail.hadeeth_intro,
      explanation: detail.explanation ? devanagariToHinglish(detail.explanation) : detail.explanation,
      attribution: detail.attribution ? devanagariToHinglish(detail.attribution) : detail.attribution,
      grade: detail.grade ? devanagariToHinglish(detail.grade) : detail.grade,
      reference: detail.reference ? devanagariToHinglish(detail.reference) : detail.reference,
      hints: detail.hints?.map((h) => devanagariToHinglish(h)),
      words_meanings: detail.words_meanings?.map((wm) => ({
        word: devanagariToHinglish(wm.word || ''),
        meaning: devanagariToHinglish(wm.meaning || ''),
      })),
    };
  } catch {
    return null;
  }
};

// ================================
// ISLAMHOUSE (All Types, Categories, Recitations)
// ================================

export const fetchIslamHouseSections = async (
  siteLang = 'en',
  contentLang = 'en'
): Promise<IslamHouseSectionCount[]> => {
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/sitecontent/${siteLang}/${contentLang}/json`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

function mapCategoryTreeToHinglish(nodes: IslamHouseCategoryNode[]): IslamHouseCategoryNode[] {
  return nodes.map((n) => ({
    ...n,
    title: devanagariToHinglish(n.title || ''),
    sub_categories: Array.isArray(n.sub_categories)
      ? mapCategoryTreeToHinglish(n.sub_categories)
      : n.sub_categories,
  }));
}

export const fetchIslamHouseCategoryTree = async (
  language = 'en'
): Promise<IslamHouseCategoryNode[]> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/get-object-category-tree/${encodeURIComponent(apiLang)}/json`);
    const json = await res.json();
    const list: IslamHouseCategoryNode[] = Array.isArray(json)
      ? json
      : Array.isArray(json?.sub_categories)
      ? json.sub_categories
      : [];
    return isHinglish ? mapCategoryTreeToHinglish(list) : list;
  } catch {
    return [];
  }
};

export const fetchIslamHouseCategoryItems = async (
  categoryId: number,
  language = 'en',
  page = 1,
  limit = 20,
  itemType: IslamHouseMediaType = 'showall'
): Promise<{
  data: IslamHouseItem[];
  totalPages: number;
  currentPage: number;
  totalItems: number;
}> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(
      `${ISLAMHOUSE_BASE}/main/get-category-items/${categoryId}/${itemType}/${encodeURIComponent(apiLang)}/${encodeURIComponent(apiLang)}/${page}/${limit}/json`
    );
    const json = await res.json();
    if (json?.error || !Array.isArray(json?.data)) {
      return { data: [], totalPages: 1, currentPage: page, totalItems: 0 };
    }
    const items: IslamHouseItem[] = isHinglish
      ? json.data.map(transformIslamHouseItemToHinglish)
      : json.data;
    return {
      data: items,
      totalPages: json?.links?.pages_number || 1,
      currentPage: json?.links?.current_page || page,
      totalItems: json?.links?.total_items || json.data.length,
    };
  } catch {
    return { data: [], totalPages: 1, currentPage: page, totalItems: 0 };
  }
};

export const fetchIslamHouseItems = async (
  type: IslamHouseMediaType,
  language = 'en',
  page = 1,
  limit = 18
): Promise<{
  data: IslamHouseItem[];
  totalPages: number;
  currentPage: number;
  totalItems: number;
}> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  const res = await fetch(
    `${ISLAMHOUSE_BASE}/main/${type}/${encodeURIComponent(apiLang)}/${encodeURIComponent(apiLang)}/${page}/${limit}/json`
  );
  const json = await res.json();
  if (json?.error || !Array.isArray(json?.data)) {
    return { data: [], totalPages: 1, currentPage: page, totalItems: 0 };
  }
  const totalPages = json?.links?.pages_number || 1;
  const currentPage = json?.links?.current_page || page;
  const totalItems = json?.links?.total_items || json.data.length;
  const items: IslamHouseItem[] = isHinglish
    ? json.data.map(transformIslamHouseItemToHinglish)
    : json.data;
  return {
    data: items,
    totalPages,
    currentPage,
    totalItems,
  };
};

export const fetchIslamHouseHighlights = async (language = 'en'): Promise<IslamHouseItem[]> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/get-highlights/${apiLang}/${apiLang}/json`);
    const json = await res.json();
    const list: IslamHouseItem[] = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
      ? json.data
      : [];
    return isHinglish ? list.map(transformIslamHouseItemToHinglish) : list;
  } catch {
    return [];
  }
};

export const fetchIslamHouseItemDetails = async (
  itemId: number,
  language = 'en'
): Promise<IslamHouseItem | null> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/get-item/${itemId}/${apiLang}/json`);
    const json = await res.json();
    if (json?.error) return null;
    return isHinglish ? transformIslamHouseItemToHinglish(json) : json;
  } catch {
    return null;
  }
};

export const fetchIslamHouseWholeQuranRecitations = async (
  language = 'en',
  categoryId = 364764
): Promise<IslamHouseRecitationItem[]> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/quran/get-category/${categoryId}/${apiLang}/json`);
    const json = await res.json();
    const list: IslamHouseRecitationItem[] = Array.isArray(json?.recitations)
      ? json.recitations
      : [];
    if (!isHinglish) return list;
    return list.map((rec) => ({
      ...rec,
      title: devanagariToHinglish(rec.title || ''),
      prepared_by: rec.prepared_by?.map((p) => ({
        ...p,
        title: p.title ? devanagariToHinglish(p.title) : p.title,
      })),
    }));
  } catch {
    return [];
  }
};

export const fetchIslamHouseRecitationDetail = async (
  recitationId: number,
  language = 'en'
): Promise<IslamHouseRecitationDetail | null> => {
  const isHinglish = language === 'hinglish';
  const apiLang = isHinglish ? 'hi' : language;
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/quran/get-recitation/${recitationId}/${apiLang}/json`);
    const json = await res.json();
    if (json?.error) return null;
    if (!isHinglish) return json;
    return {
      ...json,
      title: devanagariToHinglish(json.title || ''),
      description: json.description ? devanagariToHinglish(json.description) : json.description,
      prepared_by: json.prepared_by?.map((p: any) => ({
        ...p,
        title: p.title ? devanagariToHinglish(p.title) : p.title,
      })),
      attachments: json.attachments?.map((att: any) => ({
        ...att,
        title: att.title ? devanagariToHinglish(att.title) : att.title,
        description: att.description ? devanagariToHinglish(att.description) : att.description,
      })),
    };
  } catch {
    return null;
  }
};

// ================================
// RISALAT AL-HARAMAIN PORTAL
// ================================

export const RISALA_HADITH_NATIVE_LANGS = new Set([
  'en',
  'ar',
  'ur',
  'fr',
  'es',
  'id',
  'tr',
  'bn',
  'ru',
]);

export const RISALA_CONTENT_NATIVE_LANGS = new Set([
  'en',
  'ar',
  'ur',
  'fr',
  'es',
  'id',
  'tr',
  'hi',
  'bn',
  'ru',
]);

export function resolveRisalaHadithLang(language: string): string {
  const norm = (language || 'en').toLowerCase();
  return RISALA_HADITH_NATIVE_LANGS.has(norm) ? norm : 'en';
}

export function resolveRisalaContentLang(language: string): string {
  const norm = (language || 'en').toLowerCase();
  if (norm === 'hinglish') return 'hi';
  return RISALA_CONTENT_NATIVE_LANGS.has(norm) ? norm : 'en';
}

export const fetchRisalaQuranTafseer = async (
  language = 'en',
  page = 1
): Promise<{ data: RisalaQuranItem[]; total: number; lastPage: number }> => {
  try {
    const res = await fetch(`${RISALA_BASE}/${language}/Api/quran?lang=${language}&page=${page}`);
    const json = await res.json();
    return {
      data: json?.data || [],
      total: json?.total || 0,
      lastPage: json?.last_page || 1,
    };
  } catch {
    return { data: [], total: 0, lastPage: 1 };
  }
};

export const fetchRisalaFeaturedHadiths = async (
  language = 'en',
  page = 1
): Promise<{ data: RisalaHadithItem[]; total: number; lastPage: number; sourceLang: string }> => {
  const apiLang = resolveRisalaHadithLang(language);
  try {
    let res = await fetch(`${RISALA_BASE}/${apiLang}/Api/hadeeths?lang=${apiLang}&page=${page}`);
    let json = res.ok ? await res.json() : null;
    if ((!json?.data || json.data.length === 0) && apiLang !== 'en') {
      res = await fetch(`${RISALA_BASE}/en/Api/hadeeths?lang=en&page=${page}`);
      json = res.ok ? await res.json() : null;
      return {
        data: json?.data || [],
        total: json?.total || 0,
        lastPage: json?.last_page || 1,
        sourceLang: 'en',
      };
    }
    return {
      data: json?.data || [],
      total: json?.total || 0,
      lastPage: json?.last_page || 1,
      sourceLang: apiLang,
    };
  } catch {
    return { data: [], total: 0, lastPage: 1, sourceLang: 'en' };
  }
};

function mapRisalaContentToHinglish(item: RisalaContentItem): RisalaContentItem {
  return {
    ...item,
    name: devanagariToHinglish(item.name || ''),
    description: item.description ? devanagariToHinglish(item.description) : item.description,
    categories: item.categories?.map((c) => ({ ...c, name: devanagariToHinglish(c.name || '') })),
    topics: item.topics?.map((t) => ({ ...t, name: devanagariToHinglish(t.name || '') })),
    authors: item.authors?.map((a) => ({
      ...a,
      name: a.name ? devanagariToHinglish(a.name) : a.name,
      title: a.title ? devanagariToHinglish(a.title) : a.title,
    })),
    attachments: Array.isArray(item.attachments)
      ? item.attachments.map((att) => ({
          ...att,
          title: att.title ? devanagariToHinglish(att.title) : att.title,
          name: att.name ? devanagariToHinglish(att.name) : att.name,
        }))
      : item.attachments,
  };
}

export const fetchRisalaContents = async (
  language = 'en',
  page = 1
): Promise<{ data: RisalaContentItem[]; total: number; lastPage: number; sourceLang: string }> => {
  const isHinglish = language === 'hinglish';
  const apiLang = resolveRisalaContentLang(language);
  try {
    let res = await fetch(`${RISALA_BASE}/${apiLang}/Api/content?lang=${apiLang}&page=${page}`);
    let json = res.ok ? await res.json() : null;
    let usedLang = apiLang;
    if ((!json?.data || json.data.length === 0) && apiLang !== 'en') {
      res = await fetch(`${RISALA_BASE}/en/Api/content?lang=en&page=${page}`);
      json = res.ok ? await res.json() : null;
      usedLang = 'en';
    }
    const raw: RisalaContentItem[] = json?.data || [];
    const mapped = isHinglish && usedLang === 'hi' ? raw.map(mapRisalaContentToHinglish) : raw;
    return {
      data: mapped,
      total: json?.meta?.total || json?.total || raw.length,
      lastPage: json?.meta?.last_page || json?.last_page || 1,
      sourceLang: isHinglish && usedLang === 'hi' ? 'hinglish' : usedLang,
    };
  } catch {
    return { data: [], total: 0, lastPage: 1, sourceLang: 'en' };
  }
};

export const searchRisalaContents = async (
  query: string,
  language = 'en',
  page = 1
): Promise<{ data: RisalaContentItem[]; total: number; sourceLang: string }> => {
  const isHinglish = language === 'hinglish';
  const apiLang = resolveRisalaContentLang(language);
  try {
    let res = await fetch(
      `${RISALA_BASE}/${apiLang}/Api/search?query=${encodeURIComponent(query)}&page=${page}`
    );
    let json = res.ok ? await res.json() : null;
    let usedLang = apiLang;
    if ((!json?.data || json.data.length === 0) && apiLang !== 'en') {
      res = await fetch(`${RISALA_BASE}/en/Api/search?query=${encodeURIComponent(query)}&page=${page}`);
      json = res.ok ? await res.json() : null;
      usedLang = 'en';
    }
    const raw: RisalaContentItem[] = json?.data || [];
    const mapped = isHinglish && usedLang === 'hi' ? raw.map(mapRisalaContentToHinglish) : raw;
    return {
      data: mapped,
      total: json?.meta?.total || json?.total || raw.length,
      sourceLang: isHinglish && usedLang === 'hi' ? 'hinglish' : usedLang,
    };
  } catch {
    return { data: [], total: 0, sourceLang: 'en' };
  }
};
