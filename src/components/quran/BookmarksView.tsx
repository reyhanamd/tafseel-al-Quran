"use client";

import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Trash2,
  ArrowRight,
  BookOpen,
  Headphones,
  Library as LibraryIcon,
  ScrollText,
  X,
  FileText,
  Download,
  ExternalLink,
  Play,
  MapPin,
  Search,
  Languages,
  Loader2,
} from 'lucide-react';
import { translateTextToHinglish, translateTextToLanguage } from '@/lib/hinglish';
import { GlobalLanguagePicker } from '@/components/layout/GlobalLanguagePicker';
import {
  useBookmarkStore,
  SavedEntry,
  SavedItemKind,
  SavedAttachment,
} from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { fetchSurahsList, fetchSurahAyahs } from '@/lib/api';
import { InPagePdfViewer } from '@/components/library/InPagePdfViewer';
import { SURAH_BACKGROUNDS } from '@/lib/images';
import { pushBackOverlay, dismissBackOverlay, clearOverlayEntryWithoutBack } from '@/lib/useBackNavigation';

function isPdfAttachment(att: SavedAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('pdf') || url.includes('.pdf');
}

function getKindIcon(kind: SavedItemKind) {
  switch (kind) {
    case 'quran':
      return ScrollText;
    case 'hadith':
      return BookOpen;
    case 'media':
      return Headphones;
    case 'library':
      return LibraryIcon;
  }
}

export const BookmarksView = () => {
  const { savedItems, removeSavedItem } = useBookmarkStore();
  const {
    surahsList,
    setSurahsList,
    activeSurah,
    setActiveSurah,
    setActiveAyahs,
    setTargetAyahNumber,
    setIsLoading,
    desktopTab,
    mobileTab,
    setDesktopTab,
    setMobileTab,
    quranTranslationKey,
    appLanguage,
  } = useAppStore();
  const { activeCollectionId, fetchCollectionData } = useHadithStore();
  const { playTrackList } = useAudioStore();

  const [filterKind, setFilterKind] = useState<'all' | SavedItemKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<SavedEntry | null>(null);
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [hinglishOverrides, setHinglishOverrides] = useState<
    Record<string, { title?: string; body?: string; extra?: string }>
  >({});
  const [loadingHinglishId, setLoadingHinglishId] = useState<string | null>(null);

  // Sync phone back button with the Saved item detail modal
  useEffect(() => {
    if (!selectedItem) {
      clearOverlayEntryWithoutBack('saved-detail-modal');
      return;
    }
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    pushBackOverlay(
      'saved-detail-modal',
      () => {
        setSelectedItem(null);
        setActivePdfUrl(null);
      },
      {
        tab: currentTab,
        surahNumber: activeSurah?.number ?? null,
        collectionId: activeCollectionId ?? null,
      }
    );
    return () => {
      clearOverlayEntryWithoutBack('saved-detail-modal');
    };
  }, [selectedItem, activeCollectionId, activeSurah?.number, desktopTab, mobileTab]);

  const closeModalFromUI = () => {
    setSelectedItem(null);
    setActivePdfUrl(null);
    dismissBackOverlay('saved-detail-modal');
  };

  const handleOpenSavedEntry = (entry: SavedEntry) => {
    setSelectedItem(entry);
    const pdfAtt = entry.navPayload.attachments?.find(isPdfAttachment);
    setActivePdfUrl(pdfAtt ? pdfAtt.url : null);
  };

  // Auto-translate visible saved entries when global appLanguage is non-English
  useEffect(() => {
    if (appLanguage === 'en' || savedItems.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const entry of savedItems.slice(0, 30)) {
        if (cancelled) return;
        const key = `${appLanguage}-${entry.id}`;
        const existing = hinglishOverrides[key];
        const needsExtra = Boolean(selectedItem?.id === entry.id && entry.extraNotes && !existing?.extra);
        if (existing && !needsExtra) continue;

        const lang = entry.navPayload.language;
        const srcLang: 'en' | 'ur' | 'ar' =
          lang === 'ar' ? 'ar' : lang === 'ur' ? 'ur' : 'en';
        const [tH, bH, eH] = await Promise.all([
          existing?.title ? Promise.resolve(existing.title) : translateTextToLanguage(entry.title, appLanguage, srcLang),
          existing?.body
            ? Promise.resolve(existing.body)
            : entry.bodyText
            ? translateTextToLanguage(entry.bodyText, appLanguage, srcLang)
            : Promise.resolve(''),
          selectedItem?.id === entry.id && entry.extraNotes && !existing?.extra
            ? translateTextToLanguage(entry.extraNotes, appLanguage, srcLang)
            : Promise.resolve(existing?.extra || ''),
        ]);
        if (!cancelled) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [key]: {
              title: tH || undefined,
              body: bH || undefined,
              extra: eH || undefined,
            },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appLanguage, savedItems, selectedItem?.id]);

  const handleToggleHinglish = async (entry: SavedEntry) => {
    if (hinglishOverrides[entry.id]) {
      setHinglishOverrides((prev) => {
        const next = { ...prev };
        delete next[entry.id];
        return next;
      });
      return;
    }
    if (loadingHinglishId === entry.id) return;
    setLoadingHinglishId(entry.id);
    try {
      const lang = entry.navPayload.language;
      const srcLang: 'en' | 'ur' | 'ar' = lang === 'ar' ? 'ar' : lang === 'ur' ? 'ur' : 'en';
      const [tH, bH, eH] = await Promise.all([
        translateTextToHinglish(entry.title, srcLang),
        entry.bodyText ? translateTextToHinglish(entry.bodyText, srcLang) : Promise.resolve(''),
        entry.extraNotes ? translateTextToHinglish(entry.extraNotes, srcLang) : Promise.resolve(''),
      ]);
      setHinglishOverrides((prev) => ({
        ...prev,
        [entry.id]: {
          title: tH || undefined,
          body: bH || undefined,
          extra: eH || undefined,
        },
      }));
    } finally {
      setLoadingHinglishId(null);
    }
  };

  const handleGoToOriginalSource = async (entry: SavedEntry) => {
    // Close modal cleanly first without double history pop if navigating forward
    clearOverlayEntryWithoutBack('saved-detail-modal');
    setSelectedItem(null);
    setActivePdfUrl(null);

    const { navPayload } = entry;

    if (navPayload.tab === 'surahs' && navPayload.surahNumber) {
      setTargetAyahNumber(navPayload.ayahNumber ?? null);
      setIsLoading(true);
      try {
        let list = surahsList;
        if (list.length === 0) {
          list = await fetchSurahsList();
          setSurahsList(list);
        }
        const target = list.find((s) => s.number === navPayload.surahNumber);
        useHadithStore.getState().setActiveCollectionId(null);
        setDesktopTab('surahs');
        setMobileTab('surahs');
        if (target) {
          setActiveSurah(target);
          const ayahs = await fetchSurahAyahs(target.number, quranTranslationKey);
          setActiveAyahs(ayahs);
          if (navPayload.ayahNumber) {
            useAudioStore.getState().setCurrentAyah(navPayload.ayahNumber);
          }
        }
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (navPayload.tab === 'quran-pdfs') {
      setActiveSurah(null);
      useHadithStore.getState().setActiveCollectionId(null);
      setDesktopTab('quran-pdfs');
      setMobileTab('quran-pdfs');
      return;
    }

    if (navPayload.tab === 'hadith') {
      setActiveSurah(null);
      setDesktopTab('hadith');
      setMobileTab('hadith');
      if (navPayload.hadithCollectionId) {
        fetchCollectionData(navPayload.hadithCollectionId);
      }
      return;
    }

    if (navPayload.tab === 'media') {
      setActiveSurah(null);
      useHadithStore.getState().setActiveCollectionId(null);
      setDesktopTab('media');
      setMobileTab('media');
      return;
    }

    if (navPayload.tab === 'library') {
      setActiveSurah(null);
      useHadithStore.getState().setActiveCollectionId(null);
      setDesktopTab('library');
      setMobileTab('library');
    }
  };

  const handlePlaySavedAudio = (entry: SavedEntry) => {
    const audioAtts = (entry.navPayload.attachments || []).filter((a) => {
      const ext = a.extension_type?.toLowerCase() || '';
      const url = a.url?.toLowerCase() || '';
      return ext === 'mp3' || ext === 'm4a' || url.endsWith('.mp3') || url.endsWith('.m4a');
    });

    const urls =
      audioAtts.length > 0
        ? audioAtts
        : entry.navPayload.audioUrl
        ? [{ url: entry.navPayload.audioUrl, extension_type: 'mp3', size: '', description: entry.title }]
        : [];

    if (urls.length === 0) return;

    playTrackList(
      urls.map((a, idx) => ({
        id: `saved-audio-${entry.id}-${idx}`,
        title: a.description || entry.title,
        subtitle: entry.subtitle || entry.sourceLabel,
        translationText: entry.bodyText || '',
        audioUrl: a.url,
        artworkUrl: SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length],
        sourceLabel: entry.sourceLabel,
        durationHint: a.size,
      })),
      0,
      entry.title
    );
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = savedItems.filter((item) => {
    if (filterKind !== 'all' && item.kind !== filterKind) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.sourceLabel.toLowerCase().includes(normalizedQuery) ||
      (item.bodyText || '').toLowerCase().includes(normalizedQuery) ||
      (item.arabicText || '').includes(searchQuery.trim()) ||
      (item.subtitle || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const counts = {
    all: savedItems.length,
    quran: savedItems.filter((i) => i.kind === 'quran').length,
    hadith: savedItems.filter((i) => i.kind === 'hadith').length,
    media: savedItems.filter((i) => i.kind === 'media').length,
    library: savedItems.filter((i) => i.kind === 'library').length,
  };

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background pb-60 md:pb-48">
      <div className="max-w-4xl mx-auto px-5 sm:px-8 pt-6 md:pt-8">
        {/* Header & Category Tabs */}
        <div className="pb-3 border-b border-stone-200/80 space-y-3">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent">
                Saved Archive
              </p>
              <h1 className="font-playfair text-2xl sm:text-3xl font-bold text-stone-900">
                Your Saved Items
              </h1>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <GlobalLanguagePicker />
              <span className="text-xs font-mono text-stone-400 tabular-nums">
                {savedItems.length} {savedItems.length === 1 ? 'Item' : 'Items'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'quran', label: `Qur'an (${counts.quran})` },
                  { id: 'hadith', label: `Hadith (${counts.hadith})` },
                  { id: 'library', label: `Library (${counts.library})` },
                  { id: 'media', label: `Media (${counts.media})` },
                ] as const
              ).map((tab) => {
                const active = filterKind === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterKind(tab.id)}
                    className={`py-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      active
                        ? 'border-brand-accent text-stone-900'
                        : 'border-transparent text-stone-400 hover:text-stone-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {savedItems.length > 0 && (
              <div className="relative w-full sm:w-56 group border-b border-stone-200 focus-within:border-brand-accent transition-colors pb-1">
                <Search
                  size={13}
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved items..."
                  className="w-full pl-5 pr-2 py-0.5 bg-transparent text-xs text-stone-900 placeholder:text-stone-400 outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Saved Items List */}
        {savedItems.length === 0 ? (
          <div className="py-20 text-center space-y-4">
            <Bookmark size={32} strokeWidth={1.5} className="mx-auto text-stone-300" />
            <div className="space-y-1">
              <p className="font-playfair text-lg text-stone-800">No saved items yet</p>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                Tap the bookmark icon on any Qur&apos;an verse, Hadith, audio lecture, video, book, or Khutbah to save its complete text and source here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDesktopTab('surahs');
                setMobileTab('surahs');
              }}
              className="inline-flex items-center gap-2 bg-brand-accent text-white px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider hover:opacity-95 transition-opacity"
            >
              <span>Browse Surahs</span>
              <ArrowRight size={14} />
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <p className="py-16 text-center text-sm text-stone-500">
            No saved items match this filter.
          </p>
        ) : (
          <div className="divide-y divide-stone-200/70">
            {filteredItems.map((entry) => {
              const Icon = getKindIcon(entry.kind);
              const dateStr = new Date(entry.savedAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const eOver =
                appLanguage === 'en'
                  ? hinglishOverrides[entry.id]
                  : hinglishOverrides[`${appLanguage}-${entry.id}`];

              return (
                <article key={entry.id} className="py-6 space-y-3 group">
                  <div className="flex items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => handleOpenSavedEntry(entry)}
                      className="text-left min-w-0 flex-1 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                        <span className="inline-flex items-center gap-1">
                          <Icon size={12} />
                          <span>{entry.sourceLabel}</span>
                        </span>
                        <span className="text-stone-300" aria-hidden="true">·</span>
                        <span className="text-stone-400">{dateStr}</span>
                      </div>

                      <h2 className="font-playfair text-lg sm:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                        {eOver?.title || entry.title}
                      </h2>

                      {entry.subtitle && (
                        <p className="text-xs font-medium text-stone-500">
                          {entry.subtitle}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeSavedItem(entry.id)}
                      aria-label={`Remove ${entry.title}`}
                      className="p-1.5 text-stone-400 hover:text-red-600 transition-colors shrink-0"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenSavedEntry(entry)}
                    className="w-full text-left block space-y-2.5"
                  >
                    {entry.arabicText && (
                      <p
                        dir="rtl"
                        className="font-amiri text-2xl text-stone-900 text-right leading-loose line-clamp-2"
                      >
                        {entry.arabicText}
                      </p>
                    )}

                    {(eOver?.body || entry.bodyText) && (
                      <p className="text-sm text-stone-600 leading-relaxed line-clamp-3">
                        {eOver?.body || entry.bodyText}
                      </p>
                    )}

                    <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-medium text-brand-accent">
                      <span className="inline-flex items-center gap-1">
                        <span>View Entire Saved Data</span>
                        <ArrowRight size={13} />
                      </span>
                      {entry.referenceText && (
                        <span className="font-mono text-[11px] text-stone-400">
                          {entry.referenceText}
                        </span>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Complete Saved Data Reader Modal */}
      {selectedItem && (() => {
        const sOver =
          appLanguage === 'en'
            ? hinglishOverrides[selectedItem.id]
            : hinglishOverrides[`${appLanguage}-${selectedItem.id}`];
        const sTranslating = loadingHinglishId === selectedItem.id;
        return (
        <div
          className="fixed inset-0 z-[90] bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={closeModalFromUI}
        >
          <div
            className={`bg-brand-background rounded-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 md:p-8 shadow-2xl border border-stone-200 space-y-5 ${
              activePdfUrl ? 'max-w-4xl' : 'max-w-2xl'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Source Origin Header */}
            <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 pb-4">
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                  <MapPin size={12} className="shrink-0" />
                  <span>Saved from: {selectedItem.sourceLabel}</span>
                </div>
                <h2 className="font-playfair text-xl sm:text-2xl font-bold text-stone-900">
                  {sOver?.title || selectedItem.title}
                </h2>
                {selectedItem.subtitle && (
                  <p className="text-xs font-medium text-stone-500">
                    {selectedItem.subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeModalFromUI}
                aria-label="Close saved item"
                className="p-2 text-stone-400 hover:text-stone-900 shrink-0"
              >
                <X size={20} />
              </button>
            </div>

            {/* Action Bar: Open Original Source, Hinglish & Play Audio */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-stone-200/60">
              <button
                type="button"
                onClick={() => handleGoToOriginalSource(selectedItem)}
                className="inline-flex items-center gap-2 bg-brand-accent text-white px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase hover:opacity-95 transition-opacity"
              >
                <span>Open Original Source</span>
                <ArrowRight size={13} />
              </button>

              <div className="flex items-center gap-4">
                {appLanguage === 'en' && (
                  <button
                    type="button"
                    onClick={() => handleToggleHinglish(selectedItem)}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                      sOver ? 'text-brand-accent' : 'text-stone-600 hover:text-brand-accent'
                    }`}
                  >
                    {sTranslating ? (
                      <Loader2 size={13} className="animate-spin text-brand-accent" />
                    ) : (
                      <Languages size={13} />
                    )}
                    <span>{sOver ? 'Original' : 'Hinglish'}</span>
                  </button>
                )}
                {(selectedItem.navPayload.audioUrl ||
                  selectedItem.navPayload.attachments?.some((a) =>
                    a.extension_type?.toLowerCase().includes('mp3') ||
                    a.url?.toLowerCase().endsWith('.mp3')
                  )) && (
                  <button
                    type="button"
                    onClick={() => handlePlaySavedAudio(selectedItem)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                  >
                    <Play size={14} fill="currentColor" />
                    <span>Listen Audio</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    removeSavedItem(selectedItem.id);
                    closeModalFromUI();
                  }}
                  className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            {/* Video Inline Player if saved item has MP4 */}
            {selectedItem.navPayload.videoUrl && (
              <div className="bg-black rounded-xl overflow-hidden aspect-video w-full">
                <video
                  src={selectedItem.navPayload.videoUrl}
                  controls
                  playsInline
                  className="w-full h-full"
                />
              </div>
            )}

            {/* Full Arabic Text */}
            {selectedItem.arabicText && (
              <div className="py-2">
                <p
                  dir="rtl"
                  className="font-amiri text-3xl sm:text-4xl leading-[2.05] text-stone-900 text-right"
                >
                  {selectedItem.arabicText}
                </p>
              </div>
            )}

            {/* Full Translated / Body Text */}
            {(sOver?.body || selectedItem.bodyText) && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-mono uppercase tracking-wider text-stone-400">
                  {sOver?.body ? `${appLanguage.toUpperCase()} Translation` : 'Full Text'}
                </p>
                <p className="text-sm sm:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                  {sOver?.body || selectedItem.bodyText}
                </p>
              </div>
            )}

            {/* Extra Notes (Tafsir Footnotes / Scholarly Explanation / Urdu / Benefits) */}
            {(sOver?.extra || selectedItem.extraNotes) && (
              <div className="pt-4 border-t border-stone-200/70 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                  Notes, Tafsir &amp; Explanation
                </p>
                <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                  {sOver?.extra || selectedItem.extraNotes}
                </p>
              </div>
            )}

            {/* Reference / Grade Metadata */}
            {selectedItem.referenceText && (
              <p className="pt-3 border-t border-stone-200/70 text-xs font-mono text-stone-500">
                {selectedItem.referenceText}
              </p>
            )}

            {/* In-Page PDF Viewer if Saved PDF Attachment */}
            {activePdfUrl && (
              <InPagePdfViewer url={activePdfUrl} title={selectedItem.title} />
            )}

            {/* Saved Attachments List */}
            {selectedItem.navPayload.attachments &&
              selectedItem.navPayload.attachments.length > 0 && (
                <div className="pt-4 border-t border-stone-200/80 divide-y divide-stone-200/60">
                  <p className="text-xs font-mono uppercase tracking-widest text-stone-500 pb-2">
                    Saved Files &amp; Attachments
                  </p>
                  {selectedItem.navPayload.attachments.map((att, idx) => {
                    const isPdf = isPdfAttachment(att);
                    const isViewing = activePdfUrl === att.url;
                    return (
                      <div key={idx} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0 pr-2">
                          <p className="text-sm font-medium text-stone-900 truncate">
                            {att.description || selectedItem.title}
                          </p>
                          <p className="text-xs font-mono text-stone-500">
                            {att.extension_type} · {att.size}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          {isPdf && (
                            <button
                              type="button"
                              onClick={() => setActivePdfUrl(isViewing ? null : att.url)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-accent hover:text-stone-900"
                            >
                              <FileText size={14} />
                              <span>{isViewing ? 'Hide Pages' : 'Read All Pages'}</span>
                            </button>
                          )}
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open attachment"
                            className="text-stone-500 hover:text-brand-accent"
                          >
                            {isPdf ? <Download size={14} /> : <ExternalLink size={14} />}
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
          </div>
        </div>
        );
      })()}
    </div>
  );
};
