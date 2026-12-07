import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Bookmark {
  surahNumber: number;
  numberInSurah: number;
  surahName: string;
  text: string;
  translation: string;
  footnotes?: string;
}

export type SavedItemKind = 'quran' | 'hadith' | 'media' | 'library';

export interface SavedAttachment {
  url: string;
  extension_type: string;
  size: string;
  description?: string;
}

export interface SavedEntry {
  id: string;
  kind: SavedItemKind;
  savedAt: number;
  sourceLabel: string;
  title: string;
  subtitle?: string;
  arabicText?: string;
  bodyText?: string;
  extraNotes?: string;
  referenceText?: string;
  metaBadge?: string;
  navPayload: {
    tab: 'surahs' | 'quran-pdfs' | 'hadith' | 'media' | 'library';
    surahNumber?: number;
    ayahNumber?: number;
    hadithCollectionId?: string;
    mediaTab?: 'recitations' | 'audios' | 'videos' | 'all';
    librarySection?: 'books' | 'tafseer' | 'articles' | 'fatwa' | 'khotab';
    itemId?: string | number;
    language?: string;
    audioUrl?: string;
    videoUrl?: string;
    attachments?: SavedAttachment[];
  };
}

function bookmarkToSavedEntry(b: Bookmark): SavedEntry {
  return {
    id: `quran-${b.surahNumber}-${b.numberInSurah}`,
    kind: 'quran',
    savedAt: Date.now(),
    sourceLabel: `Qur'an · Surah ${b.surahName} (${b.surahNumber}:${b.numberInSurah})`,
    title: `Surah ${b.surahName} · Ayah ${b.numberInSurah}`,
    arabicText: b.text,
    bodyText: b.translation,
    extraNotes: b.footnotes,
    referenceText: `Surah ${b.surahNumber}, Verse ${b.numberInSurah}`,
    metaBadge: 'Noble Qur’an',
    navPayload: {
      tab: 'surahs',
      surahNumber: b.surahNumber,
      ayahNumber: b.numberInSurah,
    },
  };
}

interface BookmarkState {
  bookmarks: Bookmark[];
  savedItems: SavedEntry[];
  addBookmark: (bookmark: Bookmark) => void;
  removeBookmark: (surahNumber: number, numberInSurah: number) => void;
  isBookmarked: (surahNumber: number, numberInSurah: number) => boolean;
  saveItem: (entry: Omit<SavedEntry, 'savedAt'>) => void;
  removeSavedItem: (id: string) => void;
  isItemSaved: (id: string) => boolean;
  toggleSavedItem: (entry: Omit<SavedEntry, 'savedAt'>) => void;
}

export const useBookmarkStore = create<BookmarkState>()(
  persist(
    (set, get) => ({
      bookmarks: [],
      savedItems: [],
      addBookmark: (bookmark) =>
        set((state) => {
          const entryId = `quran-${bookmark.surahNumber}-${bookmark.numberInSurah}`;
          const nextBookmarks = state.bookmarks.some(
            (b) =>
              b.surahNumber === bookmark.surahNumber &&
              b.numberInSurah === bookmark.numberInSurah
          )
            ? state.bookmarks
            : [...state.bookmarks, bookmark];

          const nextSaved = state.savedItems.some((s) => s.id === entryId)
            ? state.savedItems
            : [bookmarkToSavedEntry(bookmark), ...state.savedItems];

          return {
            bookmarks: nextBookmarks,
            savedItems: nextSaved,
          };
        }),
      removeBookmark: (surahNumber, numberInSurah) =>
        set((state) => {
          const entryId = `quran-${surahNumber}-${numberInSurah}`;
          return {
            bookmarks: state.bookmarks.filter(
              (b) => b.surahNumber !== surahNumber || b.numberInSurah !== numberInSurah
            ),
            savedItems: state.savedItems.filter((s) => s.id !== entryId),
          };
        }),
      isBookmarked: (surahNumber, numberInSurah) =>
        get().bookmarks.some(
          (b) => b.surahNumber === surahNumber && b.numberInSurah === numberInSurah
        ),
      saveItem: (entry) =>
        set((state) => {
          const filtered = state.savedItems.filter((s) => s.id !== entry.id);
          return {
            savedItems: [{ ...entry, savedAt: Date.now() }, ...filtered],
          };
        }),
      removeSavedItem: (id) =>
        set((state) => {
          const nextSaved = state.savedItems.filter((s) => s.id !== id);
          let nextBookmarks = state.bookmarks;
          if (id.startsWith('quran-')) {
            const parts = id.split('-');
            const sNum = Number(parts[1]);
            const aNum = Number(parts[2]);
            if (!Number.isNaN(sNum) && !Number.isNaN(aNum)) {
              nextBookmarks = state.bookmarks.filter(
                (b) => b.surahNumber !== sNum || b.numberInSurah !== aNum
              );
            }
          }
          return {
            savedItems: nextSaved,
            bookmarks: nextBookmarks,
          };
        }),
      isItemSaved: (id) => get().savedItems.some((s) => s.id === id),
      toggleSavedItem: (entry) => {
        if (get().isItemSaved(entry.id)) {
          get().removeSavedItem(entry.id);
        } else {
          get().saveItem(entry);
        }
      },
    }),
    {
      name: 'quran-bookmarks',
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Ensure any legacy Qur'an bookmarks are present in savedItems
        const existingIds = new Set((state.savedItems || []).map((s) => s.id));
        const migrated = (state.bookmarks || [])
          .filter((b) => !existingIds.has(`quran-${b.surahNumber}-${b.numberInSurah}`))
          .map(bookmarkToSavedEntry);
        if (migrated.length > 0) {
          state.savedItems = [...(state.savedItems || []), ...migrated];
        }
      },
    }
  )
);
