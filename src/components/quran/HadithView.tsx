"use client";

import React, { useEffect, useState } from 'react';
import { useHadithStore } from '@/stores/useHadithStore';
import { useAppStore } from '@/stores/useAppStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { pushBackOverlay, dismissBackOverlay, clearOverlayEntryWithoutBack } from '@/lib/useBackNavigation';
import {
  ArrowLeft,
  Bookmark,
  Search,
  Loader2,
  Globe,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  X,
  FileText,
  Download,
  Headphones,
  Film,
} from 'lucide-react';
import {
  fetchHadeethEncLanguages,
  fetchHadeethEncAllCategories,
  fetchHadeethEncList,
  fetchHadeethEncOne,
  fetchRisalaFeaturedHadiths,
  fetchIslamHouseCategoryItems,
  fetchIslamHouseItemDetails,
} from '@/lib/api';
import {
  HadeethEncLanguage,
  HadeethEncCategory,
  HadeethEncListItem,
  HadeethEncDetail,
  RisalaHadithItem,
  IslamHouseAttachment,
  IslamHouseItem,
} from '@/lib/types';
import { InPagePdfViewer } from '@/components/library/InPagePdfViewer';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function isPdfAtt(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('pdf') || url.includes('.pdf');
}

function isAudioAtt(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext === 'mp3' || ext === 'm4a' || ext === 'ogg' || url.endsWith('.mp3') || url.endsWith('.m4a');
}

function isVideoAtt(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('mp4') || url.includes('.mp4');
}

export const HadithView = () => {
  const {
    activeHadithData,
    chapters,
    selectedChapter,
    setSelectedChapter,
    selectedStatus,
    setSelectedStatus,
    pageSize,
    setPageSize,
    isLoadingHadiths,
    isLoadingMore,
    activeCollectionId,
    collections,
    searchQuery,
    setSearchQuery,
    fetchBooksMetadata,
    fetchCollectionData,
    loadMore,
  } = useHadithStore();
  const { setMobileTab, desktopTab, mobileTab, activeSurah } = useAppStore();
  const { isItemSaved, toggleSavedItem, saveItem, removeSavedItem } = useBookmarkStore();

  const [sourceTab, setSourceTab] = useState<'hadeethenc' | 'books' | 'risala' | 'islamhouse' | 'pdfs'>(
    activeCollectionId === 'hadith-pdfs'
      ? 'pdfs'
      : activeCollectionId === 'islamhouse-sunnah'
      ? 'islamhouse'
      : activeCollectionId === 'risala-hadith'
      ? 'risala'
      : activeCollectionId === 'hadeethenc' || !activeCollectionId
      ? 'hadeethenc'
      : 'books'
  );
  const [jumpPageInput, setJumpPageInput] = useState('');

  // HadeethEnc state (all categories + subcategories)
  const [encLanguages, setEncLanguages] = useState<HadeethEncLanguage[]>([]);
  const [encLang, setEncLang] = useState('en');
  const [allEncCategories, setAllEncCategories] = useState<HadeethEncCategory[]>([]);
  const [activeRootId, setActiveRootId] = useState<string>('1');
  const [activeCatId, setActiveCatId] = useState<string>('1');
  const [encList, setEncList] = useState<HadeethEncListItem[]>([]);
  const [encSearch, setEncSearch] = useState('');
  const [encPage, setEncPage] = useState(1);
  const [encTotalPages, setEncTotalPages] = useState(1);
  const [encTotalItems, setEncTotalItems] = useState(0);
  const [loadingEnc, setLoadingEnc] = useState(false);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, HadeethEncDetail>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [openDetailId, setOpenDetailId] = useState<string | null>(null);

  // Risalat Al-Haramain Hadiths (paginated)
  const [risalaHadiths, setRisalaHadiths] = useState<RisalaHadithItem[]>([]);
  const [risalaPage, setRisalaPage] = useState(1);
  const [risalaLastPage, setRisalaLastPage] = useState(1);
  const [risalaTotal, setRisalaTotal] = useState(0);
  const [loadingRisala, setLoadingRisala] = useState(false);

  // IslamHouse Sunnah & Hadith Archive (Category 132381)
  const [ihSunnah, setIhSunnah] = useState<IslamHouseItem[]>([]);
  const [ihPage, setIhPage] = useState(1);
  const [ihTotalPages, setIhTotalPages] = useState(1);
  const [ihTotalItems, setIhTotalItems] = useState(0);
  const [loadingIh, setLoadingIh] = useState(false);
  const [loadingMoreIh, setLoadingMoreIh] = useState(false);
  const [ihJumpInput, setIhJumpInput] = useState('');
  const [ihExpandedId, setIhExpandedId] = useState<number | null>(null);
  const [ihInlineDetails, setIhInlineDetails] = useState<Record<number, IslamHouseItem>>({});
  const [loadingIhInlineId, setLoadingIhInlineId] = useState<number | null>(null);
  const [ihInlinePdfUrl, setIhInlinePdfUrl] = useState<string | null>(null);
  const [ihDetailModal, setIhDetailModal] = useState<IslamHouseItem | null>(null);
  const [ihModalPdfUrl, setIhModalPdfUrl] = useState<string | null>(null);

  // Complete Hadith PDFs (IslamHouse Category 132381 Books)
  const [pdfLang, setPdfLang] = useState<'en' | 'ur' | 'ar' | 'id' | 'tr' | 'fr' | 'es' | 'bn' | 'hi' | 'de' | 'ru'>('en');
  const [pdfBooks, setPdfBooks] = useState<IslamHouseItem[]>([]);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfTotalPages, setPdfTotalPages] = useState(1);
  const [pdfTotalItems, setPdfTotalItems] = useState(0);
  const [loadingPdfs, setLoadingPdfs] = useState(false);
  const [loadingMorePdfs, setLoadingMorePdfs] = useState(false);
  const [pdfJumpInput, setPdfJumpInput] = useState('');
  const [pdfSearch, setPdfSearch] = useState('');
  const [expandedPdfItems, setExpandedPdfItems] = useState<Record<string, IslamHouseItem>>({});
  const [openPdfKey, setOpenPdfKey] = useState<string | null>(null);
  const [loadingPdfKey, setLoadingPdfKey] = useState<string | null>(null);
  const [activePdfPreviewUrl, setActivePdfPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchBooksMetadata();
  }, [fetchBooksMetadata]);

  useEffect(() => {
    if (activeCollectionId === 'hadith-pdfs') {
      setSourceTab('pdfs');
    } else if (activeCollectionId === 'hadeethenc') {
      setSourceTab('hadeethenc');
    } else if (activeCollectionId === 'islamhouse-sunnah') {
      setSourceTab('islamhouse');
    } else if (activeCollectionId === 'risala-hadith') {
      setSourceTab('risala');
    } else if (activeCollectionId) {
      setSourceTab('books');
    }
  }, [activeCollectionId]);

  useEffect(() => {
    fetchHadeethEncLanguages().then((langs) => {
      if (langs.length > 0) setEncLanguages(langs);
    });
  }, []);

  // Load ALL HadeethEnc categories + subcategories when language changes
  useEffect(() => {
    if (sourceTab !== 'hadeethenc') return;
    setLoadingEnc(true);
    fetchHadeethEncAllCategories(encLang)
      .then((cats) => {
        setAllEncCategories(cats);
        const roots = cats.filter((c) => !c.parent_id);
        const firstId = roots[0]?.id || cats[0]?.id || '1';
        setActiveRootId(firstId);
        setActiveCatId(firstId);
        setEncPage(1);
        return fetchHadeethEncList(encLang, firstId, 1, 25);
      })
      .then((res) => {
        setEncList(res.data || []);
        setEncTotalPages(res.meta?.last_page || 1);
        setEncTotalItems(res.meta?.total_items || res.data?.length || 0);
      })
      .finally(() => setLoadingEnc(false));
  }, [encLang, sourceTab]);

  const handleSelectEncCategory = async (catId: string, page = 1, isRoot = false) => {
    if (isRoot) setActiveRootId(catId);
    setActiveCatId(catId);
    setEncPage(page);
    setLoadingEnc(true);
    try {
      const res = await fetchHadeethEncList(encLang, catId, page, 25);
      setEncList(res.data || []);
      setEncTotalPages(res.meta?.last_page || 1);
      setEncTotalItems(res.meta?.total_items || res.data?.length || 0);
    } finally {
      setLoadingEnc(false);
    }
  };

  const handleToggleEncDetail = async (id: string) => {
    if (openDetailId === id) {
      setOpenDetailId(null);
      return;
    }
    setOpenDetailId(id);
    const cacheKey = `${encLang}-${id}`;
    if (!expandedDetails[cacheKey]) {
      setLoadingDetailId(id);
      try {
        const detail = await fetchHadeethEncOne(id, encLang);
        if (detail) {
          setExpandedDetails((prev) => ({ ...prev, [cacheKey]: detail }));
        }
      } finally {
        setLoadingDetailId(null);
      }
    }
  };

  // Load Risala Hadiths paginated
  useEffect(() => {
    if (sourceTab !== 'risala') return;
    setLoadingRisala(true);
    fetchRisalaFeaturedHadiths(encLang === 'ar' ? 'ar' : 'en', risalaPage)
      .then((res) => {
        setRisalaHadiths(res.data);
        setRisalaLastPage(res.lastPage);
        setRisalaTotal(res.total);
      })
      .finally(() => setLoadingRisala(false));
  }, [sourceTab, risalaPage, encLang]);

  // Load IslamHouse Sunnah & Hadith Category (132381)
  useEffect(() => {
    if (sourceTab !== 'islamhouse') return;
    setLoadingIh(true);
    setIhExpandedId(null);
    setIhInlinePdfUrl(null);
    fetchIslamHouseCategoryItems(132381, encLang === 'ar' ? 'ar' : 'en', ihPage, 20)
      .then((res) => {
        setIhSunnah(res.data);
        setIhTotalPages(res.totalPages);
        setIhTotalItems(res.totalItems);
      })
      .finally(() => setLoadingIh(false));
  }, [sourceTab, ihPage, encLang]);

  const handleAppendIhPage = async () => {
    if (ihPage >= ihTotalPages || loadingMoreIh) return;
    const nextPage = ihPage + 1;
    setLoadingMoreIh(true);
    try {
      const res = await fetchIslamHouseCategoryItems(132381, encLang === 'ar' ? 'ar' : 'en', nextPage, 20);
      setIhSunnah((prev) => {
        const merged = [...prev, ...res.data];
        return Array.from(new Map(merged.map((i) => [i.id, i])).values());
      });
      setIhPage(nextPage);
      setIhTotalPages(res.totalPages);
      setIhTotalItems(res.totalItems);
    } finally {
      setLoadingMoreIh(false);
    }
  };

  // Load ALL Complete Hadith PDF Books from IslamHouse Category 132381 (type='books')
  useEffect(() => {
    if (sourceTab !== 'pdfs') return;
    setLoadingPdfs(true);
    setActivePdfPreviewUrl(null);
    fetchIslamHouseCategoryItems(132381, pdfLang, pdfPage, 50, 'books')
      .then((res) => {
        setPdfBooks(res.data);
        setPdfTotalPages(res.totalPages);
        setPdfTotalItems(res.totalItems);
      })
      .finally(() => setLoadingPdfs(false));
  }, [sourceTab, pdfLang, pdfPage]);

  const handleAppendPdfPage = async () => {
    if (pdfPage >= pdfTotalPages || loadingMorePdfs) return;
    const nextPage = pdfPage + 1;
    setLoadingMorePdfs(true);
    try {
      const res = await fetchIslamHouseCategoryItems(132381, pdfLang, nextPage, 50, 'books');
      setPdfBooks((prev) => {
        const merged = [...prev, ...res.data];
        return Array.from(new Map(merged.map((b) => [b.id, b])).values());
      });
      setPdfPage(nextPage);
      setPdfTotalPages(res.totalPages);
      setPdfTotalItems(res.totalItems);
    } finally {
      setLoadingMorePdfs(false);
    }
  };

  // Debounced search / chapter / grade / page-size filter for Classical Hadith Books
  useEffect(() => {
    if (
      sourceTab === 'books' &&
      activeCollectionId &&
      activeCollectionId !== 'hadeethenc' &&
      activeCollectionId !== 'islamhouse-sunnah' &&
      activeCollectionId !== 'risala-hadith'
    ) {
      const handler = setTimeout(() => {
        fetchCollectionData(
          activeCollectionId,
          1,
          searchQuery,
          selectedChapter,
          selectedStatus,
          pageSize,
          false
        );
      }, 350);
      return () => clearTimeout(handler);
    }
  }, [searchQuery, selectedChapter, selectedStatus, pageSize, activeCollectionId, sourceTab, fetchCollectionData]);

  useEffect(() => {
    if (!ihDetailModal) {
      clearOverlayEntryWithoutBack('hadith-ih-modal');
      return;
    }
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    pushBackOverlay(
      'hadith-ih-modal',
      () => setIhDetailModal(null),
      {
        tab: currentTab,
        surahNumber: activeSurah?.number ?? null,
        collectionId: activeCollectionId ?? null,
      }
    );
    return () => clearOverlayEntryWithoutBack('hadith-ih-modal');
  }, [ihDetailModal, activeCollectionId, activeSurah?.number, desktopTab, mobileTab]);

  const handleOpenIhItem = async (item: IslamHouseItem) => {
    setIhDetailModal(item);
    const existingPdf = item.attachments?.find(isPdfAtt);
    setIhModalPdfUrl(existingPdf ? existingPdf.url : null);
    const full = await fetchIslamHouseItemDetails(item.id, encLang === 'ar' ? 'ar' : 'en');
    if (full) {
      setIhDetailModal(full);
      const firstPdf = full.attachments?.find(isPdfAtt);
      if (firstPdf) setIhModalPdfUrl(firstPdf.url);
    }
  };

  const handleToggleIhInline = async (item: IslamHouseItem) => {
    if (ihExpandedId === item.id) {
      setIhExpandedId(null);
      setIhInlinePdfUrl(null);
      return;
    }
    setIhExpandedId(item.id);
    setIhInlinePdfUrl(null);
    const cached = ihInlineDetails[item.id] || (item.attachments && item.attachments.length > 0 ? item : null);
    if (cached) {
      const firstPdf = cached.attachments?.find(isPdfAtt);
      if (firstPdf) setIhInlinePdfUrl(firstPdf.url);
      if (cached.full_description) return;
    }
    setLoadingIhInlineId(item.id);
    try {
      const full = await fetchIslamHouseItemDetails(item.id, item.source_language || (encLang === 'ar' ? 'ar' : 'en'));
      if (full) {
        setIhInlineDetails((prev) => ({ ...prev, [item.id]: full }));
        const firstPdf = full.attachments?.find(isPdfAtt);
        if (firstPdf) setIhInlinePdfUrl(firstPdf.url);
      }
    } finally {
      setLoadingIhInlineId(null);
    }
  };

  const handleCloseIhModal = () => {
    setIhDetailModal(null);
    setIhModalPdfUrl(null);
    dismissBackOverlay('hadith-ih-modal');
  };

  const handleToggleSaveHadeethEnc = async (item: HadeethEncListItem) => {
    const saveId = `hadeethenc-${encLang}-${item.id}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const cacheKey = `${encLang}-${item.id}`;
    let detail = expandedDetails[cacheKey];
    if (!detail) {
      detail = (await fetchHadeethEncOne(item.id, encLang)) || undefined;
      if (detail) {
        setExpandedDetails((prev) => ({ ...prev, [cacheKey]: detail }));
      }
    }
    const notesParts: string[] = [];
    if (detail?.explanation) notesParts.push(detail.explanation);
    if (detail?.hints && detail.hints.length > 0) {
      notesParts.push('Benefits:\n• ' + detail.hints.join('\n• '));
    }
    saveItem({
      id: saveId,
      kind: 'hadith',
      sourceLabel: `Hadith · HadeethEnc (${encLang.toUpperCase()}) · #${item.id}`,
      title: item.title,
      bodyText: detail?.hadeeth || item.title,
      extraNotes: notesParts.length > 0 ? notesParts.join('\n\n') : undefined,
      referenceText: detail
        ? [detail.grade, detail.attribution, detail.reference].filter(Boolean).join(' · ')
        : undefined,
      navPayload: {
        tab: 'hadith',
        hadithCollectionId: 'hadeethenc',
        itemId: item.id,
        language: encLang,
      },
    });
  };

  const handleTogglePdfItem = async (id: number, lang: string) => {
    const key = `${lang}-${id}`;
    if (openPdfKey === key) {
      setOpenPdfKey(null);
      setActivePdfPreviewUrl(null);
      return;
    }
    setOpenPdfKey(key);
    setActivePdfPreviewUrl(null);
    if (!expandedPdfItems[key]) {
      setLoadingPdfKey(key);
      try {
        const full = await fetchIslamHouseItemDetails(id, lang);
        if (full) {
          setExpandedPdfItems((prev) => ({ ...prev, [key]: full }));
          const firstPdf = full.attachments?.find(isPdfAtt);
          if (firstPdf) setActivePdfPreviewUrl(firstPdf.url);
        }
      } finally {
        setLoadingPdfKey(null);
      }
    } else {
      const firstPdf = expandedPdfItems[key]?.attachments?.find(isPdfAtt);
      if (firstPdf) setActivePdfPreviewUrl(firstPdf.url);
    }
  };

  const handleBookPageJump = (pageNumber: number) => {
    if (!activeCollectionId || !activeHadithData) return;
    const clamped = Math.max(1, Math.min(activeHadithData.last_page, pageNumber));
    fetchCollectionData(
      activeCollectionId,
      clamped,
      searchQuery,
      selectedChapter,
      selectedStatus,
      pageSize,
      false
    );
    setJumpPageInput('');
  };

  const CANONICAL_PDF_CATALOG: Array<{
    bookSlug: string;
    label: string;
    editions: Array<{ id: number; lang: string; tag: string }>;
  }> = [
    {
      bookSlug: 'sahih-bukhari',
      label: 'Sahih Bukhari',
      editions: [
        { id: 70510, lang: 'en', tag: 'English PDF' },
        { id: 17, lang: 'ur', tag: 'Urdu · 8 PDF Volumes' },
      ],
    },
    {
      bookSlug: 'sahih-muslim',
      label: 'Sahih Muslim',
      editions: [
        { id: 70896, lang: 'en', tag: 'English PDF' },
        { id: 551693, lang: 'ur', tag: 'Mukhtasar Urdu PDF' },
      ],
    },
    {
      bookSlug: 'al-tirmidhi',
      label: "Jami' Al-Tirmidhi",
      editions: [{ id: 488440, lang: 'ur', tag: 'Urdu · 2 PDF Volumes' }],
    },
    {
      bookSlug: 'abu-dawood',
      label: 'Sunan Abu Dawood',
      editions: [
        { id: 584882, lang: 'ur', tag: 'Arabic · Urdu · English PDF' },
        { id: 488558, lang: 'ur', tag: 'Urdu · 4 PDF Volumes' },
      ],
    },
    {
      bookSlug: 'sunan-nasai',
      label: "Sunan An-Nasa'i",
      editions: [{ id: 488560, lang: 'ur', tag: 'Urdu · 3 PDF Volumes' }],
    },
    {
      bookSlug: 'ibn-e-majah',
      label: 'Sunan Ibn-e-Majah',
      editions: [{ id: 496728, lang: 'ur', tag: 'Urdu · 5 PDF Volumes' }],
    },
    {
      bookSlug: 'mishkat',
      label: 'Mishkat Al-Masabih',
      editions: [{ id: 172207, lang: 'ur', tag: 'Urdu · 5 PDF Volumes' }],
    },
  ];

  const isClassicMode = sourceTab === 'books';
  const activeCollection = collections.find((c) => c.id === activeCollectionId);
  const collectionName = isClassicMode
    ? activeCollection?.name || 'Classical Hadith Books'
    : sourceTab === 'pdfs'
    ? 'All Hadith PDF Books'
    : sourceTab === 'hadeethenc'
    ? 'HadeethEnc Encyclopedia'
    : sourceTab === 'islamhouse'
    ? 'IslamHouse Sunnah & Hadith'
    : 'Risalat Al-Haramain Hadiths';

  const matchingBookPdfEntry = CANONICAL_PDF_CATALOG.find(
    (entry) => entry.bookSlug === activeCollectionId
  );

  const rootCategories = allEncCategories.filter((c) => !c.parent_id);
  const subCategories = allEncCategories.filter((c) => c.parent_id === activeRootId);
  const filteredEncList = encSearch.trim()
    ? encList.filter((h) => h.title.toLowerCase().includes(encSearch.toLowerCase()))
    : encList;
  const filteredPdfBooks = pdfSearch.trim()
    ? pdfBooks.filter(
        (b) =>
          b.title.toLowerCase().includes(pdfSearch.toLowerCase()) ||
          (b.description || '').toLowerCase().includes(pdfSearch.toLowerCase())
      )
    : pdfBooks;

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background relative">
      {/* Lightweight Scrollable Header (keeps only minimal top info, no heavy upper dashboard bar) */}
      <div className="bg-brand-background border-b border-stone-200/70 px-6 pt-5 pb-3">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between gap-4 pb-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  useHadithStore.getState().setActiveCollectionId(null);
                  if (window.innerWidth < 768) {
                    setMobileTab('hadith');
                  }
                }}
                aria-label="Back to Hadith collections"
                className="md:hidden p-2 -ml-2 text-stone-600 hover:text-stone-900 transition-colors focus:outline-none shrink-0"
              >
                <ArrowLeft size={20} />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-widest text-brand-accent">
                  {isClassicMode
                    ? 'Classical Hadith Books'
                    : sourceTab === 'pdfs'
                    ? 'Complete Hadith PDF Library'
                    : 'Islamic Content Encyclopedia'}
                  {isClassicMode && activeHadithData
                    ? ` · ${activeHadithData.total.toLocaleString()} Hadiths`
                    : sourceTab === 'pdfs' && pdfTotalItems > 0
                    ? ` · ${pdfTotalItems.toLocaleString()} Books`
                    : sourceTab === 'hadeethenc' && encTotalItems > 0
                    ? ` · ${encTotalItems.toLocaleString()} Hadiths`
                    : sourceTab === 'islamhouse' && ihTotalItems > 0
                    ? ` · ${ihTotalItems.toLocaleString()} Materials`
                    : sourceTab === 'risala' && risalaTotal > 0
                    ? ` · ${risalaTotal.toLocaleString()} Hadiths`
                    : ''}
                </p>
                <h1 className="font-playfair text-2xl font-bold text-stone-900 truncate">
                  {collectionName}
                </h1>
              </div>
            </div>

            {!isClassicMode && sourceTab !== 'pdfs' && (
              <div className="flex items-center gap-1.5 text-stone-700 border-b border-stone-200 pb-0.5 shrink-0">
                <Globe size={14} className="text-brand-accent" />
                <select
                  aria-label="Hadith Language"
                  value={encLang}
                  onChange={(e) => setEncLang(e.target.value)}
                  className="bg-transparent text-xs outline-none cursor-pointer max-w-[115px]"
                >
                  {(encLanguages.length > 0
                    ? encLanguages
                    : [
                        { code: 'en', native: 'English' },
                        { code: 'ar', native: 'العربية' },
                        { code: 'ur', native: 'اردو' },
                        { code: 'fr', native: 'Français' },
                      ]
                  ).map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Search & Chapter Controls Only */}
          {isClassicMode && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-2">
              <div className="relative flex-1 min-w-[200px] group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Search English, Arabic, or Hadith # (e.g. 1)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-6 pr-2 py-1.5 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
              {chapters.length > 0 && (
                <select
                  aria-label="Filter by Book Chapter"
                  value={selectedChapter}
                  onChange={(e) => setSelectedChapter(e.target.value)}
                  className="py-1.5 bg-transparent border-b border-stone-200 text-xs text-stone-700 outline-none max-w-full sm:max-w-[240px] cursor-pointer"
                >
                  <option value="">All Chapters ({chapters.length})</option>
                  {chapters.map((ch) => (
                    <option key={ch.id} value={String(ch.chapterNumber)}>
                      {ch.chapterNumber}. {ch.chapterEnglish}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {sourceTab === 'hadeethenc' && (
            <div className="pt-3">
              <div className="relative group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Filter hadith titles in this category..."
                  value={encSearch}
                  onChange={(e) => setEncSearch(e.target.value)}
                  className="w-full pl-6 pr-2 py-1.5 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
            </div>
          )}

          {sourceTab === 'pdfs' && (
            <div className="pt-2 space-y-3">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-stone-200/70">
                {(
                  [
                    { code: 'en', label: 'English' },
                    { code: 'ur', label: 'Urdu (اردو)' },
                    { code: 'ar', label: 'Arabic (العربية)' },
                    { code: 'id', label: 'Indonesian' },
                    { code: 'tr', label: 'Turkish' },
                    { code: 'fr', label: 'French' },
                    { code: 'es', label: 'Spanish' },
                    { code: 'bn', label: 'Bengali' },
                    { code: 'hi', label: 'Hindi' },
                    { code: 'de', label: 'German' },
                    { code: 'ru', label: 'Russian' },
                  ] as const
                ).map((lang) => {
                  const isActive = pdfLang === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setPdfLang(lang.code);
                        setPdfPage(1);
                        setOpenPdfKey(null);
                        setActivePdfPreviewUrl(null);
                      }}
                      className={cn(
                        'pb-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
                        isActive
                          ? 'border-brand-accent text-stone-900'
                          : 'border-transparent text-stone-400 hover:text-stone-700'
                      )}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Search Hadith PDF books (e.g. Bukhari, Muslim, Tirmidhi, Riyad)..."
                  value={pdfSearch}
                  onChange={(e) => setPdfSearch(e.target.value)}
                  className="w-full pl-6 pr-2 py-1.5 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content - Open Editorial Canvas (No Cards/Boxes) */}
      <div className="px-6 pt-4 pb-60 md:pb-48 max-w-4xl mx-auto w-full">
        {/* SECTION A: CLASSICAL HADITH BOOKS (hadithapi.com - ALL 40,465+ Hadiths) */}
        {isClassicMode && (
          <>
            {isLoadingHadiths ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-10 h-10 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
                <p className="text-stone-500 animate-pulse font-inter text-sm">
                  Loading Hadith Collection...
                </p>
              </div>
            ) : activeHadithData ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs font-mono text-stone-400 border-b border-stone-200/70">
                  <span>
                    Showing {activeHadithData.data.length} of{' '}
                    {activeHadithData.total.toLocaleString()} Hadiths
                  </span>
                  <span className="tabular-nums">
                    Page {activeHadithData.current_page} of {activeHadithData.last_page}
                  </span>
                </div>

                <div className="divide-y divide-stone-200/70">
                  {activeHadithData.data.length === 0 ? (
                    <p className="text-center text-stone-500 py-12">No hadiths found.</p>
                  ) : (
                    activeHadithData.data.map((hadith) => {
                      const saveId = `hadith-${activeCollectionId}-${hadith.id}`;
                      const saved = isItemSaved(saveId);
                      return (
                      <article key={hadith.id} className="py-8 space-y-4">
                        {/* Unboxed Metadata Line + Save */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-stone-500">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-stone-800 uppercase tracking-wider">
                              Hadith {hadith.hadithNumber}
                            </span>
                            {hadith.status && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={cn(
                                    'font-semibold uppercase tracking-wider',
                                    hadith.status.toLowerCase().includes('sahih')
                                      ? 'text-emerald-700'
                                      : hadith.status.toLowerCase().includes('daif') ||
                                        hadith.status.toLowerCase().includes('weak')
                                      ? 'text-red-600'
                                      : 'text-stone-500'
                                  )}
                                >
                                  {hadith.status}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {hadith.chapter && (
                              <span
                                className="text-stone-400 truncate max-w-[200px] sm:max-w-[260px]"
                                title={hadith.chapter.chapterEnglish}
                              >
                                {hadith.chapter.chapterEnglish}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                toggleSavedItem({
                                  id: saveId,
                                  kind: 'hadith',
                                  sourceLabel: `Hadith · ${collectionName} · #${hadith.hadithNumber}`,
                                  title: `${collectionName} · Hadith #${hadith.hadithNumber}`,
                                  subtitle: hadith.englishNarrator,
                                  bodyText: hadith.hadithEnglish,
                                  arabicText: hadith.hadithArabic,
                                  extraNotes: hadith.hadithUrdu,
                                  referenceText: [hadith.status, hadith.chapter?.chapterEnglish]
                                    .filter(Boolean)
                                    .join(' · '),
                                  navPayload: {
                                    tab: 'hadith',
                                    hadithCollectionId: activeCollectionId || undefined,
                                    itemId: hadith.id,
                                  },
                                })
                              }
                              aria-label={saved ? 'Remove saved hadith' : 'Save hadith'}
                              className={cn(
                                'p-1 transition-colors',
                                saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                              )}
                            >
                              <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                        </div>

                        {hadith.englishNarrator && (
                          <p className="font-semibold text-stone-700 text-sm">
                            {hadith.englishNarrator}
                          </p>
                        )}

                        <p className="font-inter text-stone-800 leading-relaxed text-base max-w-3xl whitespace-pre-wrap">
                          {hadith.hadithEnglish || 'English translation not available.'}
                        </p>

                        {hadith.hadithArabic && (
                          <p
                            className="font-amiri text-2xl leading-loose text-right text-stone-900 pt-2"
                            dir="rtl"
                          >
                            {hadith.hadithArabic}
                          </p>
                        )}

                        {hadith.hadithUrdu && (
                          <p className="text-sm leading-loose text-right text-stone-600 pt-1" dir="rtl">
                            {hadith.hadithUrdu}
                          </p>
                        )}
                      </article>
                      );
                    })
                  )}
                </div>

                {/* Full Pagination + Load More for all pages */}
                {activeHadithData.last_page > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-8 pb-8 border-t border-stone-200/70">
                    <div className="flex items-center gap-5 text-xs font-medium">
                      <button
                        type="button"
                        disabled={activeHadithData.current_page <= 1}
                        onClick={() => handleBookPageJump(activeHadithData.current_page - 1)}
                        className="text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        ← Prev Page
                      </button>
                      <span className="font-mono text-stone-500 tabular-nums">
                        {activeHadithData.current_page} / {activeHadithData.last_page}
                      </span>
                      <button
                        type="button"
                        disabled={activeHadithData.current_page >= activeHadithData.last_page}
                        onClick={() => handleBookPageJump(activeHadithData.current_page + 1)}
                        className="text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        Next Page →
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const num = parseInt(jumpPageInput, 10);
                          if (!Number.isNaN(num)) handleBookPageJump(num);
                        }}
                        className="flex items-center gap-2 text-xs"
                      >
                        <input
                          type="number"
                          min={1}
                          max={activeHadithData.last_page}
                          placeholder={`Go to 1-${activeHadithData.last_page}`}
                          value={jumpPageInput}
                          onChange={(e) => setJumpPageInput(e.target.value)}
                          className="w-28 py-1 bg-transparent border-b border-stone-300 focus:border-brand-accent outline-none text-stone-800 font-mono text-xs"
                        />
                        <button
                          type="submit"
                          className="text-brand-accent font-medium hover:underline"
                        >
                          Go
                        </button>
                      </form>

                      {activeHadithData.current_page < activeHadithData.last_page && (
                        <button
                          type="button"
                          onClick={() => loadMore()}
                          disabled={isLoadingMore}
                          className="text-brand-accent hover:text-stone-900 border-b border-brand-accent/40 pb-0.5 font-medium text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          {isLoadingMore && <Loader2 className="animate-spin" size={14} />}
                          {isLoadingMore ? 'Loading...' : `Append +${pageSize}`}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}

        {/* SECTION B.1: HADEETHENC (ALL CATEGORIES + SUBCATEGORIES + EXPLANATIONS) */}
        {sourceTab === 'hadeethenc' && (
          <div>
            {rootCategories.length > 0 && (
              <div className="pb-4 border-b border-stone-200/70 space-y-2.5">
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {rootCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectEncCategory(cat.id, 1, true)}
                      className={cn(
                        'text-xs font-medium py-1 border-b transition-colors',
                        activeRootId === cat.id
                          ? 'border-stone-900 text-stone-900 font-semibold'
                          : 'border-transparent text-stone-500 hover:text-stone-900'
                      )}
                    >
                      {cat.title} {cat.hadeeths_count ? `(${cat.hadeeths_count})` : ''}
                    </button>
                  ))}
                </div>

                {subCategories.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-[11px]">
                    {subCategories.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleSelectEncCategory(sub.id, 1, false)}
                        className={cn(
                          'transition-colors',
                          activeCatId === sub.id
                            ? 'text-brand-accent font-semibold underline underline-offset-4'
                            : 'text-stone-500 hover:text-stone-800'
                        )}
                      >
                        {sub.title} {sub.hadeeths_count ? `(${sub.hadeeths_count})` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {loadingEnc ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-brand-accent" size={28} />
              </div>
            ) : (
              <>
                <div className="divide-y divide-stone-200/70">
                  {filteredEncList.map((item) => {
                    const isOpen = openDetailId === item.id;
                    const detail = expandedDetails[`${encLang}-${item.id}`];
                    const isLoadingThis = loadingDetailId === item.id;
                    const saved = isItemSaved(`hadeethenc-${encLang}-${item.id}`);

                    return (
                      <article key={item.id} className="py-7">
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleEncDetail(item.id)}
                            className="flex-1 text-left flex items-start justify-between gap-4 group min-w-0"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-xs text-stone-400 uppercase tracking-wider mb-1.5">
                                Hadith #{item.id}
                              </p>
                              <h3 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                                {item.title}
                              </h3>
                            </div>
                            <span className="text-stone-400 group-hover:text-stone-900 pt-1 shrink-0 transition-colors">
                              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleSaveHadeethEnc(item)}
                            aria-label={saved ? 'Remove saved hadith' : 'Save hadith'}
                            className={cn(
                              'p-1.5 pt-1 transition-colors shrink-0',
                              saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                            )}
                          >
                            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        {isOpen && (
                          <div className="mt-5 pt-5 border-t border-stone-200/60 space-y-5 max-w-3xl">
                            {isLoadingThis ? (
                              <div className="flex items-center gap-2 text-sm text-stone-500">
                                <Loader2 size={16} className="animate-spin text-brand-accent" />
                                <span>Loading full text, grade & explanation...</span>
                              </div>
                            ) : detail ? (
                              <>
                                <p className="font-inter text-stone-800 leading-relaxed text-base">
                                  {detail.hadeeth}
                                </p>
                                {detail.explanation && (
                                  <div className="pt-4 border-t border-stone-200/70 space-y-2">
                                    <p className="text-xs font-mono text-brand-accent uppercase tracking-wider">
                                      Scholarly Explanation
                                    </p>
                                    <p className="text-sm md:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                                      {detail.explanation}
                                    </p>
                                  </div>
                                )}
                                {detail.hints && detail.hints.length > 0 && (
                                  <div className="pt-4 border-t border-stone-200/70 space-y-2">
                                    <p className="text-xs font-mono text-stone-500 uppercase tracking-wider">
                                      Benefits & Lessons
                                    </p>
                                    <ul className="list-disc pl-5 text-sm text-stone-600 space-y-1.5">
                                      {detail.hints.map((h, i) => (
                                        <li key={i}>{h}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {detail.words_meanings && detail.words_meanings.length > 0 && (
                                  <div className="pt-4 border-t border-stone-200/70 space-y-2">
                                    <p className="text-xs font-mono text-stone-500 uppercase tracking-wider">
                                      Vocabulary & Meanings
                                    </p>
                                    <dl className="divide-y divide-stone-200/60">
                                      {detail.words_meanings.map((wm, idx) => (
                                        <div key={idx} className="py-2 text-xs flex flex-col sm:flex-row sm:gap-3">
                                          <dt className="font-semibold text-stone-900 shrink-0">
                                            {wm.word}
                                          </dt>
                                          <dd className="text-stone-600">{wm.meaning}</dd>
                                        </div>
                                      ))}
                                    </dl>
                                  </div>
                                )}
                                <p className="pt-3 border-t border-stone-200/70 text-xs font-mono text-stone-500">
                                  {[detail.grade, detail.attribution, detail.reference]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </p>
                              </>
                            ) : null}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                {encTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-6 pt-8">
                    <button
                      type="button"
                      disabled={encPage <= 1}
                      onClick={() => handleSelectEncCategory(activeCatId, encPage - 1)}
                      className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                    >
                      ← Previous
                    </button>
                    <span className="text-xs font-mono text-stone-500 tabular-nums">
                      {encPage} / {encTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={encPage >= encTotalPages}
                      onClick={() => handleSelectEncCategory(activeCatId, encPage + 1)}
                      className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SECTION B.2: ISLAMHOUSE SUNNAH & HADITH ARCHIVE */}
        {sourceTab === 'islamhouse' && (
          <div>
            {loadingIh ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-brand-accent" size={28} />
              </div>
            ) : (
              <>
                <div className="divide-y divide-stone-200/70">
                  {ihSunnah.map((item) => {
                    const isExpanded = ihExpandedId === item.id;
                    const detail = ihInlineDetails[item.id] || item;
                    const isLoadingInline = loadingIhInlineId === item.id;
                    const inlineAudios = (detail.attachments || []).filter(isAudioAtt);
                    const inlineVideos = (detail.attachments || []).filter(isVideoAtt);
                    const inlinePdfs = (detail.attachments || []).filter(isPdfAtt);

                    return (
                      <article key={item.id} className="py-7 space-y-3 group">
                        <button
                          type="button"
                          onClick={() => handleOpenIhItem(item)}
                          className="w-full text-left block"
                        >
                          <p className="text-xs font-mono text-brand-accent uppercase tracking-wider mb-1.5">
                            {item.type} · {item.num_attachments} file{item.num_attachments !== 1 ? 's' : ''}
                          </p>
                          <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors mb-2">
                            {item.title}
                          </h3>
                          {item.description && (
                            <p className="text-sm text-stone-600 line-clamp-3 max-w-3xl">
                              {item.description}
                            </p>
                          )}
                        </button>

                        <div className="flex flex-wrap items-center gap-5 text-xs">
                          <button
                            type="button"
                            onClick={() => handleToggleIhInline(item)}
                            className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                          >
                            <FileText size={13} />
                            <span>{isExpanded ? 'Hide Inline Preview' : 'Preview PDF / MP3 / MP4 on Page'}</span>
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenIhItem(item)}
                            className="font-medium text-stone-500 hover:text-brand-accent transition-colors"
                          >
                            Open Details Modal →
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="pl-3 sm:pl-4 border-l-2 border-brand-accent/40 space-y-4 pt-1">
                            {isLoadingInline ? (
                              <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                                <Loader2 size={14} className="animate-spin text-brand-accent" />
                                <span>Loading attachments &amp; previews...</span>
                              </div>
                            ) : (
                              <>
                                {detail.full_description && (
                                  <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                                    {detail.full_description}
                                  </p>
                                )}

                                {inlineVideos.map((att, idx) => (
                                  <div key={`ihv-${idx}`} className="space-y-1.5 max-w-3xl">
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
                                  <div key={`iha-${idx}`} className="py-2 space-y-1.5 max-w-3xl">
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
                                      const isViewing = ihInlinePdfUrl === att.url;
                                      return (
                                        <div key={`ihp-${idx}`} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                                          <span className="font-medium text-stone-800 truncate min-w-0">
                                            {att.description || item.title}
                                          </span>
                                          <div className="flex items-center gap-4 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() => setIhInlinePdfUrl(isViewing ? null : att.url)}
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

                                {ihInlinePdfUrl && (
                                  <InPagePdfViewer url={ihInlinePdfUrl} title={item.title} />
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                {ihTotalPages > 1 && (
                  <div className="flex flex-col items-center gap-4 pt-8">
                    {ihPage < ihTotalPages && (
                      <button
                        type="button"
                        disabled={loadingMoreIh}
                        onClick={handleAppendIhPage}
                        className="text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 disabled:opacity-40 transition-colors"
                      >
                        {loadingMoreIh
                          ? 'Loading Next Page...'
                          : `Load & Append Next Page (${ihPage + 1} of ${ihTotalPages})`}
                      </button>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                      <button
                        type="button"
                        disabled={ihPage <= 1}
                        onClick={() => setIhPage((p) => Math.max(1, p - 1))}
                        className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        ← Previous
                      </button>
                      <span className="text-xs font-mono text-stone-500 tabular-nums">
                        Page {ihPage} / {ihTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={ihPage >= ihTotalPages}
                        onClick={() => setIhPage((p) => p + 1)}
                        className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        Next →
                      </button>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const num = parseInt(ihJumpInput, 10);
                          if (!Number.isNaN(num)) {
                            setIhPage(Math.max(1, Math.min(ihTotalPages, num)));
                            setIhJumpInput('');
                          }
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="number"
                          min={1}
                          max={ihTotalPages}
                          value={ihJumpInput}
                          onChange={(e) => setIhJumpInput(e.target.value)}
                          placeholder={`1–${ihTotalPages}`}
                          aria-label="Jump to Sunnah archive page"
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
              </>
            )}
          </div>
        )}

        {/* SECTION B.3: RISALAT AL-HARAMAIN HADITHS */}
        {sourceTab === 'risala' && (
          <div>
            {loadingRisala ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-brand-accent" size={28} />
              </div>
            ) : (
              <>
                <div className="divide-y divide-stone-200/70">
                  {risalaHadiths.map((h) => {
                    const saveId = `risala-hadith-${h.id}`;
                    const saved = isItemSaved(saveId);
                    return (
                      <article key={h.id} className="py-8 space-y-3 max-w-3xl">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-mono text-xs text-stone-400 uppercase tracking-wider">
                            Risalat Al-Haramain · #{h.id}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              toggleSavedItem({
                                id: saveId,
                                kind: 'hadith',
                                sourceLabel: `Hadith · Risalat Al-Haramain · #${h.id}`,
                                title: h.hadeeth_title,
                                bodyText: h.hadeeth_text || h.hadeeth_title,
                                extraNotes: h.explanation,
                                navPayload: {
                                  tab: 'hadith',
                                  hadithCollectionId: 'risala-hadith',
                                  itemId: h.id,
                                },
                              })
                            }
                            aria-label={saved ? 'Remove saved hadith' : 'Save hadith'}
                            className={cn(
                              'p-1 transition-colors',
                              saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                            )}
                          >
                            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                        <h3 className="font-playfair text-xl font-bold text-stone-900">
                          {h.hadeeth_title}
                        </h3>
                        {h.hadeeth_text && h.hadeeth_text !== h.hadeeth_title && (
                          <p className="text-stone-700 text-base leading-relaxed">{h.hadeeth_text}</p>
                        )}
                        {h.explanation && (
                          <p className="text-stone-600 text-sm pt-4 border-t border-stone-200/70 leading-relaxed">
                            {h.explanation}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                {risalaLastPage > 1 && (
                  <div className="flex items-center justify-center gap-6 pt-8">
                    <button
                      type="button"
                      disabled={risalaPage <= 1}
                      onClick={() => setRisalaPage((p) => Math.max(1, p - 1))}
                      className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                    >
                      ← Previous
                    </button>
                    <span className="text-xs font-mono text-stone-500 tabular-nums">
                      {risalaPage} / {risalaLastPage}
                    </span>
                    <button
                      type="button"
                      disabled={risalaPage >= risalaLastPage}
                      onClick={() => setRisalaPage((p) => p + 1)}
                      className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SECTION C: COMPLETE HADITH PDF BOOKS (All & Entire Hadith PDFs) */}
        {sourceTab === 'pdfs' && (
          <div className="space-y-8">
            {/* Core Canonical Hadith PDFs Quick-Access Strip */}
            <div className="py-4 border-b border-stone-200/80">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent mb-3">
                Complete Six Canonical Books &amp; Riyad-us-Saliheen PDFs
              </p>
              <div className="divide-y divide-stone-200/60">
                {[
                  ...CANONICAL_PDF_CATALOG,
                  {
                    bookSlug: 'encyclopedia',
                    label: 'Encyclopedia of Prophetic Hadiths · Selected Hadiths',
                    editions: [{ id: 2839264, lang: 'en', tag: 'English · 87.71 MB PDF' }],
                  },
                  {
                    bookSlug: 'riyad-us-saliheen',
                    label: 'Gardens of the Righteous (Riyad-us-Saliheen)',
                    editions: [{ id: 290639, lang: 'en', tag: 'English PDF' }],
                  },
                ].map((col) => (
                  <div key={col.bookSlug} className="py-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-playfair text-base md:text-lg font-bold text-stone-900">
                        {col.label}
                      </h3>
                      <div className="flex flex-wrap items-center gap-4">
                        {col.editions.map((ed) => {
                          const key = `${ed.lang}-${ed.id}`;
                          const isOpen = openPdfKey === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleTogglePdfItem(ed.id, ed.lang)}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-stone-900 transition-colors"
                            >
                              <FileText size={13} />
                              <span>{ed.tag}</span>
                              {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {col.editions.map((ed) => {
                      const key = `${ed.lang}-${ed.id}`;
                      if (openPdfKey !== key) return null;
                      const detail = expandedPdfItems[key];
                      const isLoadingThis = loadingPdfKey === key;
                      return (
                        <div key={key} className="pl-3 border-l-2 border-brand-accent/40 py-2 space-y-3">
                          {isLoadingThis ? (
                            <div className="flex items-center gap-2 text-xs text-stone-500">
                              <Loader2 size={14} className="animate-spin text-brand-accent" />
                              <span>Loading PDF volumes...</span>
                            </div>
                          ) : detail?.attachments && detail.attachments.length > 0 ? (
                            <>
                              <div className="divide-y divide-stone-200/50">
                                {detail.attachments.map((att, idx) => {
                                  const isPdf = isPdfAtt(att);
                                  const isPreviewing = activePdfPreviewUrl === att.url;
                                  return (
                                    <div
                                      key={idx}
                                      className="py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs"
                                    >
                                      <span className="font-medium text-stone-800 truncate min-w-0">
                                        {att.description || detail.title}
                                      </span>
                                      <div className="flex items-center gap-4 shrink-0">
                                        {isPdf && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setActivePdfPreviewUrl(isPreviewing ? null : att.url)
                                            }
                                            className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900"
                                          >
                                            <FileText size={13} />
                                            <span>{isPreviewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                          </button>
                                        )}
                                        <a
                                          href={att.url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1.5 font-mono text-stone-500 hover:text-brand-accent"
                                        >
                                          <span>
                                            {att.extension_type} · {att.size}
                                          </span>
                                          <Download size={13} />
                                        </a>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              {activePdfPreviewUrl &&
                                detail.attachments.some((a) => a.url === activePdfPreviewUrl) && (
                                  <InPagePdfViewer url={activePdfPreviewUrl} title={col.label} />
                                )}
                            </>
                          ) : (
                            <p className="text-xs text-stone-500">No PDF files returned for this edition.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Full Language Archive of Hadith PDF Books */}
            <div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-500">
                  Full Hadith PDF Books ({pdfLang.toUpperCase()}) · {pdfTotalItems} Available · Page {pdfPage} / {pdfTotalPages}
                </p>
              </div>

              {loadingPdfs ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-brand-accent" size={28} />
                </div>
              ) : filteredPdfBooks.length === 0 ? (
                <p className="py-12 text-center text-sm text-stone-500">
                  No Hadith PDF books found matching your filter.
                </p>
              ) : (
                <>
                  <div className="divide-y divide-stone-200/70">
                    {filteredPdfBooks.map((book) => {
                      const key = `${pdfLang}-${book.id}`;
                      const isOpen = openPdfKey === key;
                      const detail = expandedPdfItems[key];
                      const isLoadingThis = loadingPdfKey === key;
                      const audios = (detail?.attachments || []).filter(isAudioAtt);
                      const videos = (detail?.attachments || []).filter(isVideoAtt);

                      return (
                        <article key={book.id} className="py-6">
                          <button
                            type="button"
                            onClick={() => handleTogglePdfItem(book.id, pdfLang)}
                            className="w-full text-left flex items-start justify-between gap-4 group"
                          >
                            <div className="space-y-1 min-w-0">
                              <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                                Hadith Book PDF · {book.num_attachments || 1} file
                                {(book.num_attachments || 1) !== 1 ? 's' : ''}
                              </p>
                              <h3 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                                {book.title}
                              </h3>
                              {book.description && (
                                <p className="text-sm text-stone-600 line-clamp-2 max-w-3xl">
                                  {book.description}
                                </p>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent shrink-0 pt-1">
                              <FileText size={15} />
                              <span className="hidden sm:inline">{isOpen ? 'Hide Preview' : 'Preview & PDF'}</span>
                              {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="mt-4 pt-3 border-t border-stone-200/60 pl-3 border-l-2 border-brand-accent/40 space-y-4">
                              {isLoadingThis ? (
                                <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                                  <Loader2 size={14} className="animate-spin text-brand-accent" />
                                  <span>Loading PDF &amp; media previews...</span>
                                </div>
                              ) : detail?.attachments && detail.attachments.length > 0 ? (
                                <>
                                  {videos.map((att, idx) => (
                                    <div key={`bv-${idx}`} className="space-y-1.5 max-w-3xl">
                                      <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                                        <Film size={13} className="text-brand-accent" />
                                        <span>{att.description || book.title} · {att.size}</span>
                                      </p>
                                      <div className="bg-black rounded-xl overflow-hidden aspect-video">
                                        <video src={att.url} controls playsInline preload="metadata" className="w-full h-full" />
                                      </div>
                                    </div>
                                  ))}

                                  {audios.map((att, idx) => (
                                    <div key={`ba-${idx}`} className="py-1.5 space-y-1.5 max-w-3xl">
                                      <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                                          <Headphones size={13} className="text-brand-accent shrink-0" />
                                          <span className="truncate">{att.description || book.title}</span>
                                        </span>
                                        <span className="font-mono text-stone-400 shrink-0">{att.size}</span>
                                      </div>
                                      <audio controls preload="none" src={att.url} className="w-full h-9" />
                                    </div>
                                  ))}

                                  <div className="divide-y divide-stone-200/50">
                                    {detail.attachments.map((att, idx) => {
                                      const isPdf = isPdfAtt(att);
                                      const isPreviewing = activePdfPreviewUrl === att.url;
                                      return (
                                        <div
                                          key={idx}
                                          className="py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm"
                                        >
                                          <span className="font-medium text-stone-800 truncate min-w-0">
                                            {att.description || book.title}
                                          </span>
                                          <div className="flex items-center gap-4 shrink-0">
                                            {isPdf && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setActivePdfPreviewUrl(isPreviewing ? null : att.url)
                                                }
                                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900"
                                              >
                                                <FileText size={13} />
                                                <span>{isPreviewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                              </button>
                                            )}
                                            <a
                                              href={att.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="inline-flex items-center gap-1.5 font-mono text-xs text-stone-500 hover:text-brand-accent"
                                            >
                                              <span>
                                                {att.extension_type} · {att.size}
                                              </span>
                                              <Download size={14} />
                                            </a>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {activePdfPreviewUrl &&
                                    detail.attachments.some((a) => a.url === activePdfPreviewUrl) && (
                                      <InPagePdfViewer url={activePdfPreviewUrl} title={book.title} />
                                    )}
                                </>
                              ) : (
                                <p className="text-xs text-stone-500 py-2">
                                  No downloadable PDF attachments found for this entry.
                                </p>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>

                  {pdfTotalPages > 1 && (
                    <div className="flex flex-col items-center gap-4 pt-8">
                      {pdfPage < pdfTotalPages && (
                        <button
                          type="button"
                          disabled={loadingMorePdfs}
                          onClick={handleAppendPdfPage}
                          className="text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 disabled:opacity-40 transition-colors"
                        >
                          {loadingMorePdfs
                            ? 'Loading Next Page...'
                            : `Load & Append Next Page (${pdfPage + 1} of ${pdfTotalPages})`}
                        </button>
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                        <button
                          type="button"
                          disabled={pdfPage <= 1}
                          onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                          className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                        >
                          ← Previous
                        </button>
                        <span className="text-xs font-mono text-stone-500 tabular-nums">
                          Page {pdfPage} / {pdfTotalPages}
                        </span>
                        <button
                          type="button"
                          disabled={pdfPage >= pdfTotalPages}
                          onClick={() => setPdfPage((p) => p + 1)}
                          className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                        >
                          Next →
                        </button>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const num = parseInt(pdfJumpInput, 10);
                            if (!Number.isNaN(num)) {
                              setPdfPage(Math.max(1, Math.min(pdfTotalPages, num)));
                              setPdfJumpInput('');
                            }
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="number"
                            min={1}
                            max={pdfTotalPages}
                            value={pdfJumpInput}
                            onChange={(e) => setPdfJumpInput(e.target.value)}
                            placeholder={`1–${pdfTotalPages}`}
                            aria-label="Jump to Hadith PDF page"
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
                </>
              )}
            </div>
          </div>
        )}

        {/* END-OF-HADITH PDF OPTION (Always available at the bottom of Hadith reading views) */}
        {sourceTab !== 'pdfs' && (
          <section className="mt-10 pt-8 border-t border-stone-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent">
                  Hadith PDFs &amp; Offline Editions
                </p>
                <h2 className="font-playfair text-xl font-bold text-stone-900 mt-0.5">
                  {matchingBookPdfEntry
                    ? `Download Complete ${matchingBookPdfEntry.label} PDF`
                    : 'Download Complete Hadith Books in PDF'}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Access full, entire Hadith collections in PDF across English, Urdu, and Arabic.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fetchCollectionData('hadith-pdfs')}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 transition-colors shrink-0"
              >
                <FileText size={15} />
                <span>Open All Hadith PDFs →</span>
              </button>
            </div>

            {matchingBookPdfEntry && (
              <div className="space-y-2 pt-2">
                <div className="flex flex-wrap items-center gap-4">
                  {matchingBookPdfEntry.editions.map((ed) => {
                    const key = `${ed.lang}-${ed.id}`;
                    const isOpen = openPdfKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleTogglePdfItem(ed.id, ed.lang)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-800 hover:text-brand-accent border-b border-stone-300 hover:border-brand-accent pb-0.5 transition-colors"
                      >
                        <Download size={13} className="text-brand-accent" />
                        <span>
                          {matchingBookPdfEntry.label} ({ed.tag})
                        </span>
                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    );
                  })}
                </div>

                {matchingBookPdfEntry.editions.map((ed) => {
                  const key = `${ed.lang}-${ed.id}`;
                  if (openPdfKey !== key) return null;
                  const detail = expandedPdfItems[key];
                  const isLoadingThis = loadingPdfKey === key;
                  return (
                    <div key={key} className="pl-3 border-l-2 border-brand-accent/40 py-2 space-y-3">
                      {isLoadingThis ? (
                        <div className="flex items-center gap-2 text-xs text-stone-500">
                          <Loader2 size={14} className="animate-spin text-brand-accent" />
                          <span>Loading PDF files...</span>
                        </div>
                      ) : detail?.attachments && detail.attachments.length > 0 ? (
                        <>
                          <div className="divide-y divide-stone-200/50">
                            {detail.attachments.map((att, idx) => {
                              const isPdf = isPdfAtt(att);
                              const isPreviewing = activePdfPreviewUrl === att.url;
                              return (
                                <div
                                  key={idx}
                                  className="py-2 flex flex-wrap items-center justify-between gap-4 text-xs"
                                >
                                  <span className="font-medium text-stone-800 truncate min-w-0">
                                    {att.description || detail.title}
                                  </span>
                                  <div className="flex items-center gap-4 shrink-0">
                                    {isPdf && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setActivePdfPreviewUrl(isPreviewing ? null : att.url)
                                        }
                                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900"
                                      >
                                        <FileText size={13} />
                                        <span>{isPreviewing ? 'Hide Pages' : 'Read All Pages'}</span>
                                      </button>
                                    )}
                                    <a
                                      href={att.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 font-mono text-stone-500 hover:text-brand-accent"
                                    >
                                      <span>
                                        {att.extension_type} · {att.size}
                                      </span>
                                      <Download size={13} />
                                    </a>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {activePdfPreviewUrl &&
                            detail.attachments.some((a) => a.url === activePdfPreviewUrl) && (
                              <InPagePdfViewer url={activePdfPreviewUrl} title={matchingBookPdfEntry.label} />
                            )}
                        </>
                      ) : (
                        <p className="text-xs text-stone-500">No PDF files found.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* IslamHouse Sunnah Detail Modal with Inline Video, Audio & PDF Previews */}
      {ihDetailModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
          onClick={handleCloseIhModal}
        >
          <div
            className={`bg-brand-background rounded-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 md:p-8 shadow-2xl border border-stone-200 space-y-5 ${
              ihModalPdfUrl ? 'max-w-4xl' : 'max-w-2xl'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 pb-4">
              <div>
                <p className="text-xs font-mono uppercase tracking-widest text-brand-accent mb-1">
                  {ihDetailModal.type} · IslamHouse Sunnah
                </p>
                <h2 className="font-playfair text-2xl font-bold text-stone-900">
                  {ihDetailModal.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    toggleSavedItem({
                      id: `ih-sunnah-${ihDetailModal.id}`,
                      kind: 'hadith',
                      sourceLabel: `Hadith · IslamHouse Sunnah`,
                      title: ihDetailModal.title,
                      bodyText: ihDetailModal.full_description || ihDetailModal.description,
                      navPayload: {
                        tab: 'hadith',
                        hadithCollectionId: 'islamhouse-sunnah',
                        itemId: ihDetailModal.id,
                        attachments: ihDetailModal.attachments,
                      },
                    })
                  }
                  aria-label="Save Sunnah item"
                  className={cn(
                    'p-2 transition-colors',
                    isItemSaved(`ih-sunnah-${ihDetailModal.id}`)
                      ? 'text-red-500'
                      : 'text-stone-400 hover:text-brand-accent'
                  )}
                >
                  <Bookmark
                    size={18}
                    fill={isItemSaved(`ih-sunnah-${ihDetailModal.id}`) ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleCloseIhModal}
                  aria-label="Close"
                  className="p-2 text-stone-400 hover:text-stone-900"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            {(ihDetailModal.full_description || ihDetailModal.description) && (
              <p className="text-sm md:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                {ihDetailModal.full_description || ihDetailModal.description}
              </p>
            )}

            {/* Inline MP4 Video Previews */}
            {ihDetailModal.attachments?.filter(isVideoAtt).map((att, i) => (
              <div key={`mv-${i}`} className="space-y-1.5">
                <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                  <Film size={13} className="text-brand-accent" />
                  <span>{att.description || ihDetailModal.title} · {att.size}</span>
                </p>
                <div className="bg-black rounded-xl overflow-hidden aspect-video">
                  <video src={att.url} controls playsInline preload="metadata" className="w-full h-full" />
                </div>
              </div>
            ))}

            {/* Inline MP3 Audio Previews */}
            {ihDetailModal.attachments?.filter(isAudioAtt).map((att, i) => (
              <div key={`ma-${i}`} className="py-2 space-y-1.5 border-y border-stone-200/60">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                    <Headphones size={13} className="text-brand-accent shrink-0" />
                    <span className="truncate">{att.description || ihDetailModal.title}</span>
                  </span>
                  <span className="font-mono text-stone-400 shrink-0">{att.size}</span>
                </div>
                <audio controls preload="none" src={att.url} className="w-full h-9" />
              </div>
            ))}

            {/* Inline Multi-Page PDF Preview */}
            {ihModalPdfUrl && (
              <InPagePdfViewer url={ihModalPdfUrl} title={ihDetailModal.title} />
            )}

            {ihDetailModal.attachments && ihDetailModal.attachments.length > 0 && (
              <div className="pt-4 border-t border-stone-200/80 divide-y divide-stone-200/60">
                {ihDetailModal.attachments.map((att, i) => {
                  const isPdf = isPdfAtt(att);
                  const isPreviewing = ihModalPdfUrl === att.url;
                  return (
                    <div
                      key={i}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="text-sm font-medium text-stone-900 truncate">
                          {att.description || ihDetailModal.title}
                        </p>
                        <p className="text-xs font-mono text-stone-500">
                          {att.extension_type} · {att.size}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        {isPdf && (
                          <button
                            type="button"
                            onClick={() => setIhModalPdfUrl(isPreviewing ? null : att.url)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900"
                          >
                            <FileText size={14} />
                            <span>{isPreviewing ? 'Hide Pages' : 'Read All Pages'}</span>
                          </button>
                        )}
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${att.description || ihDetailModal.title}`}
                          className="text-brand-accent hover:text-stone-900 transition-colors"
                        >
                          <ExternalLink size={16} />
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
