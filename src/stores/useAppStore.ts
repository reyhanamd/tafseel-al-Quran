import { create } from 'zustand';
import { Surah, MergedAyah, QuranEncTranslationEdition } from '@/lib/types';

export type NavTab = 'discover' | 'surahs' | 'quran-pdfs' | 'hadith' | 'media' | 'library' | 'bookmarks';

interface AppState {
  surahsList: Surah[];
  activeSurah: Surah | null;
  activeAyahs: MergedAyah[];
  targetAyahNumber: number | null;
  isLoading: boolean;
  mobileTab: NavTab;
  desktopTab: NavTab;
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
  setQuranTranslationKey: (key: string) => void;
  setQuranEditions: (editions: QuranEncTranslationEdition[]) => void;
  setQuranReciter: (reciter: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  surahsList: [],
  activeSurah: null,
  activeAyahs: [],
  targetAyahNumber: null,
  isLoading: false,
  mobileTab: 'discover',
  desktopTab: 'discover',
  quranTranslationKey: 'english_saheeh',
  quranEditions: [],
  quranReciter: 'ar.alafasy',
  setSurahsList: (list) => set({ surahsList: list }),
  setActiveSurah: (surah) => set({ activeSurah: surah }),
  setActiveAyahs: (ayahs) => set({ activeAyahs: ayahs }),
  setTargetAyahNumber: (ayah) => set({ targetAyahNumber: ayah }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setMobileTab: (tab) => set({ mobileTab: tab }),
  setDesktopTab: (tab) => set({ desktopTab: tab }),
  setQuranTranslationKey: (key) => set({ quranTranslationKey: key }),
  setQuranEditions: (editions) => set({ quranEditions: editions }),
  setQuranReciter: (reciter) => set({ quranReciter: reciter }),
}));
