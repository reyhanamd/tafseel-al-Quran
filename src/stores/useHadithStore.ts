import { create } from 'zustand';

export interface HadithCollection {
  id: string;
  name: string;
  slug: string;
  group: 'classic' | 'islamiccontent';
  subtitle?: string;
  hadithsCount?: number;
  chaptersCount?: number;
}

export interface HadithBook {
  id: number;
  bookName: string;
  writerName: string;
  aboutWriter: string | null;
  writerDeath: string;
  bookSlug: string;
  hadiths_count?: number;
  chapters_count?: number;
}

export interface HadithChapter {
  id: number;
  chapterNumber: string;
  chapterEnglish: string;
  chapterUrdu: string;
  chapterArabic: string;
  bookSlug: string;
}

export interface HadithItem {
  id: number;
  hadithNumber: string;
  englishNarrator: string | null;
  hadithEnglish: string | null;
  hadithUrdu: string | null;
  urduNarrator: string | null;
  hadithArabic: string | null;
  headingArabic: string | null;
  headingUrdu: string | null;
  headingEnglish: string | null;
  chapterId: string;
  bookSlug: string;
  volume: string;
  status: string;
  book: HadithBook;
  chapter: HadithChapter;
}

export interface HadithResponse {
  current_page: number;
  data: HadithItem[];
  last_page: number;
  total: number;
}

interface HadithState {
  collections: HadithCollection[];
  booksLoaded: boolean;
  activeCollectionId: string | null;
  hadithSourceMode: 'hadeethenc' | 'books' | 'risala' | 'islamhouse' | 'pdfs';
  activeHadithData: HadithResponse | null;
  chapters: HadithChapter[];
  selectedChapter: string;
  selectedStatus: string;
  pageSize: number;
  isLoadingHadiths: boolean;
  isLoadingMore: boolean;
  searchQuery: string;

  setCollections: (collections: HadithCollection[]) => void;
  setActiveCollectionId: (id: string | null) => void;
  setHadithSourceMode: (mode: 'hadeethenc' | 'books' | 'risala' | 'islamhouse' | 'pdfs') => void;
  setSelectedChapter: (chapter: string) => void;
  setSelectedStatus: (status: string) => void;
  setPageSize: (size: number) => void;
  setSearchQuery: (query: string) => void;
  setIsLoadingHadiths: (loading: boolean) => void;

  fetchBooksMetadata: () => Promise<void>;
  fetchChapters: (bookSlug: string) => Promise<void>;
  fetchCollectionData: (
    id: string,
    page?: number,
    search?: string,
    chapter?: string,
    status?: string,
    paginate?: number,
    append?: boolean
  ) => Promise<void>;
  loadMore: () => Promise<void>;
}

const API_KEY = '$2y$10$NNjpo1NFuYK1PInFLICucGH157hfEK3wDROSsVmYSfzRpO3ijNu';

const DEFAULT_CLASSIC_COLLECTIONS: HadithCollection[] = [
  { id: 'sahih-bukhari', slug: 'sahih-bukhari', name: 'Sahih Bukhari', group: 'classic', subtitle: 'Imam Al-Bukhari', hadithsCount: 7276, chaptersCount: 99 },
  { id: 'sahih-muslim', slug: 'sahih-muslim', name: 'Sahih Muslim', group: 'classic', subtitle: 'Imam Muslim', hadithsCount: 7564, chaptersCount: 56 },
  { id: 'al-tirmidhi', slug: 'al-tirmidhi', name: "Jami' Al-Tirmidhi", group: 'classic', subtitle: 'Imam At-Tirmidhi', hadithsCount: 3956, chaptersCount: 50 },
  { id: 'abu-dawood', slug: 'abu-dawood', name: 'Sunan Abu Dawood', group: 'classic', subtitle: 'Imam Abu Dawood', hadithsCount: 5274, chaptersCount: 43 },
  { id: 'ibn-e-majah', slug: 'ibn-e-majah', name: 'Sunan Ibn-e-Majah', group: 'classic', subtitle: 'Imam Ibn Majah', hadithsCount: 4341, chaptersCount: 39 },
  { id: 'sunan-nasai', slug: 'sunan-nasai', name: "Sunan An-Nasa'i", group: 'classic', subtitle: "Imam An-Nasa'i", hadithsCount: 5761, chaptersCount: 52 },
  { id: 'mishkat', slug: 'mishkat', name: 'Mishkat Al-Masabih', group: 'classic', subtitle: 'Al-Khatib Al-Tabrizi', hadithsCount: 6293, chaptersCount: 29 },
];

const ISLAMIC_CONTENT_COLLECTIONS: HadithCollection[] = [
  { id: 'hadeethenc', slug: 'hadeethenc', name: 'HadeethEnc Encyclopedia', group: 'islamiccontent', subtitle: 'Multilingual · Explanations & Hints' },
  { id: 'islamhouse-sunnah', slug: 'islamhouse-sunnah', name: 'IslamHouse Sunnah Archive', group: 'islamiccontent', subtitle: '1,271+ Sunnah Materials' },
  { id: 'risala-hadith', slug: 'risala-hadith', name: 'Risalat Al-Haramain Hadiths', group: 'islamiccontent', subtitle: 'Two Holy Mosques Portal' },
  { id: 'hadith-pdfs', slug: 'hadith-pdfs', name: 'All Hadith PDF Books', group: 'islamiccontent', subtitle: 'Complete Bukhari, Muslim, Tirmidhi & 160+ PDFs' },
];

export const useHadithStore = create<HadithState>((set, get) => ({
  collections: [...DEFAULT_CLASSIC_COLLECTIONS, ...ISLAMIC_CONTENT_COLLECTIONS],
  booksLoaded: false,
  activeCollectionId: null,
  hadithSourceMode: 'hadeethenc',
  activeHadithData: null,
  chapters: [],
  selectedChapter: '',
  selectedStatus: '',
  pageSize: 50,
  isLoadingHadiths: false,
  isLoadingMore: false,
  searchQuery: '',

  setCollections: (collections) => set({ collections }),
  setActiveCollectionId: (id) =>
    set({
      activeCollectionId: id,
      hadithSourceMode:
        id === 'hadeethenc'
          ? 'hadeethenc'
          : id === 'islamhouse-sunnah'
          ? 'islamhouse'
          : id === 'risala-hadith'
          ? 'risala'
          : id === 'hadith-pdfs'
          ? 'pdfs'
          : 'books',
      activeHadithData: null,
      chapters: [],
      selectedChapter: '',
      selectedStatus: '',
      searchQuery: '',
    }),
  setHadithSourceMode: (mode) => set({ hadithSourceMode: mode }),
  setSelectedChapter: (chapter) => set({ selectedChapter: chapter }),
  setSelectedStatus: (status) => set({ selectedStatus: status }),
  setPageSize: (size) => set({ pageSize: size }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setIsLoadingHadiths: (loading) => set({ isLoadingHadiths: loading }),

  fetchBooksMetadata: async () => {
    if (get().booksLoaded) return;
    try {
      const res = await fetch(`https://hadithapi.com/api/books?apiKey=${API_KEY}`);
      const json = await res.json();
      if (json.status === 200 && Array.isArray(json.books)) {
        const populatedBooks: HadithCollection[] = json.books
          .filter((b: HadithBook) => (b.hadiths_count ?? 0) > 0)
          .map((b: HadithBook) => ({
            id: b.bookSlug,
            slug: b.bookSlug,
            name: b.bookName.replace(/`/g, "'"),
            group: 'classic' as const,
            subtitle: `${b.writerName} · ${(b.hadiths_count || 0).toLocaleString()} Hadiths`,
            hadithsCount: b.hadiths_count || 0,
            chaptersCount: b.chapters_count || 0,
          }));
        if (populatedBooks.length > 0) {
          set({
            collections: [...populatedBooks, ...ISLAMIC_CONTENT_COLLECTIONS],
            booksLoaded: true,
          });
        }
      }
    } catch {
      set({ booksLoaded: true });
    }
  },

  fetchChapters: async (bookSlug: string) => {
    try {
      const res = await fetch(`https://hadithapi.com/api/${bookSlug}/chapters?apiKey=${API_KEY}`);
      const json = await res.json();
      if (json.status === 200 && Array.isArray(json.chapters)) {
        set({ chapters: json.chapters });
      } else {
        set({ chapters: [] });
      }
    } catch {
      set({ chapters: [] });
    }
  },

  fetchCollectionData: async (
    id: string,
    page = 1,
    search = '',
    chapter = '',
    status = '',
    paginate?: number,
    append = false
  ) => {
    if (id === 'hadeethenc') {
      set({ activeCollectionId: 'hadeethenc', hadithSourceMode: 'hadeethenc', isLoadingHadiths: false });
      return;
    }
    if (id === 'islamhouse-sunnah') {
      set({ activeCollectionId: 'islamhouse-sunnah', hadithSourceMode: 'islamhouse', isLoadingHadiths: false });
      return;
    }
    if (id === 'risala-hadith') {
      set({ activeCollectionId: 'risala-hadith', hadithSourceMode: 'risala', isLoadingHadiths: false });
      return;
    }
    if (id === 'hadith-pdfs') {
      set({ activeCollectionId: 'hadith-pdfs', hadithSourceMode: 'pdfs', isLoadingHadiths: false });
      return;
    }

    const effectivePaginate = paginate ?? get().pageSize ?? 50;

    if (!append) {
      set({ isLoadingHadiths: true, activeCollectionId: id, hadithSourceMode: 'books' });
      if (get().chapters.length === 0 || get().chapters[0]?.bookSlug !== id) {
        get().fetchChapters(id);
      }
    } else {
      set({ isLoadingMore: true });
    }

    try {
      let url = `https://hadithapi.com/api/hadiths?apiKey=${API_KEY}&book=${id}&paginate=${effectivePaginate}&page=${page}`;
      const trimmed = search.trim();
      if (trimmed) {
        if (/^\d+$/.test(trimmed)) {
          url += `&hadithNumber=${encodeURIComponent(trimmed)}`;
        } else if (/[\u0600-\u06FF]/.test(trimmed)) {
          url += `&hadithArabic=${encodeURIComponent(trimmed)}`;
        } else {
          url += `&hadithEnglish=${encodeURIComponent(trimmed)}`;
        }
      }
      if (chapter) {
        url += `&chapter=${encodeURIComponent(chapter)}`;
      }
      if (status) {
        url += `&status=${encodeURIComponent(status)}`;
      }

      const res = await fetch(url);
      const json = await res.json();

      if (json.status === 200 && json.hadiths) {
        if (!append) {
          set({ activeHadithData: json.hadiths, isLoadingHadiths: false, isLoadingMore: false });
        } else {
          const currentData = get().activeHadithData;
          if (currentData) {
            set({
              activeHadithData: {
                ...json.hadiths,
                data: [...currentData.data, ...json.hadiths.data],
              },
              isLoadingMore: false,
            });
          } else {
            set({ activeHadithData: json.hadiths, isLoadingHadiths: false, isLoadingMore: false });
          }
        }
      } else {
        set({
          activeHadithData: append ? get().activeHadithData : { current_page: 1, data: [], last_page: 1, total: 0 },
          isLoadingHadiths: false,
          isLoadingMore: false,
        });
      }
    } catch (e) {
      console.error('Failed to load hadith collection', e);
      set({ isLoadingHadiths: false, isLoadingMore: false });
    }
  },

  loadMore: async () => {
    const {
      activeCollectionId,
      activeHadithData,
      isLoadingMore,
      searchQuery,
      selectedChapter,
      selectedStatus,
      pageSize,
    } = get();
    if (!activeCollectionId || !activeHadithData || isLoadingMore) return;

    if (activeHadithData.current_page < activeHadithData.last_page) {
      await get().fetchCollectionData(
        activeCollectionId,
        activeHadithData.current_page + 1,
        searchQuery,
        selectedChapter,
        selectedStatus,
        pageSize,
        true
      );
    }
  },
}));
