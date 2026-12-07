"use client";

import React, { useEffect, useState } from 'react';
import {
  BookText,
  FileText,
  Scale,
  ScrollText,
  Globe,
  Loader2,
  ExternalLink,
  X,
  Search,
  Mic,
  ChevronDown,
  Check,
  Download,
  Bookmark,
  Headphones,
  Film,
  ChevronUp,
} from 'lucide-react';
import {
  fetchIslamHouseItems,
  fetchIslamHouseItemDetails,
  fetchRisalaQuranTafseer,
} from '@/lib/api';
import { IslamHouseAttachment, IslamHouseItem, RisalaQuranItem } from '@/lib/types';
import { InPagePdfViewer } from '@/components/library/InPagePdfViewer';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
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

const LIBRARY_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ru', label: 'Русский' },
  { code: 'fa', label: 'فارسی' },
  { code: 'pt', label: 'Português' },
  { code: 'bs', label: 'Bosanski' },
];

export const LibraryView = () => {
  const [section, setSection] = useState<LibrarySection>('books');
  const [language, setLanguage] = useState('en');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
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
  const { isItemSaved, saveItem, removeSavedItem, toggleSavedItem } = useBookmarkStore();
  const { desktopTab, mobileTab, activeSurah } = useAppStore();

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
    if (existing) {
      const firstPdf = existing.attachments?.find(isPdfAttachment);
      if (firstPdf) setInlinePdfPreviewUrl(firstPdf.url);
      if (existing.full_description) return;
    }
    setLoadingInlineKey(key);
    try {
      const full = await fetchIslamHouseItemDetails(item.id, item.source_language || language);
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

    if (item.attachments && item.attachments.length > 0 && item.full_description) {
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

  const activeLangLabel =
    LIBRARY_LANGUAGES.find((l) => l.code === language)?.label || language.toUpperCase();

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
    <div className="flex-1 overflow-y-auto bg-brand-background relative">
      {/* Compact Scrollable Header (scrolls naturally with content, keeps full reading viewport) */}
      <div className="bg-brand-background border-b border-stone-200/70 px-5 sm:px-6 pt-3 pb-1">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-3 pb-1.5">
            <h1 className="font-playfair text-lg sm:text-xl font-bold text-stone-900 truncate min-w-0">
              Islamic Library &amp; Tafseer
            </h1>

            {/* Viewport-Safe Warm-Alabaster Language Picker */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-brand-accent border-b border-stone-200 pb-0.5 transition-colors max-w-[140px]"
              >
                <Globe size={13} className="text-brand-accent shrink-0" />
                <span className="truncate">{activeLangLabel}</span>
                <ChevronDown
                  size={12}
                  className={`shrink-0 transition-transform duration-200 ${langMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {langMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setLangMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 top-full mt-1.5 z-50 w-52 max-w-[calc(100vw-2.5rem)] max-h-[60vh] overflow-y-auto bg-brand-background rounded-xl shadow-xl border border-stone-200/90 py-1 px-1 divide-y divide-stone-200/50">
                    {LIBRARY_LANGUAGES.map((l) => {
                      const selected = l.code === language;
                      return (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => {
                            setLanguage(l.code);
                            setPage(1);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs rounded-lg transition-colors text-left ${
                            selected
                              ? 'bg-brand-accent/[0.08] font-semibold text-stone-900'
                              : 'text-stone-700 hover:bg-stone-900/[0.04]'
                          }`}
                        >
                          <span className="truncate">{l.label}</span>
                          {selected && <Check size={14} className="text-brand-accent shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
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
                    className={`py-2 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      active
                        ? 'border-brand-accent text-stone-900'
                        : 'border-transparent text-stone-400 hover:text-stone-900'
                    }`}
                  >
                    <Icon size={13} className={active ? 'text-brand-accent' : ''} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-56 group border-b border-stone-200 focus-within:border-brand-accent transition-colors pb-1 mb-1 sm:mb-0">
              <Search
                size={13}
                className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter titles, authors, or topics..."
                className="w-full pl-5 pr-2 py-0.5 bg-transparent text-xs text-stone-900 placeholder:text-stone-400 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Open Editorial Body */}
      <div className="px-6 pt-6 pb-60 md:pb-48 max-w-5xl mx-auto w-full">
        {!loading && totalItems > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-2 border-b border-stone-200/70 text-[11px] font-mono text-stone-400">
            <span>
              {totalItems.toLocaleString()} Items Available ({language.toUpperCase()})
            </span>
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
            <p className="text-sm text-stone-500">Loading authentic scholarship...</p>
          </div>
        ) : section === 'tafseer' ? (
          filteredTafseer.length === 0 ? (
            <p className="text-center text-stone-500 py-16 text-sm">
              No Tafseer verses match your filter.
            </p>
          ) : (
            <div className="divide-y divide-stone-200/70 max-w-3xl">
              {filteredTafseer.map((item) => {
                const saveId = `library-tafseer-${item.id}`;
                const saved = isItemSaved(saveId);
                const surahLabel =
                  item.sura?.name || (item.sura_id ? `Surah ${item.sura_id}` : "Noble Qur'an");
                return (
                  <article key={item.id} className="py-8 space-y-4">
                    <div className="flex items-center justify-between text-xs font-mono text-brand-accent">
                      <span>
                        {surahLabel}
                        {item.aya_number ? ` · Ayah ${item.aya_number}` : ''}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-stone-400 hidden sm:inline">
                          Risalat Al-Haramain Tafseer
                        </span>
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
                    <p className="text-sm md:text-base text-stone-600 leading-relaxed pt-3 border-t border-stone-100">
                      {item.tafseer}
                    </p>
                  </article>
                );
              })}
            </div>
          )
        ) : filteredIhItems.length === 0 ? (
          <p className="text-center text-stone-500 py-16 text-sm">
            No items found for this language or search.
          </p>
        ) : section === 'books' ? (
          /* Books & PDFs: Inline PDF/MP3/MP4 previews right on the page + Reader Modal */
          <div className="divide-y divide-stone-200/70">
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

              return (
                <article key={item.id} className="py-6 space-y-4">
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
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </button>
                    )}

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent truncate">
                          Book · {author} · {item.num_attachments || item.attachments?.length || 1} file
                          {(item.num_attachments || item.attachments?.length || 1) !== 1 ? 's' : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleToggleSaveIhLibraryItem(item, 'books')}
                          aria-label={saved ? 'Remove saved book' : 'Save book'}
                          className={`p-1 transition-colors shrink-0 ${
                            saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                          }`}
                        >
                          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item)}
                        className="text-left block"
                      >
                        <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                          {item.title}
                        </h3>
                      </button>
                      {item.description && (
                        <p className="text-sm text-stone-600 line-clamp-3 leading-relaxed max-w-3xl">
                          {item.description}
                        </p>
                      )}
                      <div className="pt-1 flex flex-wrap items-center gap-5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleInlinePreview(item)}
                          className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                        >
                          <FileText size={13} />
                          <span>{isExpanded ? 'Hide Inline Preview' : 'Preview PDF / Media on Page'}</span>
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenItem(item, true)}
                          className="font-semibold text-stone-600 hover:text-brand-accent transition-colors"
                        >
                          Full Reader Modal →
                        </button>
                        {pdfAttachment && (
                          <a
                            href={pdfAttachment.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-stone-600 hover:text-brand-accent transition-colors"
                          >
                            <Download size={13} className="text-brand-accent" />
                            <span>Save PDF ({pdfAttachment.size})</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pl-3 sm:pl-4 border-l-2 border-brand-accent/40 space-y-4">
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
                                  <div key={`p-${idx}`} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <span className="font-medium text-stone-800 truncate min-w-0">
                                      {att.description || item.title}
                                    </span>
                                    <div className="flex items-center gap-4 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setInlinePdfPreviewUrl(isViewing ? null : att.url)}
                                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900"
                                      >
                                        <FileText size={13} />
                                        <span>{isViewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                      </button>
                                      <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-mono text-stone-500 hover:text-brand-accent"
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
          </div>
        ) : (
          /* Articles, Fatwas, Khutbahs: Clean unboxed hairline-divided list with Inline Previews */
          <div className="divide-y divide-stone-200/70 max-w-3xl">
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

              return (
                <article key={item.id} className="py-7 space-y-3 group">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent truncate">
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
                      className={`p-1 transition-colors shrink-0 ${
                        saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                      }`}
                    >
                      <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenItem(item)}
                    className="w-full text-left block space-y-1.5"
                  >
                    <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-sm text-stone-600 line-clamp-3 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center gap-5 text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleInlinePreview(item)}
                      className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                    >
                      <FileText size={13} />
                      <span>{isExpanded ? 'Hide Preview' : 'Preview Full Text / PDF / Media'}</span>
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item, true)}
                      className="font-medium text-stone-500 hover:text-brand-accent transition-colors"
                    >
                      Open Reader Modal →
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pl-3 sm:pl-4 border-l-2 border-brand-accent/40 space-y-4 pt-1">
                      {isLoadingInline ? (
                        <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                          <Loader2 size={14} className="animate-spin text-brand-accent" />
                          <span>Loading full text &amp; media attachments...</span>
                        </div>
                      ) : (
                        <>
                          {detail.full_description && (
                            <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                              {detail.full_description}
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
                                  <div key={`p-${idx}`} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <span className="font-medium text-stone-800 truncate min-w-0">
                                      {att.description || item.title}
                                    </span>
                                    <div className="flex items-center gap-4 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setInlinePdfPreviewUrl(isViewing ? null : att.url)}
                                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900"
                                      >
                                        <FileText size={13} />
                                        <span>{isViewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                      </button>
                                      <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-mono text-stone-500 hover:text-brand-accent"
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
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex flex-col items-center gap-4 pt-10">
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
      {detailModal && (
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
                  {detailModal.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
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

            {(detailModal.full_description || detailModal.description) && (
              <p className="text-sm md:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                {detailModal.full_description || detailModal.description}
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
      )}
    </div>
  );
};
