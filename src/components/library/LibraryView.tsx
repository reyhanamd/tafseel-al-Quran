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

type LibrarySection = 'books' | 'tafseer' | 'articles' | 'fatwa' | 'khotab';

const LIBRARY_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'id', label: 'Bahasa Indonesia' },
];

export const LibraryView = () => {
  const [section, setSection] = useState<LibrarySection>('books');
  const [language, setLanguage] = useState('en');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  const [tafseerItems, setTafseerItems] = useState<RisalaQuranItem[]>([]);
  const [ihItems, setIhItems] = useState<IslamHouseItem[]>([]);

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

    if (section === 'tafseer') {
      fetchRisalaQuranTafseer(language === 'ar' ? 'ar' : 'en', page)
        .then((res) => {
          if (!cancelled) {
            setTafseerItems(res.data);
            setTotalPages(res.lastPage);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else {
      fetchIslamHouseItems(section, language, page, 18)
        .then((res) => {
          if (!cancelled) {
            setIhItems(res.data);
            setTotalPages(res.totalPages);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    }

    return () => {
      cancelled = true;
    };
  }, [section, language, page]);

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
    <div className="flex-1 overflow-auto bg-brand-background pb-[180px] md:pb-28 relative h-full flex flex-col">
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
      <div className="p-6 max-w-5xl mx-auto w-full flex-1">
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
          /* Books & PDFs: Show real book covers cleanly when available */
          <div className="divide-y divide-stone-200/70">
            {filteredIhItems.map((item) => {
              const author = item.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
              const pdfAttachment = item.attachments?.find((a) =>
                a.extension_type?.toLowerCase().includes('pdf')
              );
              const saved = isItemSaved(`library-books-${item.id}`);
              return (
                <article
                  key={item.id}
                  className="py-6 flex flex-col sm:flex-row sm:items-start gap-5 group"
                >
                  {item.image && (
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item)}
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
                        Book · {author}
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
                        onClick={() => handleOpenItem(item, true)}
                        className="font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                      >
                        Read Inside Page →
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
                </article>
              );
            })}
          </div>
        ) : (
          /* Articles, Fatwas, Khutbahs: Clean unboxed hairline-divided editorial list */
          <div className="divide-y divide-stone-200/70 max-w-3xl">
            {filteredIhItems.map((item) => {
              const author = item.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
              const saved = isItemSaved(`library-${section}-${item.id}`);
              return (
                <article key={item.id} className="py-7 group">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent truncate">
                      {section === 'fatwa'
                        ? 'Fatwa'
                        : section === 'khotab'
                        ? 'Friday Khutbah'
                        : 'Article'}{' '}
                      · {author}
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
                    className="w-full text-left block"
                  >
                    <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors mb-2">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-sm text-stone-600 line-clamp-3 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-6 pt-10">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
            >
              ← Previous
            </button>
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
            >
              Next →
            </button>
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
