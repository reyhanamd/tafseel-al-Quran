import { create } from 'zustand';
import { Surah, MergedAyah, QuranEncTranslationEdition } from '@/lib/types';
import { mapLanguageToQuranEdition, mapQuranEditionToLanguage } from '@/lib/hinglish';

export type NavTab = 'discover' | 'surahs' | 'quran-pdfs' | 'hadith' | 'media' | 'library' | 'bookmarks';

const STORAGE_APP_LANG_KEY = 'tafseel_preferred_language_v1';
const STORAGE_QURAN_ED_KEY = 'tafseel_preferred_quran_edition_v1';

function readStoredAppLang(): string {
  if (typeof window === 'undefined') return 'en';
  try {
    return window.localStorage.getItem(STORAGE_APP_LANG_KEY) || 'en';
  } catch {
    return 'en';
  }
}

function readStoredQuranEdition(langFallback: string): string {
  if (typeof window === 'undefined') return mapLanguageToQuranEdition(langFallback, []);
  try {
    return (
      window.localStorage.getItem(STORAGE_QURAN_ED_KEY) ||
      mapLanguageToQuranEdition(langFallback, [])
    );
  } catch {
    return mapLanguageToQuranEdition(langFallback, []);
  }
}

function persistLangAndEdition(lang: string, editionKey: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_APP_LANG_KEY, lang);
    window.localStorage.setItem(STORAGE_QURAN_ED_KEY, editionKey);
  } catch {
    // ignore storage errors
  }
}

const initialAppLanguage = readStoredAppLang();
const initialQuranEdition = readStoredQuranEdition(initialAppLanguage);

interface AppState {
  surahsList: Surah[];
  activeSurah: Surah | null;
  activeAyahs: MergedAyah[];
  targetAyahNumber: number | null;
  isLoading: boolean;
  mobileTab: NavTab;
  desktopTab: NavTab;
  appLanguage: string;
  quranTranslationKey: string;
  quranEditions: QuranEncTranslationEdition[];
  quranReciter: string;
  setSurahsList: (list: Surah[]) => void;
  setActiveSurah: (surah: Surah | null) => void;
  setActiveAyahs: (ayahs: MergedAyah[]) => void;
  setTargetAyahNumber: (ayah: number | null) => void;
  setIsLoading: (loading: boolean) => void;
  setMobileTab: (tab: NavTab) => void;
  setDesktopTab: (tab: NavTab) => void;
  setAppLanguage: (lang: string) => void;
  setQuranTranslationKey: (key: string) => void;
  setQuranEditions: (editions: QuranEncTranslationEdition[]) => void;
  setQuranReciter: (reciter: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  surahsList: [],
  activeSurah: null,
  activeAyahs: [],
  targetAyahNumber: null,
  isLoading: false,
  mobileTab: 'discover',
  desktopTab: 'discover',
  appLanguage: initialAppLanguage,
  quranTranslationKey: initialQuranEdition,
  quranEditions: [],
  quranReciter: 'ar.alafasy',
  setSurahsList: (list) => set({ surahsList: list }),
  setActiveSurah: (surah) => set({ activeSurah: surah }),
  setActiveAyahs: (ayahs) => set({ activeAyahs: ayahs }),
  setTargetAyahNumber: (ayah) => set({ targetAyahNumber: ayah }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setMobileTab: (tab) => set({ mobileTab: tab }),
  setDesktopTab: (tab) => set({ desktopTab: tab }),
  setAppLanguage: (lang) => {
    const normalized = (lang || 'en').toLowerCase();
    const editions = get().quranEditions;
    const nextEdition = mapLanguageToQuranEdition(normalized, editions);
    persistLangAndEdition(normalized, nextEdition);
    set({ appLanguage: normalized, quranTranslationKey: nextEdition });
  },
  setQuranTranslationKey: (key) => {
    const editions = get().quranEditions;
    const nextLang = mapQuranEditionToLanguage(key, editions);
    persistLangAndEdition(nextLang, key);
    set({ quranTranslationKey: key, appLanguage: nextLang });
  },
  setQuranEditions: (editions) => {
    const state = get();
    let updatedKey = state.quranTranslationKey;
    if (
      state.appLanguage !== 'en' &&
      updatedKey === 'english_saheeh' &&
      editions.length > 0
    ) {
      updatedKey = mapLanguageToQuranEdition(state.appLanguage, editions);
      persistLangAndEdition(state.appLanguage, updatedKey);
    }
    set({ quranEditions: editions, quranTranslationKey: updatedKey });
  },
  setQuranReciter: (reciter) => set({ quranReciter: reciter }),
}));

