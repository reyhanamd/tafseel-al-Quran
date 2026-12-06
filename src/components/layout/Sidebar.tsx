"use client";

import React, { useState, useEffect } from 'react';
import * as ScrollArea from '@radix-ui/react-scroll-area';
import { Search, Bookmark, List, BookOpen, Video, Library, FileText } from 'lucide-react';
import { useAppStore, NavTab } from '@/stores/useAppStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { fetchSurahsList, fetchSurahAyahs } from '@/lib/api';
import { Surah } from '@/lib/types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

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
  } = useAppStore();

  const { bookmarks } = useBookmarkStore();
  const [searchQuery, setSearchQuery] = useState('');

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

  const setActiveTab = (tab: NavTab) => {
    setDesktopTab(tab);
    setMobileTab(tab);
    if (tab === 'media' || tab === 'library' || tab === 'discover') {
      setActiveSurah(null);
      useHadithStore.getState().setActiveCollectionId(null);
    } else if (tab === 'hadith') {
      setActiveSurah(null);
    } else if (tab === 'surahs' || tab === 'bookmarks') {
      useHadithStore.getState().setActiveCollectionId(null);
    }
  };

  const { collections, activeCollectionId, fetchCollectionData, fetchBooksMetadata } = useHadithStore();

  useEffect(() => {
    fetchBooksMetadata();
  }, [fetchBooksMetadata]);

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

  const filteredCollections = collections.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const classicHadithCollections = filteredCollections.filter((c) => c.group === 'classic');
  const islamicContentHadith = filteredCollections.filter(
    (c) => c.group === 'islamiccontent' && c.id !== 'hadith-pdfs'
  );
  const hadithPdfCollection = filteredCollections.find((c) => c.id === 'hadith-pdfs');

  return (
    <aside
      className={cn(
        'w-full md:w-96 bg-white flex flex-col h-full',
        'md:border-r md:border-stone-200/70'
      )}
    >
      {/* Clean Typographic Header */}
      <button
        type="button"
        onClick={() => {
          setActiveSurah(null);
          useHadithStore.getState().setActiveCollectionId(null);
          setDesktopTab('discover');
          setMobileTab('discover');
        }}
        className="w-full px-6 py-4 md:py-5 border-b border-stone-100 flex items-center gap-3 hover:opacity-80 transition-opacity text-left focus:outline-none"
      >
        <span className="font-playfair text-2xl font-bold text-brand-accent tracking-tight">
          TQ
        </span>
        <span className="h-4 w-px bg-stone-200" aria-hidden="true" />
        <h1 className="font-playfair text-xl font-bold text-stone-900">Tafseel-al-Qur'an</h1>
      </button>

      {/* Desktop Underline Navigation Tabs (hidden on mobile where BottomNav serves as the lower dashboard) */}
      <div className="hidden md:flex px-6 border-b border-stone-100 items-center justify-between gap-1 overflow-x-auto no-scrollbar">
        {[
          { id: 'surahs', label: 'Surahs', icon: List },
          { id: 'hadith', label: 'Hadith', icon: BookOpen },
          { id: 'media', label: 'Media', icon: Video },
          { id: 'library', label: 'Library', icon: Library },
          { id: 'bookmarks', label: 'Saved', icon: Bookmark },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as NavTab)}
              className={cn(
                'py-3.5 px-2 flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors',
                isActive
                  ? 'border-brand-accent text-stone-900'
                  : 'border-transparent text-stone-400 hover:text-stone-700'
              )}
            >
              <Icon size={14} className={isActive ? 'text-brand-accent' : ''} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Minimal Underline Search */}
      {(activeTab === 'surahs' || activeTab === 'hadith' || activeTab === 'discover') && (
        <div className="px-6 pt-3 pb-1">
          <div className="relative group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
            <Search
              className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
              size={16}
            />
            <input
              type="text"
              placeholder="Search by name or number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-2 py-2.5 bg-transparent border-none outline-none text-stone-900 placeholder:text-stone-400 text-sm"
            />
          </div>
        </div>
      )}

      {/* Open Hairline-Divided Lists */}
      <ScrollArea.Root className="flex-1 overflow-hidden">
        <ScrollArea.Viewport className="h-full w-full px-6 py-2 pb-[180px] md:pb-24">
          {activeTab === 'surahs' || activeTab === 'discover' ? (
            <div className="divide-y divide-stone-100">
              {filteredSurahs.map((surah) => {
                const isSelected = activeSurah?.number === surah.number;
                return (
                  <button
                    key={surah.number}
                    type="button"
                    onClick={() => handleSurahClick(surah)}
                    className={cn(
                      'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-baseline gap-4 group',
                      isSelected ? 'bg-brand-accent/[0.06]' : 'hover:bg-stone-50/70'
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
                  </button>
                );
              })}
            </div>
          ) : activeTab === 'hadith' ? (
            <div className="flex flex-col gap-6 py-2">
              {/* Group 1: Classical Hadith Books (Old Hadith Data) */}
              {classicHadithCollections.length > 0 && (
                <div>
                  <p className="pb-2 text-[11px] font-mono uppercase tracking-widest text-stone-400">
                    Classical Hadith Books
                  </p>
                  <div className="divide-y divide-stone-100">
                    {classicHadithCollections.map((collection) => {
                      const isSelected = !activeSurah && activeCollectionId === collection.id;
                      return (
                        <button
                          key={collection.id}
                          type="button"
                          onClick={() => handleHadithCollectionClick(collection.id)}
                          className={cn(
                            'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-center gap-3.5 group',
                            isSelected ? 'bg-brand-accent/[0.06]' : 'hover:bg-stone-50/70'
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
                          <div className="flex-1 min-w-0">
                            <span
                              className={cn(
                                'font-semibold text-sm block mb-0.5 truncate',
                                isSelected ? 'text-brand-accent' : 'text-stone-900'
                              )}
                            >
                              {collection.name}
                            </span>
                            <span className="text-xs text-stone-500 line-clamp-1">
                              {collection.subtitle || collection.id}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Group 2: Islamic Content Encyclopedia & Portals (Separated) */}
              {islamicContentHadith.length > 0 && (
                <div className="pt-4 border-t border-stone-200/70">
                  <p className="pb-2 text-[11px] font-mono uppercase tracking-widest text-brand-accent">
                    Encyclopedia & Explanations
                  </p>
                  <div className="divide-y divide-stone-100">
                    {islamicContentHadith.map((collection) => {
                      const isSelected = !activeSurah && activeCollectionId === collection.id;
                      return (
                        <button
                          key={collection.id}
                          type="button"
                          onClick={() => handleHadithCollectionClick(collection.id)}
                          className={cn(
                            'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-center gap-3.5 group',
                            isSelected ? 'bg-brand-accent/[0.06]' : 'hover:bg-stone-50/70'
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
                          <div className="flex-1 min-w-0">
                            <span
                              className={cn(
                                'font-semibold text-sm block mb-0.5 truncate',
                                isSelected ? 'text-brand-accent' : 'text-stone-900'
                              )}
                            >
                              {collection.name}
                            </span>
                            <span className="text-xs text-stone-500 line-clamp-1">
                              {collection.subtitle || collection.id}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Group 3: Complete Hadith PDFs (At the End of Hadith) */}
              {hadithPdfCollection && (
                <div className="pt-4 border-t border-stone-200/70">
                  <p className="pb-2 text-[11px] font-mono uppercase tracking-widest text-brand-accent">
                    Complete Hadith PDFs
                  </p>
                  <button
                    type="button"
                    onClick={() => handleHadithCollectionClick(hadithPdfCollection.id)}
                    className={cn(
                      'w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors flex items-center gap-3.5 group',
                      !activeSurah && activeCollectionId === hadithPdfCollection.id
                        ? 'bg-brand-accent/[0.06]'
                        : 'hover:bg-stone-50/70'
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
                    <div className="flex-1 min-w-0">
                      <span
                        className={cn(
                          'font-semibold text-sm block mb-0.5 truncate',
                          !activeSurah && activeCollectionId === hadithPdfCollection.id
                            ? 'text-brand-accent'
                            : 'text-stone-900'
                        )}
                      >
                        {hadithPdfCollection.name}
                      </span>
                      <span className="text-xs text-stone-500 line-clamp-1">
                        {hadithPdfCollection.subtitle}
                      </span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === 'bookmarks' ? (
            <div className="divide-y divide-stone-100">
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
                    className="w-full text-left py-4 px-2 -mx-2 rounded-lg hover:bg-stone-50/70 transition-colors group"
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
