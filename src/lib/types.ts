export interface MergedAyah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | object;
  audio: string;
  audioSecondary: string[];
  translation: string;
  footnotes?: string;
}

export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

export interface QuranEncTranslationEdition {
  key: string;
  direction: 'ltr' | 'rtl';
  language_iso_code: string;
  title: string;
  description?: string;
  pdf_url?: string | null;
  pdf_size?: number | null;
  pdf_cover?: string | null;
  pdf_pure_url?: string | null;
  pdf_pure_size?: number | null;
  pdf_pure_cover?: string | null;
  pdf_mobile_url?: string | null;
  pdf_mobile_size?: number | null;
  pdf_mobile_cover?: string | null;
}

export interface HadeethEncLanguage {
  code: string;
  native: string;
}

export interface HadeethEncCategory {
  id: string;
  title: string;
  hadeeths_count?: string;
  parent_id: string | null;
}

export interface HadeethEncListItem {
  id: string;
  title: string;
  translations?: string[];
}

export interface HadeethEncDetail {
  id: string;
  title: string;
  hadeeth: string;
  hadeeth_intro?: string;
  attribution: string;
  grade: string;
  explanation: string;
  hints?: string[];
  categories?: string[];
  translations?: string[];
  words_meanings?: Array<{ word: string; meaning: string }>;
  reference?: string;
  hadeeth_ar?: string;
  hadeeth_intro_ar?: string;
  explanation_ar?: string;
  hints_ar?: string[];
  words_meanings_ar?: Array<{ word: string; meaning: string }>;
  attribution_ar?: string;
  grade_ar?: string;
}

export interface IslamHouseAttachment {
  order: number;
  size: string;
  extension_type: string;
  description: string;
  url: string;
  duration?: string;
  title?: string;
}

export interface IslamHousePreparedBy {
  id: number;
  source_id?: number;
  title: string | null;
  type: string;
  kind: string;
  description?: string | null;
}

export interface IslamHouseItem {
  id: number;
  source_id?: number;
  title: string;
  type: string;
  add_date: number;
  update_date?: number;
  description: string | null;
  full_description: string | null;
  source_language: string;
  translated_language: string;
  image: string | null;
  num_attachments: number;
  importance_level?: string;
  api_url: string;
  prepared_by?: IslamHousePreparedBy[];
  attachments?: IslamHouseAttachment[];
  locales?: string[];
}

export interface IslamHouseSectionCount {
  block_name: string;
  type: string;
  items_count: number;
  api_url: string;
}

export interface IslamHouseCategoryNode {
  id: number;
  source_id?: number;
  title: string;
  description: string | null;
  items_count: number;
  has_children: boolean;
  category_items?: string;
  sub_categories?: IslamHouseCategoryNode[];
}

export interface IslamHouseRecitationItem {
  id: number;
  title: string;
  add_date?: number;
  type: string;
  prepared_by?: IslamHousePreparedBy[];
  api_url: string;
}

export interface IslamHouseRecitationDetail {
  id: number;
  title: string;
  type: string;
  prepared_by?: IslamHousePreparedBy[];
  attachments: Array<{
    id: number;
    order: number;
    title: string;
    duration?: string;
    size: string;
    extension_type: string;
    description: string;
    url: string;
  }>;
}

export interface RisalaQuranItem {
  id: number;
  arabic_text: string;
  tafseer: string;
  sura_id: number;
  aya_number?: number | null;
  sura?: {
    id: number;
    name: string;
    sura_number?: number;
  };
}

export interface RisalaHadithItem {
  id: number;
  hadeeth_title: string;
  hadeeth_text: string;
  attribution: string | null;
  grade: string | null;
  explanation: string | null;
  hints: string | null;
  created_at?: string;
  updated_at?: string;
  hadeeth_without_tashkeel?: string | null;
  is_featured?: boolean | number;
}

export interface RisalaContentItem {
  id: number;
  name: string;
  description: string | null;
  name_ar?: string;
  description_ar?: string;
  image?: string | null;
  image_url?: string | null;
  locale?: string;
  lang_original_name?: string;
  avg_rating?: number;
  impression_count?: number;
  content_type?: string | { id?: number; name?: string; title?: string } | null;
  categories?: Array<{ id: number; name: string }>;
  authors?: Array<{ id: number; name?: string; title?: string; description?: string | null }>;
  topics?: Array<{ id: number; name: string }>;
  translations?: Array<{
    id: number;
    locale: string;
    name?: string;
    languages?: { original_name?: string; name_en?: string };
  }>;
  attachments?:
    | Array<{
        url?: string;
        file?: string;
        name?: string;
        title?: string;
        type?: string;
        extension_type?: string;
        size?: string;
      }>
    | string
    | null;
}

export interface AudioTrack {
  id: string;
  title: string;
  subtitle: string;
  arabicText?: string;
  translationText?: string;
  footnotes?: string;
  audioUrl: string;
  artworkUrl: string;
  surahNumber?: number;
  ayahNumber?: number;
  sourceLabel?: string;
  durationHint?: string;
}
