"use client";

import React, { useState, useEffect, useMemo } from 'react';
import * as ScrollArea from '@radix-ui/react-scroll-area';
import { ArrowLeft, Search, Bookmark, BookOpen, FileText } from 'lucide-react';
import { useAppStore, NavTab } from '@/stores/useAppStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { GlobalLanguagePicker } from '@/components/layout/GlobalLanguagePicker';
import { fetchSurahsList, fetchSurahAyahs } from '@/lib/api';
import { translateBatchStrings, isRtlLanguage } from '@/lib/hinglish';
import { getHadithHref, getSurahHref } from '@/lib/routes';
import { Surah } from '@/lib/types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SIDEBAR_HADITH_STRINGS = {
  backToHome: 'Back to Home',
  hadithSunnah: 'Hadith & Sunnah',
  hadithDesc: 'Browse classical books, HadeethEnc & PDF editions.',
  searchPlaceholder: 'Search by name or number...',
  classicalBooks: 'Classical Hadith Books',
  encyclopediaExplanations: 'Encyclopedia & Explanations',
  completeHadithPdfs: 'Complete Hadith PDFs',
  noSavedVerses: 'No saved verses yet.',
};

export const Sidebar = () => {
  const {
    surahsList,
    setSurahsList,
    activeSurah,
    setActiveSurah,
    setActiveAyahs,
    setIsLoading,
    mobileTab,
    setMobileTab,
    desktopTab,
    setDesktopTab,
    quranTranslationKey,
    appLanguage,
  } = useAppStore();

  const { bookmarks } = useBookmarkStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [transMap, setTransMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (surahsList.length === 0) {
      fetchSurahsList().then(setSurahsList);
    }
  }, [surahsList.length, setSurahsList]);

  const handleSurahClick = async (surah: Surah) => {
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab('surahs');
    setMobileTab('surahs');
    setActiveSurah(surah);
    setIsLoading(true);
    try {
      const ayahs = await fetchSurahAyahs(surah.number, quranTranslationKey);
      setActiveAyahs(ayahs);
    } catch (error) {
      console.error('Failed to fetch ayahs', error);
    } finally {
      setIsLoading(false);
    }
  };

  const activeTab: NavTab =
    typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;

  const { collections, activeCollectionId, fetchCollectionData, fetchBooksMetadata } = useHadithStore();

  useEffect(() => {
    fetchBooksMetadata();
  }, [fetchBooksMetadata]);

  // Translate all visible Hadith sidebar strings & collection names/subtitles when appLanguage != 'en'
  const collectionStringsSig = useMemo(
    () => collections.map((c) => `${c.name}|${c.subtitle || ''}`).join('||'),
    [collections]
  );

  useEffect(() => {
    if (appLanguage === 'en' || activeTab !== 'hadith') return;
    let cancelled = false;
    const phrases: string[] = [
      ...Object.values(SIDEBAR_HADITH_STRINGS),
      ...collections.map((c) => c.name),
      ...collections.map((c) => c.subtitle || '').filter(Boolean),
    ];
    translateBatchStrings(phrases, appLanguage, 'en').then((res) => {
      if (!cancelled) {
        setTransMap((prev) => ({ ...prev, ...res }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [appLanguage, activeTab, collectionStringsSig, collections]);

  const tr = (text: string): string => {
    if (!text || appLanguage === 'en') return text;
    return transMap[text] || text;
  };
  const isRtl = isRtlLanguage(appLanguage);

  const handleHadithCollectionClick = async (id: string) => {
    setActiveSurah(null);
    setDesktopTab('hadith');
    setMobileTab('hadith');
    fetchCollectionData(id);
  };

  const filteredSurahs = surahsList.filter(
    (s) =>
      s.englishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.number.toString().includes(searchQuery)
  );

  const filteredCollections = collections.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      tr(c.name).toLowerCase().includes(q) ||
      (c.subtitle || '').toLowerCase().includes(q)
    );
  });

  const classicHadithCollections = filteredCollections.filter((c) => c.group === 'classic');
  const islamicContentHadith = filteredCollections.filter(
    (c) => c.group === 'islamiccontent' && c.id !== 'hadith-pdfs'
  );
  const hadithPdfCollection = filteredCollections.find((c) => c.id === 'hadith-pdfs');

  return (
    <aside
      className={cn(
        'w-full md:w-80 bg-brand-background flex flex-col h-full',
        'md:border-r md:border-stone-200/70'
      )}
    >
      {/* Open Hairline-Divided Lists (Header & Search scroll smoothly upward like all other pages) */}
      <ScrollArea.Root className="flex-1 overflow-hidden">
        <ScrollArea.Viewport className="h-full w-full pb-60 md:pb-40">
          {/* Clean Editorial Mobile Header matching other pages (Surahs, Media, Library, Saved) */}
          <div className="md:hidden px-6 pt-5 pb-4 border-b border-stone-200/70">
            <div className="flex items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  setActiveSurah(null);
                  useHadithStore.getState().setActiveCollectionId(null);
                  setDesktopTab('discover');
                  setMobileTab('discover');
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 hover:text-brand-accent transition-colors focus:outline-none"
              >
                <ArrowLeft size={15} />
                <span>{tr(SIDEBAR_HADITH_STRINGS.backToHome)}</span>
              </button>
              <GlobalLanguagePicker align="right" />
            </div>
            <p className="font-amiri text-xl text-brand-accent mb-0.5">الحديث النبوي</p>
            <h1
              className="font-playfair text-2xl font-bold text-stone-900 tracking-tight"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              {tr(SIDEBAR_HADITH_STRINGS.hadithSunnah)}
            </h1>
            <p className="text-xs text-stone-500 mt-1" dir={isRtl ? 'rtl' : 'ltr'}>
              {tr(SIDEBAR_HADITH_STRINGS.hadithDesc)}
            </p>
          </div>

          {/* Minimal Underline Search */}
          {(activeTab === 'surahs' || activeTab === 'hadith' || activeTab === 'discover') && (
            <div className="px-6 pt-4 pb-2">
              <div className="relative group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                  size={16}
                />
                <input
                  type="text"
                  placeholder={
                    activeTab === 'hadith'
                      ? tr(SIDEBAR_HADITH_STRINGS.searchPlaceholder)
                      : 'Search by name or number...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-7 pr-2 py-2.5 bg-transparent border-none outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
            </div>
          )}

          <div className="px-6 py-2">
          {activeTab === 'surahs' || activeTab === 'discover' ? (
            <div className="divide-y divide-stone-200/60">
              {filteredSurahs.map((surah) => {
                const isSelected = activeSurah?.number === surah.number;
                return (
                  <a
                    key={surah.number}
                    href={getSurahHref(surah.number)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        handleSurahClick(surah);
                      }
                    }}
                    className={cn(
                      'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-baseline gap-4 group',
                      isSelected ? 'bg-brand-accent/[0.06]' : 'hover:bg-stone-900/[0.03]'
                    )}
                  >
                    <span
                      className={cn(
                        'font-mono text-xs tabular-nums w-7 shrink-0 transition-colors',
                        isSelected
                          ? 'text-brand-accent font-bold'
                          : 'text-stone-400 group-hover:text-brand-accent'
                      )}
                    >
                      {String(surah.number).padStart(2, '0')}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5 gap-2">
                        <span
                          className={cn(
                            'font-semibold truncate text-sm',
                            isSelected ? 'text-brand-accent' : 'text-stone-900'
                          )}
                        >
                          {surah.englishName}
                        </span>
                        <span className="font-amiri text-lg text-brand-accent leading-none shrink-0">
                          {surah.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-stone-500">
                        <span>
                          {surah.revelationType} · {surah.numberOfAyahs} Ayahs
                        </span>
                        <span className="truncate ml-2">{surah.englishNameTranslation}</span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          ) : activeTab === 'hadith' ? (
            <div className="flex flex-col gap-6 py-2">
              {/* Group 1: Classical Hadith Books */}
              {classicHadithCollections.length > 0 && (
                <div>
                  <p
                    className="pb-2 text-[11px] font-mono uppercase tracking-widest text-stone-400"
                    dir={isRtl ? 'rtl' : 'ltr'}
                  >
                    {tr(SIDEBAR_HADITH_STRINGS.classicalBooks)}
                  </p>
                  <div className="divide-y divide-stone-200/60">
                    {classicHadithCollections.map((collection) => {
                      const isSelected = !activeSurah && activeCollectionId === collection.id;
                      return (
                        <a
                          key={collection.id}
                          href={getHadithHref(collection.id)}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              handleHadithCollectionClick(collection.id);
                            }
                          }}
                          className={cn(
                            'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-center gap-3.5 group',
                            isSelected ? 'bg-brand-accent/[0.06]' : 'hover:bg-stone-900/[0.03]'
                          )}
                        >
                          <BookOpen
                            size={16}
                            className={cn(
                              'shrink-0 transition-colors',
                              isSelected
                                ? 'text-brand-accent'
                                : 'text-stone-400 group-hover:text-brand-accent'
                            )}
                          />
                          <div className="flex-1 min-w-0" dir={isRtl ? 'rtl' : 'ltr'}>
                            <span
                              className={cn(
                                'font-semibold text-sm block mb-0.5 truncate',
                                isSelected ? 'text-brand-accent' : 'text-stone-900'
                              )}
                            >
                              {tr(collection.name)}
                            </span>
                            <span className="text-xs text-stone-500 line-clamp-1">
                              {tr(collection.subtitle || collection.id)}
                            </span>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Group 2: Islamic Content Encyclopedia & Portals */}
              {islamicContentHadith.length > 0 && (
                <div className="pt-4 border-t border-stone-200/70">
                  <p
                    className="pb-2 text-[11px] font-mono uppercase tracking-widest text-brand-accent"
                    dir={isRtl ? 'rtl' : 'ltr'}
                  >
                    {tr(SIDEBAR_HADITH_STRINGS.encyclopediaExplanations)}
                  </p>
                  <div className="divide-y divide-stone-200/60">
                    {islamicContentHadith.map((collection) => {
                      const isSelected = !activeSurah && activeCollectionId === collection.id;
                      return (
                        <a
                          key={collection.id}
                          href={getHadithHref(collection.id)}
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              handleHadithCollectionClick(collection.id);
                            }
                          }}
                          className={cn(
                            'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-center gap-3.5 group',
                            isSelected ? 'bg-brand-accent/[0.06]' : 'hover:bg-stone-900/[0.03]'
                          )}
                        >
                          <BookOpen
                            size={16}
                            className={cn(
                              'shrink-0 transition-colors',
                              isSelected
                                ? 'text-brand-accent'
                                : 'text-brand-accent/70 group-hover:text-brand-accent'
                            )}
                          />
                          <div className="flex-1 min-w-0" dir={isRtl ? 'rtl' : 'ltr'}>
                            <span
                              className={cn(
                                'font-semibold text-sm block mb-0.5 truncate',
                                isSelected ? 'text-brand-accent' : 'text-stone-900'
                              )}
                            >
                              {tr(collection.name)}
                            </span>
                            <span className="text-xs text-stone-500 line-clamp-1">
                              {tr(collection.subtitle || collection.id)}
                            </span>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Group 3: Complete Hadith PDFs (At the End of Hadith) */}
              {hadithPdfCollection && (
                <div className="pt-4 border-t border-stone-200/70">
                  <p
                    className="pb-2 text-[11px] font-mono uppercase tracking-widest text-brand-accent"
                    dir={isRtl ? 'rtl' : 'ltr'}
                  >
                    {tr(SIDEBAR_HADITH_STRINGS.completeHadithPdfs)}
                  </p>
                  <a
                    href={getHadithHref(hadithPdfCollection.id)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        handleHadithCollectionClick(hadithPdfCollection.id);
                      }
                    }}
                    className={cn(
                      'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-center gap-3.5 group',
                      !activeSurah && activeCollectionId === hadithPdfCollection.id
                        ? 'bg-brand-accent/[0.06]'
                        : 'hover:bg-stone-900/[0.03]'
                    )}
                  >
                    <FileText
                      size={16}
                      className={cn(
                        'shrink-0 transition-colors',
                        !activeSurah && activeCollectionId === hadithPdfCollection.id
                          ? 'text-brand-accent'
                          : 'text-brand-accent/70 group-hover:text-brand-accent'
                      )}
                    />
                    <div className="flex-1 min-w-0" dir={isRtl ? 'rtl' : 'ltr'}>
                      <span
                        className={cn(
                          'font-semibold text-sm block mb-0.5 truncate',
                          !activeSurah && activeCollectionId === hadithPdfCollection.id
                            ? 'text-brand-accent'
                            : 'text-stone-900'
                        )}
                      >
                        {tr(hadithPdfCollection.name)}
                      </span>
                      <span className="text-xs text-stone-500 line-clamp-1">
                        {tr(hadithPdfCollection.subtitle || '')}
                      </span>
                    </div>
                  </a>
                </div>
              )}
            </div>
          ) : activeTab === 'bookmarks' ? (
            <div className="divide-y divide-stone-200/60">
              {bookmarks.length === 0 ? (
                <div className="text-center py-12 text-stone-400">
                  <div className="flex flex-col items-center gap-4">
                    <Bookmark size={28} strokeWidth={1.5} />
                    <p className="text-sm">No saved verses yet.</p>
                  </div>
                </div>
              ) : (
                bookmarks.map((bookmark) => (
                  <button
                    key={`${bookmark.surahNumber}-${bookmark.numberInSurah}`}
                    type="button"
                    onClick={async () => {
                      const surah = surahsList.find((s) => s.number === bookmark.surahNumber);
                      if (surah) {
                        await handleSurahClick(surah);
                        useAudioStore.getState().setCurrentAyah(bookmark.numberInSurah);
                      }
                    }}
                    className="w-full text-left py-4 px-2 -mx-2 rounded-lg hover:bg-stone-900/[0.03] transition-colors group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-mono text-brand-accent uppercase tracking-wider">
                        {bookmark.surahName} · Verse {bookmark.numberInSurah}
                      </span>
                      <Bookmark size={14} className="text-brand-accent fill-brand-accent" />
                    </div>
                    <p className="rtl font-amiri text-lg text-stone-900 line-clamp-1 mb-1">
                      {bookmark.text}
                    </p>
                    <p className="text-xs text-stone-500 line-clamp-1 italic">
                      {bookmark.translation}
                    </p>
                  </button>
                ))
              )}
            </div>
          ) : (
            <p className="py-6 text-stone-500 text-xs leading-relaxed">
              {activeTab === 'media'
                ? 'Browsing Islamic Videos, Audio Lectures, and Qur’an Reciters in the main view.'
                : 'Browsing Qur’an Tafseer, Books, Articles, and Fatwas in the main view.'}
            </p>
          )}
          </div>
        </ScrollArea.Viewport>
        <ScrollArea.Scrollbar
          className="flex select-none touch-none p-0.5 bg-stone-100 transition-colors duration-[160ms] ease-out hover:bg-stone-200 data-[orientation=vertical]:w-1.5 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:h-1.5"
          orientation="vertical"
        >
          <ScrollArea.Thumb className="flex-1 bg-stone-300 rounded-[10px] relative before:content-[''] before:absolute before:top-1/2 before:left-1/2 before:-translate-x-1/2 before:-translate-y-1/2 before:w-full before:h-full before:min-w-[44px] before:min-h-[44px]" />
        </ScrollArea.Scrollbar>
      </ScrollArea.Root>
    </aside>
  );
};
