"use client";

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookText,
  FileText,
  Scale,
  ScrollText,
  Loader2,
  ExternalLink,
  X,
  Search,
  Mic,
  ChevronDown,
  Download,
  Bookmark,
  Headphones,
  Film,
  ChevronUp,
  Languages,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  translateTextToHinglish,
  translateTextToLanguage,
  ISLAMHOUSE_SUPPORTED_LANGS,
  resolveIslamHouseLang,
} from '@/lib/hinglish';
import {
  fetchIslamHouseItems,
  fetchIslamHouseItemDetails,
  fetchRisalaQuranTafseer,
} from '@/lib/api';
import { IslamHouseAttachment, IslamHouseItem, RisalaQuranItem } from '@/lib/types';
import { InPagePdfViewer } from '@/components/library/InPagePdfViewer';
import { GlobalLanguagePicker } from '@/components/layout/GlobalLanguagePicker';
import { APP_IMAGES } from '@/lib/images';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { pushBackOverlay, dismissBackOverlay, clearOverlayEntryWithoutBack } from '@/lib/useBackNavigation';

function isPdfAttachment(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('pdf') || url.includes('.pdf');
}

function isAudioAttachment(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext === 'mp3' || ext === 'm4a' || ext === 'ogg' || url.endsWith('.mp3') || url.endsWith('.m4a');
}

function isVideoAttachment(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('mp4') || url.includes('.mp4');
}

type LibrarySection = 'books' | 'tafseer' | 'articles' | 'fatwa' | 'khotab';

export const LibraryView = () => {
  const [section, setSection] = useState<LibrarySection>('books');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState('');

  const [tafseerItems, setTafseerItems] = useState<RisalaQuranItem[]>([]);
  const [ihItems, setIhItems] = useState<IslamHouseItem[]>([]);

  // Inline on-page preview state (for Books, Articles, Fatwas, Khutbahs)
  const [inlineExpandedId, setInlineExpandedId] = useState<number | null>(null);
  const [inlineDetails, setInlineDetails] = useState<Record<string, IslamHouseItem>>({});
  const [loadingInlineKey, setLoadingInlineKey] = useState<string | null>(null);
  const [inlinePdfPreviewUrl, setInlinePdfPreviewUrl] = useState<string | null>(null);

  const [detailModal, setDetailModal] = useState<IslamHouseItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [hinglishOverrides, setHinglishOverrides] = useState<
    Record<string, { title?: string; body?: string; fullBody?: string }>
  >({});
  const [loadingHinglishKeys, setLoadingHinglishKeys] = useState<Record<string, boolean>>({});
  const { isItemSaved, saveItem, removeSavedItem, toggleSavedItem } = useBookmarkStore();
  const {
    desktopTab,
    mobileTab,
    activeSurah,
    appLanguage,
    setDesktopTab,
    setMobileTab,
    setActiveSurah,
  } = useAppStore();
  const language = resolveIslamHouseLang(appLanguage);

  const handleBackHome = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab('discover');
    setMobileTab('discover');
  };

  useEffect(() => {
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    if (!detailModal) {
      clearOverlayEntryWithoutBack('library-detail-modal');
      return;
    }
    pushBackOverlay(
      'library-detail-modal',
      () => {
        setDetailModal(null);
        setActivePdfUrl(null);
      },
      { tab: currentTab, surahNumber: activeSurah?.number ?? null, collectionId: null }
    );
    return () => clearOverlayEntryWithoutBack('library-detail-modal');
  }, [detailModal, activeSurah?.number, desktopTab, mobileTab]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setInlineExpandedId(null);
    setInlinePdfPreviewUrl(null);

    if (section === 'tafseer') {
      fetchRisalaQuranTafseer(language === 'ar' ? 'ar' : 'en', page)
        .then((res) => {
          if (!cancelled) {
            setTafseerItems(res.data);
            setTotalPages(res.lastPage);
            setTotalItems(res.total);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else {
      fetchIslamHouseItems(section, language, page, 18)
        .then((res) => {
          if (!cancelled) {
            setIhItems(res.data);
            setTotalPages(res.totalPages);
            setTotalItems(res.totalItems);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    }

    return () => {
      cancelled = true;
    };
  }, [section, language, page]);

  // Auto-translate Risala Qur'an Tafseer entries across entire page when non-English/non-Arabic language is active
  useEffect(() => {
    if (
      section !== 'tafseer' ||
      appLanguage === 'en' ||
      appLanguage === 'ar' ||
      tafseerItems.length === 0
    ) {
      return;
    }
    let cancelled = false;
    (async () => {
      for (const item of tafseerItems) {
        if (cancelled) return;
        const key = `${appLanguage}-tafseer-${item.id}`;
        if (hinglishOverrides[key] || !item.tafseer) continue;
        const bodyT = await translateTextToLanguage(item.tafseer, appLanguage, 'en');
        if (!cancelled && bodyT) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [key]: { body: bodyT },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [section, appLanguage, tafseerItems]);

  // Auto-translate IslamHouse items across page when appLanguage isn't supported directly by IslamHouse
  useEffect(() => {
    if (
      section === 'tafseer' ||
      ISLAMHOUSE_SUPPORTED_LANGS.has(appLanguage) ||
      ihItems.length === 0
    ) {
      return;
    }
    let cancelled = false;
    (async () => {
      for (const item of ihItems) {
        if (cancelled) return;
        const key = `ih-${appLanguage}-${item.id}`;
        if (hinglishOverrides[key]) continue;
        const [tH, bH] = await Promise.all([
          translateTextToLanguage(item.title, appLanguage, 'en'),
          item.description
            ? translateTextToLanguage(item.description, appLanguage, 'en')
            : Promise.resolve(''),
        ]);
        if (!cancelled) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [key]: { title: tH || undefined, body: bH || undefined },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [section, appLanguage, ihItems]);

  const handleToggleHinglish = async (
    key: string,
    buildTranslation: () => Promise<{ title?: string; body?: string; fullBody?: string }>
  ) => {
    if (hinglishOverrides[key]) {
      setHinglishOverrides((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    if (loadingHinglishKeys[key]) return;
    setLoadingHinglishKeys((prev) => ({ ...prev, [key]: true }));
    try {
      const translated = await buildTranslation();
      setHinglishOverrides((prev) => ({ ...prev, [key]: translated }));
    } finally {
      setLoadingHinglishKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleAppendNextPage = async () => {
    if (page >= totalPages || loadingMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      if (section === 'tafseer') {
        const res = await fetchRisalaQuranTafseer(language === 'ar' ? 'ar' : 'en', nextPage);
        setTafseerItems((prev) => {
          const merged = [...prev, ...res.data];
          return Array.from(new Map(merged.map((t) => [t.id, t])).values());
        });
        setPage(nextPage);
        setTotalPages(res.lastPage);
        setTotalItems(res.total);
      } else {
        const res = await fetchIslamHouseItems(section, language, nextPage, 18);
        setIhItems((prev) => {
          const merged = [...prev, ...res.data];
          return Array.from(new Map(merged.map((b) => [b.id, b])).values());
        });
        setPage(nextPage);
        setTotalPages(res.totalPages);
        setTotalItems(res.totalItems);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const handleToggleInlinePreview = async (item: IslamHouseItem) => {
    if (inlineExpandedId === item.id) {
      setInlineExpandedId(null);
      setInlinePdfPreviewUrl(null);
      return;
    }
    setInlineExpandedId(item.id);
    setInlinePdfPreviewUrl(null);
    const key = `${language}-${item.id}`;
    const existing = inlineDetails[key] || (item.attachments && item.attachments.length > 0 ? item : null);
    if (existing && language !== 'hinglish') {
      const firstPdf = existing.attachments?.find(isPdfAttachment);
      if (firstPdf) setInlinePdfPreviewUrl(firstPdf.url);
      if (existing.full_description) return;
    }
    setLoadingInlineKey(key);
    try {
      const reqLang = language === 'hinglish' ? 'hinglish' : item.source_language || language;
      const full = await fetchIslamHouseItemDetails(item.id, reqLang);
      if (full) {
        setInlineDetails((prev) => ({ ...prev, [key]: full }));
        const firstPdf = full.attachments?.find(isPdfAttachment);
        if (firstPdf) setInlinePdfPreviewUrl(firstPdf.url);
      }
    } finally {
      setLoadingInlineKey(null);
    }
  };

  const handleOpenItem = async (item: IslamHouseItem, autoPreviewPdf = false) => {
    setDetailModal(item);
    const shouldAutoOpenPdf = autoPreviewPdf || section === 'khotab';
    const existingPdf = item.attachments?.find(isPdfAttachment);
    setActivePdfUrl(shouldAutoOpenPdf && existingPdf ? existingPdf.url : null);

    if (item.attachments && item.attachments.length > 0 && item.full_description && language !== 'hinglish') {
      return;
    }
    setLoadingDetail(true);
    const full = await fetchIslamHouseItemDetails(item.id, language);
    setLoadingDetail(false);
    if (full) {
      setDetailModal(full);
      if (shouldAutoOpenPdf) {
        const fetchedPdf = full.attachments?.find(isPdfAttachment);
        if (fetchedPdf) {
          setActivePdfUrl(fetchedPdf.url);
        }
      }
      if (!ISLAMHOUSE_SUPPORTED_LANGS.has(appLanguage)) {
        const key = `ih-${appLanguage}-${full.id}`;
        const bodyTxt = full.full_description || full.description || '';
        const [tH, bH] = await Promise.all([
          translateTextToLanguage(full.title, appLanguage, 'en'),
          bodyTxt ? translateTextToLanguage(bodyTxt, appLanguage, 'en') : Promise.resolve(''),
        ]);
        setHinglishOverrides((prev) => ({
          ...prev,
          [key]: { title: tH || undefined, body: bH || undefined, fullBody: bH || undefined },
        }));
      }
    }
  };

  const closeDetailModalFromUI = () => {
    setDetailModal(null);
    setActivePdfUrl(null);
    dismissBackOverlay('library-detail-modal');
  };

  const handleToggleSaveIhLibraryItem = async (
    item: IslamHouseItem,
    itemSection: LibrarySection = section
  ) => {
    const saveId = `library-${itemSection}-${item.id}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const full =
      item.attachments && item.attachments.length > 0 && item.full_description
        ? item
        : (await fetchIslamHouseItemDetails(item.id, language)) || item;
    const author = full.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
    const secLabel =
      itemSection === 'books'
        ? 'Books & PDFs'
        : itemSection === 'fatwa'
        ? 'Fatwas'
        : itemSection === 'khotab'
        ? 'Friday Khutbahs'
        : 'Articles';

    saveItem({
      id: saveId,
      kind: 'library',
      sourceLabel: `Library · ${secLabel} (${language.toUpperCase()})`,
      title: full.title,
      subtitle: author,
      bodyText: full.full_description || full.description,
      navPayload: {
        tab: 'library',
        librarySection: itemSection,
        itemId: full.id,
        language,
        attachments: full.attachments,
      },
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTafseer = normalizedQuery
    ? tafseerItems.filter(
        (t) =>
          (t.tafseer || '').toLowerCase().includes(normalizedQuery) ||
          (t.arabic_text || '').includes(searchQuery.trim()) ||
          (t.sura?.name || '').toLowerCase().includes(normalizedQuery)
      )
    : tafseerItems;

  const filteredIhItems = normalizedQuery
    ? ihItems.filter((item) => {
        const author = item.prepared_by?.find((p) => p.title)?.title || '';
        return (
          item.title.toLowerCase().includes(normalizedQuery) ||
          (item.description || '').toLowerCase().includes(normalizedQuery) ||
          author.toLowerCase().includes(normalizedQuery)
        );
      })
    : ihItems;

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background pb-60 md:pb-48 relative">
      <div className="max-w-4xl mx-auto px-6 md:px-10 pt-8 md:pt-12">
        {/* Clean Editorial Header (matching Surahs, Qur'an PDFs & Media) */}
        <div className="pb-6 border-b border-stone-200/80">
          <div className="flex items-center justify-between gap-4 mb-5">
            <button
              type="button"
              onClick={handleBackHome}
              className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 hover:text-brand-accent transition-colors"
            >
              <ArrowLeft size={15} />
              <span>Back to Home</span>
            </button>
            <GlobalLanguagePicker onLanguageChange={() => setPage(1)} />
          </div>

          <p className="font-amiri text-2xl text-brand-accent mb-1">المكتبة الإسلامية</p>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tracking-tight">
                Islamic Library &amp; Tafseer
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                Explore authentic scholarly books, Risalat Al-Haramain Qur&apos;an Tafseer, articles, fatwas, and Friday Khutbahs.
              </p>
            </div>
            {!loading && totalItems > 0 && (
              <span className="text-xs font-mono text-stone-400 tabular-nums shrink-0">
                {totalItems.toLocaleString()} Items
                {totalPages > 1 ? ` · Page ${page}/${totalPages}` : ''}
              </span>
            )}
          </div>

          {/* Section Category Tabs */}
          <div className="mt-6 flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-stone-200/70">
            {[
              { id: 'books', label: 'Books & PDFs', icon: BookText },
              { id: 'tafseer', label: "Qur'an Tafseer", icon: ScrollText },
              { id: 'articles', label: 'Articles', icon: FileText },
              { id: 'fatwa', label: 'Fatwas', icon: Scale },
              { id: 'khotab', label: 'Khutbahs', icon: Mic },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSection(tab.id as LibrarySection);
                    setPage(1);
                    setSearchQuery('');
                  }}
                  className={`pb-2.5 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-brand-accent text-stone-900 font-semibold'
                      : 'border-transparent text-stone-400 hover:text-stone-800'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-brand-accent' : ''} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Row */}
          <div className="mt-5">
            <div className="relative flex-1 group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
              <Search
                size={16}
                className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles, authors, Surahs, fatwas, or khutbah topics..."
                className="w-full pl-7 pr-2 py-2.5 bg-transparent border-none outline-none text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
            <p className="text-sm text-stone-500">Loading authentic scholarship...</p>
          </div>
        ) : section === 'tafseer' ? (
          filteredTafseer.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-playfair text-lg text-stone-800">No Tafseer entries found</p>
              <p className="text-xs text-stone-500">
                No verses match your search filter.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="divide-y divide-stone-200/70 max-w-3xl"
            >
              {filteredTafseer.map((item) => {
                const saveId = `library-tafseer-${item.id}`;
                const saved = isItemSaved(saveId);
                const surahLabel =
                  item.sura?.name || (item.sura_id ? `Surah ${item.sura_id}` : "Noble Qur'an");
                const tKey = `${appLanguage}-tafseer-${item.id}`;
                const tOverride = hinglishOverrides[tKey];
                const tTranslating = Boolean(loadingHinglishKeys[tKey]);
                return (
                  <article key={item.id} className="py-8 space-y-4">
                    <div className="flex items-center justify-between text-xs font-mono text-brand-accent">
                      <span className="tabular-nums">
                        {surahLabel}
                        {item.aya_number ? ` · Ayah ${item.aya_number}` : ''}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-stone-400 hidden sm:inline">
                          Risalat Al-Haramain Tafseer
                        </span>
                        {(appLanguage === 'en' || appLanguage === 'ar') && (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleHinglish(tKey, async () => {
                                const srcLang: 'en' | 'ar' = appLanguage === 'ar' ? 'ar' : 'en';
                                const bodyH = await translateTextToHinglish(item.tafseer || '', srcLang);
                                return { body: bodyH || undefined };
                              })
                            }
                            className={`inline-flex items-center gap-1 font-sans text-xs font-semibold whitespace-nowrap transition-colors ${
                              tOverride ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                            }`}
                          >
                            {tTranslating ? (
                              <Loader2 size={12} className="animate-spin text-brand-accent" />
                            ) : (
                              <Languages size={12} />
                            )}
                            <span>{tOverride ? 'Original' : 'Hinglish'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            toggleSavedItem({
                              id: saveId,
                              kind: 'library',
                              sourceLabel: `Library · Qur'an Tafseer · ${surahLabel}`,
                              title: `${surahLabel}${item.aya_number ? ` · Ayah ${item.aya_number}` : ''}`,
                              arabicText: item.arabic_text,
                              bodyText: item.tafseer,
                              referenceText: 'Risalat Al-Haramain Tafseer',
                              navPayload: {
                                tab: 'library',
                                librarySection: 'tafseer',
                                itemId: item.id,
                                language,
                              },
                            })
                          }
                          aria-label={saved ? 'Remove saved tafseer' : 'Save tafseer'}
                          className={`p-1 transition-colors ${
                            saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                          }`}
                        >
                          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>
                    <p className="rtl font-amiri text-3xl text-stone-900 leading-loose text-right">
                      {item.arabic_text}
                    </p>
                    <p className="text-sm md:text-base text-stone-700 leading-relaxed pt-3 border-t border-stone-100">
                      {tOverride?.body || item.tafseer}
                    </p>
                  </article>
                );
              })}
            </motion.div>
          )
        ) : filteredIhItems.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="font-playfair text-lg text-stone-800">No items found</p>
            <p className="text-xs text-stone-500">
              Try clearing your filter or switching the translation language above.
            </p>
          </div>
        ) : section === 'books' ? (
          /* Books & PDFs: Inline PDF/MP3/MP4 previews right on the page + Reader Modal */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="divide-y divide-stone-200/70"
          >
            {filteredIhItems.map((item) => {
              const author = item.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
              const pdfAttachment = item.attachments?.find(isPdfAttachment);
              const saved = isItemSaved(`library-books-${item.id}`);
              const key = `${language}-${item.id}`;
              const isExpanded = inlineExpandedId === item.id;
              const detail = inlineDetails[key] || item;
              const isLoadingInline = loadingInlineKey === key;
              const inlineAudios = (detail.attachments || []).filter(isAudioAttachment);
              const inlineVideos = (detail.attachments || []).filter(isVideoAttachment);
              const inlinePdfs = (detail.attachments || []).filter(isPdfAttachment);
              const hKey = `ih-${appLanguage}-${item.id}`;
              const hOverride = hinglishOverrides[hKey];
              const hTranslating = Boolean(loadingHinglishKeys[hKey]);

              return (
                <article key={item.id} className="py-7 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-5 group">
                    {item.image && (
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item, true)}
                        className="w-24 sm:w-28 aspect-[3/4] rounded-lg overflow-hidden bg-stone-100 shrink-0 shadow-sm"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = APP_IMAGES.manuscript;
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </button>
                    )}

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-mono text-brand-accent truncate tabular-nums">
                          Book · {author} · {item.num_attachments || item.attachments?.length || 1} file
                          {(item.num_attachments || item.attachments?.length || 1) !== 1 ? 's' : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleToggleSaveIhLibraryItem(item, 'books')}
                          aria-label={saved ? 'Remove saved book' : 'Save book'}
                          className={`p-1.5 transition-colors shrink-0 ${
                            saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                          }`}
                        >
                          <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item)}
                        className="text-left block"
                      >
                        <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors leading-snug">
                          {hOverride?.title || item.title}
                        </h3>
                      </button>
                      {(hOverride?.body || item.description) && (
                        <p className="text-sm text-stone-600 line-clamp-3 leading-relaxed max-w-3xl">
                          {hOverride?.body || item.description}
                        </p>
                      )}
                      <div className="pt-1.5 flex flex-wrap items-center gap-5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleInlinePreview(item)}
                          className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap transition-colors"
                        >
                          <FileText size={13} />
                          <span>{isExpanded ? 'Hide Inline Preview' : 'Preview PDF / Media'}</span>
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenItem(item, true)}
                          className="font-medium text-stone-600 hover:text-brand-accent whitespace-nowrap transition-colors"
                        >
                          Reader Modal →
                        </button>
                        {language !== 'hinglish' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleHinglish(hKey, async () => {
                                const srcLang: 'en' | 'ur' | 'ar' =
                                  language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                                const [tH, bH] = await Promise.all([
                                  translateTextToHinglish(item.title, srcLang),
                                  item.description
                                    ? translateTextToHinglish(item.description, srcLang)
                                    : Promise.resolve(''),
                                ]);
                                return { title: tH || undefined, body: bH || undefined };
                              })
                            }
                            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors ${
                              hOverride ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                            }`}
                          >
                            {hTranslating ? (
                              <Loader2 size={12} className="animate-spin text-brand-accent" />
                            ) : (
                              <Languages size={12} />
                            )}
                            <span>{hOverride ? 'Original' : 'Hinglish'}</span>
                          </button>
                        )}
                        {pdfAttachment && (
                          <a
                            href={pdfAttachment.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-stone-500 hover:text-brand-accent whitespace-nowrap transition-colors"
                          >
                            <Download size={13} className="text-brand-accent" />
                            <span>Save PDF ({pdfAttachment.size})</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 p-4 sm:p-5 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-4">
                      {isLoadingInline ? (
                        <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                          <Loader2 size={14} className="animate-spin text-brand-accent" />
                          <span>Loading PDF, MP3 &amp; MP4 attachments...</span>
                        </div>
                      ) : (
                        <>
                          {inlineVideos.map((att, idx) => (
                            <div key={`v-${idx}`} className="space-y-1.5 max-w-3xl">
                              <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                                <Film size={13} className="text-brand-accent" />
                                <span>{att.description || item.title} · {att.size}</span>
                              </p>
                              <div className="bg-black rounded-xl overflow-hidden aspect-video">
                                <video src={att.url} controls playsInline preload="metadata" className="w-full h-full" />
                              </div>
                            </div>
                          ))}

                          {inlineAudios.map((att, idx) => (
                            <div key={`a-${idx}`} className="py-2 space-y-1.5 max-w-3xl">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                                  <Headphones size={13} className="text-brand-accent shrink-0" />
                                  <span className="truncate">{att.description || item.title}</span>
                                </span>
                                <span className="font-mono text-stone-400 shrink-0">{att.size}</span>
                              </div>
                              <audio controls preload="none" src={att.url} className="w-full h-9" />
                            </div>
                          ))}

                          {inlinePdfs.length > 0 && (
                            <div className="divide-y divide-stone-200/50 max-w-3xl">
                              {inlinePdfs.map((att, idx) => {
                                const isViewing = inlinePdfPreviewUrl === att.url;
                                return (
                                  <div key={`p-${idx}`} className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <span className="font-medium text-stone-800 truncate min-w-0">
                                      {att.description || item.title}
                                    </span>
                                    <div className="flex items-center gap-4 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setInlinePdfPreviewUrl(isViewing ? null : att.url)}
                                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap"
                                      >
                                        <FileText size={13} />
                                        <span>{isViewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                      </button>
                                      <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-mono text-stone-500 hover:text-brand-accent whitespace-nowrap"
                                      >
                                        <span>{att.extension_type} · {att.size}</span>
                                        <Download size={13} />
                                      </a>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {inlinePdfPreviewUrl && (
                            <InPagePdfViewer url={inlinePdfPreviewUrl} title={item.title} />
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </motion.div>
        ) : (
          /* Articles, Fatwas, Khutbahs: Clean unboxed hairline-divided list with Inline Previews */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="divide-y divide-stone-200/70 max-w-3xl"
          >
            {filteredIhItems.map((item) => {
              const author = item.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
              const saved = isItemSaved(`library-${section}-${item.id}`);
              const key = `${language}-${item.id}`;
              const isExpanded = inlineExpandedId === item.id;
              const detail = inlineDetails[key] || item;
              const isLoadingInline = loadingInlineKey === key;
              const inlineAudios = (detail.attachments || []).filter(isAudioAttachment);
              const inlineVideos = (detail.attachments || []).filter(isVideoAttachment);
              const inlinePdfs = (detail.attachments || []).filter(isPdfAttachment);
              const hKey = `ih-${appLanguage}-${item.id}`;
              const hOverride = hinglishOverrides[hKey];
              const hTranslating = Boolean(loadingHinglishKeys[hKey]);

              return (
                <article key={item.id} className="py-7 space-y-3 group">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-mono text-brand-accent truncate tabular-nums">
                      {section === 'fatwa'
                        ? 'Fatwa'
                        : section === 'khotab'
                        ? 'Friday Khutbah'
                        : 'Article'}{' '}
                      · {author} · {item.num_attachments || item.attachments?.length || 0} file
                      {(item.num_attachments || item.attachments?.length || 0) !== 1 ? 's' : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleToggleSaveIhLibraryItem(item, section)}
                      aria-label={saved ? 'Remove saved item' : 'Save item'}
                      className={`p-1.5 transition-colors shrink-0 ${
                        saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                      }`}
                    >
                      <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="w-full text-left block space-y-1.5"
                  >
                    <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors leading-snug">
                      {hOverride?.title || item.title}
                    </h3>
                    {(hOverride?.body || item.description) && (
                      <p className="text-sm text-stone-600 line-clamp-3 leading-relaxed">
                        {hOverride?.body || item.description}
                      </p>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center gap-5 text-xs pt-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleInlinePreview(item)}
                      className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap transition-colors"
                    >
                      <FileText size={13} />
                      <span>{isExpanded ? 'Hide Preview' : 'Preview Full Text / PDF / Media'}</span>
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item, true)}
                      className="font-medium text-stone-600 hover:text-brand-accent whitespace-nowrap transition-colors"
                    >
                      Reader Modal →
                    </button>
                    {language !== 'hinglish' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleHinglish(hKey, async () => {
                            const srcLang: 'en' | 'ur' | 'ar' =
                              language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                            const [tH, bH, fbH] = await Promise.all([
                              translateTextToHinglish(item.title, srcLang),
                              item.description
                                ? translateTextToHinglish(item.description, srcLang)
                                : Promise.resolve(''),
                              detail.full_description
                                ? translateTextToHinglish(detail.full_description, srcLang)
                                : Promise.resolve(''),
                            ]);
                            return {
                              title: tH || undefined,
                              body: bH || undefined,
                              fullBody: fbH || undefined,
                            };
                          })
                        }
                        className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors ${
                          hOverride ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                        }`}
                      >
                        {hTranslating ? (
                          <Loader2 size={12} className="animate-spin text-brand-accent" />
                        ) : (
                          <Languages size={12} />
                        )}
                        <span>{hOverride ? 'Original' : 'Hinglish'}</span>
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="mt-3 p-4 sm:p-5 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-4">
                      {isLoadingInline ? (
                        <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                          <Loader2 size={14} className="animate-spin text-brand-accent" />
                          <span>Loading full text &amp; media attachments...</span>
                        </div>
                      ) : (
                        <>
                          {(hOverride?.fullBody || hOverride?.body || detail.full_description) && (
                            <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                              {hOverride?.fullBody || hOverride?.body || detail.full_description}
                            </p>
                          )}

                          {inlineVideos.map((att, idx) => (
                            <div key={`v-${idx}`} className="space-y-1.5">
                              <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                                <Film size={13} className="text-brand-accent" />
                                <span>{att.description || item.title} · {att.size}</span>
                              </p>
                              <div className="bg-black rounded-xl overflow-hidden aspect-video">
                                <video src={att.url} controls playsInline preload="metadata" className="w-full h-full" />
                              </div>
                            </div>
                          ))}

                          {inlineAudios.map((att, idx) => (
                            <div key={`a-${idx}`} className="py-2 space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                                  <Headphones size={13} className="text-brand-accent shrink-0" />
                                  <span className="truncate">{att.description || item.title}</span>
                                </span>
                                <span className="font-mono text-stone-400 shrink-0">{att.size}</span>
                              </div>
                              <audio controls preload="none" src={att.url} className="w-full h-9" />
                            </div>
                          ))}

                          {inlinePdfs.length > 0 && (
                            <div className="divide-y divide-stone-200/50">
                              {inlinePdfs.map((att, idx) => {
                                const isViewing = inlinePdfPreviewUrl === att.url;
                                return (
                                  <div key={`p-${idx}`} className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <span className="font-medium text-stone-800 truncate min-w-0">
                                      {att.description || item.title}
                                    </span>
                                    <div className="flex items-center gap-4 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setInlinePdfPreviewUrl(isViewing ? null : att.url)}
                                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap"
                                      >
                                        <FileText size={13} />
                                        <span>{isViewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                      </button>
                                      <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-mono text-stone-500 hover:text-brand-accent whitespace-nowrap"
                                      >
                                        <span>{att.extension_type} · {att.size}</span>
                                        <Download size={13} />
                                      </a>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {inlinePdfPreviewUrl && (
                            <InPagePdfViewer url={inlinePdfPreviewUrl} title={item.title} />
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </motion.div>
        )}

        {totalPages > 1 && (
          <div className="flex flex-col items-center gap-4 pt-10 border-t border-stone-200/70 mt-6">
            {page < totalPages && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleAppendNextPage}
                className="text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 disabled:opacity-40 transition-colors"
              >
                {loadingMore
                  ? 'Loading Next Page...'
                  : `Load & Append Next Page (${page + 1} of ${totalPages})`}
              </button>
            )}

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
              >
                ← Previous
              </button>
              <span className="text-xs font-mono text-stone-500 tabular-nums">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
              >
                Next →
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseInt(jumpPageInput, 10);
                  if (!Number.isNaN(num)) {
                    setPage(Math.max(1, Math.min(totalPages, num)));
                    setJumpPageInput('');
                  }
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  placeholder={`1–${totalPages}`}
                  aria-label="Jump to library page"
                  className="w-16 px-2 py-1 text-xs font-mono border-b border-stone-300 bg-transparent outline-none focus:border-brand-accent text-center tabular-nums"
                />
                <button
                  type="submit"
                  className="text-xs font-medium text-brand-accent hover:text-stone-900"
                >
                  Go
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Warm-Alabaster Item Reader Modal with Multi-Page In-Page PDF Viewer */}
      {detailModal && (() => {
        const modalHKey = `ih-${appLanguage}-${detailModal.id}`;
        const modalOverride = hinglishOverrides[modalHKey];
        const modalTranslating = Boolean(loadingHinglishKeys[modalHKey]);
        return (
        <div
          className="fixed inset-0 z-[90] bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={closeDetailModalFromUI}
        >
          <div
            className={`bg-brand-background rounded-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 md:p-8 shadow-2xl border border-stone-200 space-y-5 ${
              activePdfUrl || section === 'khotab' ? 'max-w-4xl' : 'max-w-2xl'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 pb-4">
              <div className="min-w-0">
                <p className="text-xs font-mono uppercase tracking-widest text-brand-accent mb-1">
                  {detailModal.type} · IslamHouse
                </p>
                <h2 className="font-playfair text-xl sm:text-2xl font-bold text-stone-900">
                  {modalOverride?.title || detailModal.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {language !== 'hinglish' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleHinglish(modalHKey, async () => {
                        const srcLang: 'en' | 'ur' | 'ar' =
                          language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                        const bodyTxt = detailModal.full_description || detailModal.description || '';
                        const [tH, bH] = await Promise.all([
                          translateTextToHinglish(detailModal.title, srcLang),
                          bodyTxt ? translateTextToHinglish(bodyTxt, srcLang) : Promise.resolve(''),
                        ]);
                        return { title: tH || undefined, fullBody: bH || undefined, body: bH || undefined };
                      })
                    }
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 transition-colors ${
                      modalOverride ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                    }`}
                  >
                    {modalTranslating ? (
                      <Loader2 size={13} className="animate-spin text-brand-accent" />
                    ) : (
                      <Languages size={13} />
                    )}
                    <span>{modalOverride ? 'Original' : 'Hinglish'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleSaveIhLibraryItem(detailModal, section)}
                  aria-label="Save item"
                  className={`p-2 transition-colors ${
                    isItemSaved(`library-${section}-${detailModal.id}`)
                      ? 'text-red-500'
                      : 'text-stone-400 hover:text-brand-accent'
                  }`}
                >
                  <Bookmark
                    size={18}
                    fill={
                      isItemSaved(`library-${section}-${detailModal.id}`)
                        ? 'currentColor'
                        : 'none'
                    }
                  />
                </button>
                <button
                  type="button"
                  onClick={closeDetailModalFromUI}
                  aria-label="Close detail"
                  className="p-2 text-stone-400 hover:text-stone-900"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {loadingDetail && (
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <Loader2 size={14} className="animate-spin text-brand-accent" />
                <span>
                  {section === 'khotab'
                    ? 'Loading Khutbah pages...'
                    : 'Loading full details & attachments...'}
                </span>
              </div>
            )}

            {(modalOverride?.fullBody || modalOverride?.body || detailModal.full_description || detailModal.description) && (
              <p className="text-sm md:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                {modalOverride?.fullBody || modalOverride?.body || detailModal.full_description || detailModal.description}
              </p>
            )}

            {/* Render Attached MP4 Video & MP3 Audio Previews Directly in Reader Modal */}
            {detailModal.attachments?.filter(isVideoAttachment).map((att, idx) => (
              <div key={`modal-v-${idx}`} className="space-y-1.5">
                <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                  <Film size={13} className="text-brand-accent" />
                  <span>{att.description || detailModal.title} · {att.size}</span>
                </p>
                <div className="bg-black rounded-xl overflow-hidden aspect-video">
                  <video src={att.url} controls playsInline preload="metadata" className="w-full h-full" />
                </div>
              </div>
            ))}

            {detailModal.attachments?.filter(isAudioAttachment).map((att, idx) => (
              <div key={`modal-a-${idx}`} className="py-2 space-y-1.5 border-y border-stone-200/60">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                    <Headphones size={13} className="text-brand-accent shrink-0" />
                    <span className="truncate">{att.description || detailModal.title}</span>
                  </span>
                  <span className="font-mono text-stone-400 shrink-0">{att.size}</span>
                </div>
                <audio controls preload="none" src={att.url} className="w-full h-9" />
              </div>
            ))}

            {/* Render All Pages of the Khutbah / PDF Directly Inside Webpage */}
            {activePdfUrl && (
              <InPagePdfViewer url={activePdfUrl} title={detailModal.title} />
            )}

            {detailModal.attachments && detailModal.attachments.length > 0 && (
              <div className="pt-4 border-t border-stone-200/80 divide-y divide-stone-200/60">
                <p className="text-xs font-mono uppercase tracking-widest text-stone-500 pb-2">
                  Files &amp; Editions
                </p>
                {detailModal.attachments.map((att, i) => {
                  const isPdf = isPdfAttachment(att);
                  const isViewingThis = activePdfUrl === att.url;
                  return (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-sm font-medium text-stone-900 truncate">
                          {att.description || detailModal.title}
                        </p>
                        <p className="text-xs font-mono text-stone-500">
                          {att.extension_type} · {att.size}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        {isPdf && (
                          <button
                            type="button"
                            onClick={() =>
                              setActivePdfUrl(isViewingThis ? null : att.url)
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                          >
                            <FileText size={14} />
                            <span>
                              {isViewingThis ? 'Hide Pages' : 'Read All Pages'}
                            </span>
                          </button>
                        )}
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Download ${att.description || detailModal.title}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-brand-accent transition-colors"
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
