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
  const [arabicRes, quranEncRes] = await Promise.all([
    fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${reciterEdition}`),
    fetch(`${QURANENC_BASE}/translation/sura/${encodeURIComponent(quranEncKey)}/${surahNumber}`).catch(() => null),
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
    const transRes = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/en.asad`);
    const transData = await transRes.json();
    fallbackAyahs = transData?.data?.ayahs || [];
  }

  return arabicAyahs.map((ayah: any, index: number) => {
    const encMatch =
      quranEncAyahs.find((q) => Number(q.aya) === Number(ayah.numberInSurah)) ||
      quranEncAyahs[index];
    return {
      ...ayah,
      translation: encMatch?.translation || fallbackAyahs[index]?.text || '',
      footnotes: encMatch?.footnotes || '',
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
  const res = await fetch(`${HADEETHENC_BASE}/categories/roots/?language=${encodeURIComponent(language)}`);
  if (!res.ok) return [];
  return res.json();
};

export const fetchHadeethEncAllCategories = async (language = 'en'): Promise<HadeethEncCategory[]> => {
  const res = await fetch(`${HADEETHENC_BASE}/categories/list/?language=${encodeURIComponent(language)}`);
  if (!res.ok) return [];
  return res.json();
};

export const fetchHadeethEncList = async (
  language = 'en',
  categoryId = '1',
  page = 1,
  perPage = 25
): Promise<{ data: HadeethEncListItem[]; meta?: { current_page: number; last_page: number; total_items: number } }> => {
  const res = await fetch(
    `${HADEETHENC_BASE}/hadeeths/list/?language=${encodeURIComponent(language)}&category_id=${encodeURIComponent(categoryId)}&page=${page}&per_page=${perPage}`
  );
  if (!res.ok) return { data: [] };
  return res.json();
};

export const fetchHadeethEncOne = async (id: string, language = 'en'): Promise<HadeethEncDetail | null> => {
  const res = await fetch(
    `${HADEETHENC_BASE}/hadeeths/one/?id=${encodeURIComponent(id)}&language=${encodeURIComponent(language)}`
  );
  if (!res.ok) return null;
  return res.json();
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

export const fetchIslamHouseCategoryTree = async (
  language = 'en'
): Promise<IslamHouseCategoryNode[]> => {
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/get-object-category-tree/${encodeURIComponent(language)}/json`);
    const json = await res.json();
    return Array.isArray(json?.sub_categories) ? json.sub_categories : [];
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
  try {
    const res = await fetch(
      `${ISLAMHOUSE_BASE}/main/get-category-items/${categoryId}/${itemType}/${encodeURIComponent(language)}/${encodeURIComponent(language)}/${page}/${limit}/json`
    );
    const json = await res.json();
    if (json?.error || !Array.isArray(json?.data)) {
      return { data: [], totalPages: 1, currentPage: page, totalItems: 0 };
    }
    return {
      data: json.data,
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
  const res = await fetch(
    `${ISLAMHOUSE_BASE}/main/${type}/${encodeURIComponent(language)}/${encodeURIComponent(language)}/${page}/${limit}/json`
  );
  const json = await res.json();
  if (json?.error || !Array.isArray(json?.data)) {
    return { data: [], totalPages: 1, currentPage: page, totalItems: 0 };
  }
  const totalPages = json?.links?.pages_number || 1;
  const currentPage = json?.links?.current_page || page;
  const totalItems = json?.links?.total_items || json.data.length;
  return {
    data: json.data,
    totalPages,
    currentPage,
    totalItems,
  };
};

export const fetchIslamHouseHighlights = async (language = 'en'): Promise<IslamHouseItem[]> => {
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/get-highlights/${language}/${language}/json`);
    const json = await res.json();
    if (Array.isArray(json)) return json;
    if (Array.isArray(json?.data)) return json.data;
    return [];
  } catch {
    return [];
  }
};

export const fetchIslamHouseItemDetails = async (
  itemId: number,
  language = 'en'
): Promise<IslamHouseItem | null> => {
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/main/get-item/${itemId}/${language}/json`);
    const json = await res.json();
    if (json?.error) return null;
    return json;
  } catch {
    return null;
  }
};

export const fetchIslamHouseWholeQuranRecitations = async (
  language = 'en',
  categoryId = 364764
): Promise<IslamHouseRecitationItem[]> => {
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/quran/get-category/${categoryId}/${language}/json`);
    const json = await res.json();
    return Array.isArray(json?.recitations) ? json.recitations : [];
  } catch {
    return [];
  }
};

export const fetchIslamHouseRecitationDetail = async (
  recitationId: number,
  language = 'en'
): Promise<IslamHouseRecitationDetail | null> => {
  try {
    const res = await fetch(`${ISLAMHOUSE_BASE}/quran/get-recitation/${recitationId}/${language}/json`);
    const json = await res.json();
    if (json?.error) return null;
    return json;
  } catch {
    return null;
  }
};

// ================================
// RISALAT AL-HARAMAIN PORTAL
// ================================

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
): Promise<{ data: RisalaHadithItem[]; total: number; lastPage: number }> => {
  try {
    const res = await fetch(`${RISALA_BASE}/${language}/Api/hadeeths?lang=${language}&page=${page}`);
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

export const fetchRisalaContents = async (
  language = 'en',
  page = 1
): Promise<{ data: RisalaContentItem[]; total: number; lastPage: number }> => {
  try {
    const res = await fetch(`${RISALA_BASE}/${language}/Api/content?lang=${language}&page=${page}`);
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

export const searchRisalaContents = async (
  query: string,
  language = 'en',
  page = 1
): Promise<{ data: RisalaContentItem[]; total: number }> => {
  try {
    const res = await fetch(
      `${RISALA_BASE}/${language}/Api/search?query=${encodeURIComponent(query)}&page=${page}`
    );
    const json = await res.json();
    return {
      data: json?.data || [],
      total: json?.meta?.total || json?.total || 0,
    };
  } catch {
    return { data: [], total: 0 };
  }
};
