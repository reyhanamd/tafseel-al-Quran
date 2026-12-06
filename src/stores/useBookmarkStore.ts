import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Bookmark {
  surahNumber: number;
  numberInSurah: number;
  surahName: string;
  text: string;
  translation: string;
}

interface BookmarkState {
  bookmarks: Bookmark[];
  addBookmark: (bookmark: Bookmark) => void;
  removeBookmark: (surahNumber: number, numberInSurah: number) => void;
  isBookmarked: (surahNumber: number, numberInSurah: number) => boolean;
}

export const useBookmarkStore = create<BookmarkState>()(
  persist(
    (set, get) => ({
      bookmarks: [],
      addBookmark: (bookmark) =>
        set((state) => {
          if (
            state.bookmarks.some(
              (b) => b.surahNumber === bookmark.surahNumber && b.numberInSurah === bookmark.numberInSurah
            )
          ) {
            return state;
          }
          return { bookmarks: [...state.bookmarks, bookmark] };
        }),
      removeBookmark: (surahNumber, numberInSurah) =>
        set((state) => ({
          bookmarks: state.bookmarks.filter(
            (b) => b.surahNumber !== surahNumber || b.numberInSurah !== numberInSurah
          ),
        })),
      isBookmarked: (surahNumber, numberInSurah) =>
        get().bookmarks.some(
          (b) => b.surahNumber === surahNumber && b.numberInSurah === numberInSurah
        ),
    }),
    {
      name: 'quran-bookmarks',
    }
  )
);
