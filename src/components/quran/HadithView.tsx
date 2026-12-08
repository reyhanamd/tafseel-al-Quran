"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useHadithStore } from '@/stores/useHadithStore';
import { useAppStore } from '@/stores/useAppStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { GlobalLanguagePicker } from '@/components/layout/GlobalLanguagePicker';
import { pushBackOverlay, dismissBackOverlay, clearOverlayEntryWithoutBack } from '@/lib/useBackNavigation';
import {
  ArrowLeft,
  Bookmark,
  Search,
  Loader2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  X,
  FileText,
  Download,
  Headphones,
  Film,
  Languages,
  BookOpen,
} from 'lucide-react';
import {
  APP_TRANSLATION_LANGUAGES,
  translateTextToHinglish,
  translateTextToLanguage,
  translateBatchStrings,
  ISLAMHOUSE_SUPPORTED_LANGS,
  resolveIslamHouseLang,
  isRtlLanguage,
} from '@/lib/hinglish';
import {
  fetchHadeethEncLanguages,
  fetchHadeethEncAllCategories,
  fetchHadeethEncList,
  fetchHadeethEncOne,
  fetchRisalaFeaturedHadiths,
  fetchRisalaContents,
  searchRisalaContents,
  fetchIslamHouseCategoryTree,
  fetchIslamHouseCategoryItems,
  fetchIslamHouseItemDetails,
  type IslamHouseMediaType,
} from '@/lib/api';
import {
  HadeethEncLanguage,
  HadeethEncCategory,
  HadeethEncListItem,
  HadeethEncDetail,
  RisalaHadithItem,
  RisalaContentItem,
  IslamHouseAttachment,
  IslamHouseCategoryNode,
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

function flattenCategoryTree(nodes: IslamHouseCategoryNode[]): IslamHouseCategoryNode[] {
  const result: IslamHouseCategoryNode[] = [];
  for (const n of nodes) {
    result.push(n);
    if (Array.isArray(n.sub_categories) && n.sub_categories.length > 0) {
      result.push(...flattenCategoryTree(n.sub_categories));
    }
  }
  return result;
}

function findSunnahSubTree(nodes: IslamHouseCategoryNode[]): IslamHouseCategoryNode[] {
  for (const n of nodes) {
    if (n.id === 132381) {
      return [n, ...flattenCategoryTree(n.sub_categories || [])];
    }
    if (n.sub_categories?.length) {
      const found = findSunnahSubTree(n.sub_categories);
      if (found.length > 0) return found;
    }
  }
  return [];
}

const DEFAULT_SUNNAH_CATEGORIES: Array<{ id: number; title: string; items_count?: number }> = [
  { id: 132381, title: 'All Sunnah of Prophet Muhammad', items_count: 1271 },
  { id: 144409, title: 'Books of Prophetic Tradition', items_count: 566 },
  { id: 344947, title: 'Explanation of Prophetic Tradition', items_count: 936 },
  { id: 728012, title: 'Sciences of Prophetic Tradition', items_count: 640 },
  { id: 296380, title: 'Sciences & Related Subjects', items_count: 525 },
  { id: 344948, title: 'Hadith Terminology', items_count: 193 },
  { id: 387711, title: 'Narrators of Prophetic Hadith', items_count: 32 },
  { id: 387710, title: 'Takhrij & Study of Chains of Narrators', items_count: 105 },
];

const HADITH_UI_STRINGS = {
  backToCollections: 'Back to Hadith collections',
  classicalHadithBooks: 'Classical Hadith Books',
  completePdfLibrary: 'Complete Hadith PDF Library',
  islamicContentEnc: 'Islamic Content Encyclopedia',
  hadithsLabel: 'Hadiths',
  booksLabel: 'Books',
  materialsLabel: 'Materials',
  chaptersCountLabel: 'Chapters',
  showing: 'Showing',
  of: 'of',
  page: 'Page',
  allChapters: 'All Chapters',
  allGrades: 'All Grades',
  gradeSahih: 'Sahih',
  gradeHasan: 'Hasan',
  gradeDaeef: "Da'eef",
  perPage: 'per page',
  searchBooksPlaceholder: 'Search text, narrator, or Hadith #...',
  searchEncPlaceholder: 'Filter hadith titles in this category...',
  searchPdfsPlaceholder: 'Search Hadith PDF books (e.g. Bukhari, Muslim, Tirmidhi, Riyad)...',
  searchRisalaPlaceholder: 'Search Risalat Al-Haramain publications...',
  loadingCollection: 'Loading Hadith Collection...',
  translatingPage: 'Translating page...',
  noHadithsFound: 'No hadiths found.',
  prevPage: '← Prev Page',
  nextPage: 'Next Page →',
  previous: '← Previous',
  next: 'Next →',
  go: 'Go',
  append: 'Append',
  loading: 'Loading...',
  loadAppendNext: 'Load & Append Next Page',
  hadithWord: 'Hadith',
  volWord: 'Vol.',
  original: 'Original',
  hinglish: 'Hinglish',
  originalLanguage: 'Original Language',
  readInHinglish: 'Read in Hinglish',
  loadingDetails: 'Loading full text, grade & explanation...',
  arabicOriginal: 'Original Arabic Text',
  scholarlyExplanation: 'Scholarly Explanation',
  benefitsLessons: 'Benefits & Lessons',
  vocabularyMeanings: 'Vocabulary & Meanings',
  topicCategories: 'Topic Categories',
  availableLanguages: 'Available in',
  languagesWord: 'languages',
  attributedTo: 'Source',
  gradeWord: 'Grade',
  referenceWord: 'Reference',
  previewInline: 'Preview PDF / MP3 / MP4 on Page',
  hideInlinePreview: 'Hide Inline Preview',
  openDetailsModal: 'Open Details →',
  hidePages: 'Hide Pages',
  readAllPages: 'Read All Pages',
  noPdfFound: 'No downloadable PDF files found for this entry.',
  loadingPdfVolumes: 'Loading PDF volumes...',
  loadingAttachments: 'Loading attachments & previews...',
  loadingPdfMedia: 'Loading PDF & media previews...',
  loadingPdfFiles: 'Loading PDF files...',
  fileWord: 'file',
  filesWord: 'files',
  hadithBookPdf: 'Hadith Book PDF',
  fullPdfBooksArchive: 'Full Hadith PDF Books',
  availableWord: 'Available',
  noPdfMatch: 'No Hadith PDF books found matching your filter.',
  canonicalSectionTitle: 'Complete Six Canonical Books & Riyad-us-Saliheen PDFs',
  hadithPdfsOffline: 'Hadith PDFs & Offline Editions',
  downloadCompletePrefix: 'Download Complete',
  downloadCompleteFallback: 'Download Complete Hadith Books in PDF',
  pdfSectionDesc: 'Access full, entire Hadith collections in PDF across multiple languages.',
  openAllHadithPdfs: 'Open All Hadith PDFs →',
  aboutAuthor: 'About Compiler',
  compilerDied: 'Died',
  risalaHadithsTab: 'Prophetic Hadiths',
  risalaPublicationsTab: 'Scholarly Publications & Topics',
  risalaPortalName: 'Risalat Al-Haramain',
  noRisalaResults: 'No Risalat Al-Haramain items found.',
  clearSearch: 'Clear',
  allTypes: 'All Formats',
  typeBooks: 'Books (PDF)',
  typeAudios: 'Audio',
  typeVideos: 'Videos',
  typeArticles: 'Articles',
  typeFatwa: 'Fatwas',
  typeKhotab: 'Khutbahs',
  typePoster: 'Posters',
  preparedBy: 'Prepared by',
  publishedOn: 'Published',
  islamhouseSunnahSource: 'IslamHouse Sunnah',
  previewAndPdf: 'Preview & PDF',
  hidePreview: 'Hide Preview',
  saveHadith: 'Save hadith',
  removeSavedHadith: 'Remove saved hadith',
  closeLabel: 'Close',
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

const EXTRA_CANONICAL_PDF_CATALOG = [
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
];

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
  const { setMobileTab, desktopTab, mobileTab, activeSurah, appLanguage } = useAppStore();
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
  const [showWriterBio, setShowWriterBio] = useState(false);

  const encLang = appLanguage;
  const pdfLang = resolveIslamHouseLang(appLanguage);
  const ihLangForEnc = resolveIslamHouseLang(encLang);
  const isRtl = isRtlLanguage(encLang);

  // Translation dictionaries: UI chrome + dynamic page text (headings, chapters, tags, metadata)
  const [uiTrans, setUiTrans] = useState<Record<string, string>>({});
  const [dynTrans, setDynTrans] = useState<Record<string, string>>({});

  // HadeethEnc state (all categories + subcategories + multilingual fallback)
  const [encLanguages, setEncLanguages] = useState<HadeethEncLanguage[]>([]);
  const [allEncCategories, setAllEncCategories] = useState<HadeethEncCategory[]>([]);
  const [activeRootId, setActiveRootId] = useState<string>('1');
  const [activeCatId, setActiveCatId] = useState<string>('1');
  const [encList, setEncList] = useState<HadeethEncListItem[]>([]);
  const [encListFallbackFromEn, setEncListFallbackFromEn] = useState(false);
  const [encSearch, setEncSearch] = useState('');
  const [encPage, setEncPage] = useState(1);
  const [encTotalPages, setEncTotalPages] = useState(1);
  const [encTotalItems, setEncTotalItems] = useState(0);
  const [loadingEnc, setLoadingEnc] = useState(false);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, HadeethEncDetail & { _fallbackFromEn?: boolean }>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [openDetailId, setOpenDetailId] = useState<string | null>(null);

  // Risalat Al-Haramain Hadiths + Publications & Search
  const [risalaSubMode, setRisalaSubMode] = useState<'hadiths' | 'content'>('hadiths');
  const [risalaHadiths, setRisalaHadiths] = useState<RisalaHadithItem[]>([]);
  const [risalaHadithSourceLang, setRisalaHadithSourceLang] = useState<string>('en');
  const [risalaPage, setRisalaPage] = useState(1);
  const [risalaLastPage, setRisalaLastPage] = useState(1);
  const [risalaTotal, setRisalaTotal] = useState(0);
  const [loadingRisala, setLoadingRisala] = useState(false);

  const [risalaContents, setRisalaContents] = useState<RisalaContentItem[]>([]);
  const [risalaContentSourceLang, setRisalaContentSourceLang] = useState<string>('en');
  const [risalaContentPage, setRisalaContentPage] = useState(1);
  const [risalaContentLastPage, setRisalaContentLastPage] = useState(1);
  const [risalaContentTotal, setRisalaContentTotal] = useState(0);
  const [risalaContentQuery, setRisalaContentQuery] = useState('');
  const [loadingRisalaContent, setLoadingRisalaContent] = useState(false);
  const [openRisalaContentId, setOpenRisalaContentId] = useState<number | null>(null);

  // IslamHouse Sunnah & Hadith Archive (Category 132381 + Subcategories + All Media Types)
  const [sunnahCategories, setSunnahCategories] = useState<Array<{ id: number; title: string; items_count?: number }>>(
    DEFAULT_SUNNAH_CATEGORIES
  );
  const [activeIhCategoryId, setActiveIhCategoryId] = useState<number>(132381);
  const [activeIhMediaType, setActiveIhMediaType] = useState<IslamHouseMediaType>('showall');
  const [ihSunnah, setIhSunnah] = useState<IslamHouseItem[]>([]);
  const [ihPage, setIhPage] = useState(1);
  const [ihTotalPages, setIhTotalPages] = useState(1);
  const [ihTotalItems, setIhTotalItems] = useState(0);
  const [loadingIh, setLoadingIh] = useState(false);
  const [loadingMoreIh, setLoadingMoreIh] = useState(false);
  const [ihJumpInput, setIhJumpInput] = useState('');
  const [ihExpandedId, setIhExpandedId] = useState<number | null>(null);
  const [ihInlineDetails, setIhInlineDetails] = useState<Record<string, IslamHouseItem>>({});
  const [loadingIhInlineId, setLoadingIhInlineId] = useState<number | null>(null);
  const [ihInlinePdfUrl, setIhInlinePdfUrl] = useState<string | null>(null);
  const [ihDetailModal, setIhDetailModal] = useState<IslamHouseItem | null>(null);
  const [ihModalPdfUrl, setIhModalPdfUrl] = useState<string | null>(null);

  // Complete Hadith PDFs (IslamHouse Category 132381 Books)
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

  // Per-item & entire-page long prose cache keyed with `${appLanguage}-...`
  const [hinglishOverrides, setHinglishOverrides] = useState<
    Record<
      string,
      {
        title?: string;
        intro?: string;
        narrator?: string;
        heading?: string;
        body?: string;
        explanation?: string;
        hints?: string[];
        attribution?: string;
        grade?: string;
        reference?: string;
        wordsMeanings?: Array<{ word: string; meaning: string }>;
      }
    >
  >({});
  const [loadingHinglishKeys, setLoadingHinglishKeys] = useState<Record<string, boolean>>({});
  const [isTranslatingBookPage, setIsTranslatingBookPage] = useState(false);

  const tUI = (key: keyof typeof HADITH_UI_STRINGS): string => {
    const base = HADITH_UI_STRINGS[key];
    if (encLang === 'en') return base;
    return uiTrans[base] || base;
  };

  const tDyn = (text?: string | null): string => {
    const val = (text || '').trim();
    if (!val) return '';
    if (encLang === 'en') return val;
    return dynTrans[val] || val;
  };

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
      setShowWriterBio(false);
    }
  }, [activeCollectionId]);

  useEffect(() => {
    fetchHadeethEncLanguages().then((langs) => {
      if (langs.length > 0) setEncLanguages(langs);
    });
  }, []);

  // Unified language options combining APP_TRANSLATION_LANGUAGES + all 66 HadeethEnc languages
  const unifiedLanguageOptions = useMemo(() => {
    const seen = new Set<string>();
    const combined: Array<{ code: string; label: string }> = [];
    for (const item of APP_TRANSLATION_LANGUAGES) {
      if (!seen.has(item.code)) {
        seen.add(item.code);
        combined.push(item);
      }
    }
    for (const item of encLanguages) {
      if (!seen.has(item.code)) {
        seen.add(item.code);
        combined.push({ code: item.code, label: item.native });
      }
    }
    return combined;
  }, [encLanguages]);

  const activeEncLangLabel =
    unifiedLanguageOptions.find((l) => l.code === encLang)?.label || encLang.toUpperCase();

  // Translate all static UI strings across HadithView whenever appLanguage changes
  useEffect(() => {
    if (encLang === 'en') {
      setUiTrans({});
      return;
    }
    let cancelled = false;
    translateBatchStrings(Object.values(HADITH_UI_STRINGS), encLang, 'en').then((map) => {
      if (!cancelled) setUiTrans(map);
    });
    return () => {
      cancelled = true;
    };
  }, [encLang]);

  const isClassicMode = sourceTab === 'books';
  const activeCollection = collections.find((c) => c.id === activeCollectionId);
  const collectionName = isClassicMode
    ? activeCollection?.name || 'Classical Hadith Books'
    : sourceTab === 'pdfs'
    ? 'All Hadith PDF Books'
    : sourceTab === 'hadeethenc'
    ? 'HadeethEnc Encyclopedia'
    : sourceTab === 'islamhouse'
    ? 'IslamHouse Sunnah Archive'
    : 'Risalat Al-Haramain Hadiths';

  const matchingBookPdfEntry = CANONICAL_PDF_CATALOG.find(
    (entry) => entry.bookSlug === activeCollectionId
  );

  // Batch-translate dynamic labels visible in headers, chapters, categories, writers, PDF catalog & statuses
  const chaptersSig = useMemo(() => chapters.map((c) => c.chapterEnglish).join('|'), [chapters]);
  const encCatsSig = useMemo(() => allEncCategories.map((c) => c.title).join('|'), [allEncCategories]);
  const sunnahCatsSig = useMemo(() => sunnahCategories.map((c) => c.title).join('|'), [sunnahCategories]);

  const bookWriterMeta = activeHadithData?.data?.[0]?.book || activeCollection;
  const writerDisplayName =
    (bookWriterMeta && 'writerName' in bookWriterMeta ? bookWriterMeta.writerName : undefined) || '';
  const writerDeathDisplay =
    (bookWriterMeta && 'writerDeath' in bookWriterMeta ? bookWriterMeta.writerDeath : undefined) || '';
  const aboutWriterText =
    (bookWriterMeta && 'aboutWriter' in bookWriterMeta ? bookWriterMeta.aboutWriter : undefined) || '';

  useEffect(() => {
    if (encLang === 'en') {
      setDynTrans({});
      return;
    }
    let cancelled = false;
    const phrases: string[] = [
      collectionName,
      writerDisplayName,
      writerDeathDisplay,
      aboutWriterText,
      ...EXTRA_CANONICAL_PDF_CATALOG.map((c) => c.label),
      ...EXTRA_CANONICAL_PDF_CATALOG.flatMap((c) => c.editions.map((e) => e.tag)),
    ];

    if (sourceTab === 'books') {
      chapters.forEach((ch) => {
        if ((encLang !== 'ar' && encLang !== 'ur') || (encLang === 'ur' && !ch.chapterUrdu) || (encLang === 'ar' && !ch.chapterArabic)) {
          phrases.push(ch.chapterEnglish);
        }
      });
      activeHadithData?.data?.forEach((h) => {
        if (h.status) phrases.push(h.status);
        if (
          h.chapter?.chapterEnglish &&
          ((encLang !== 'ar' && encLang !== 'ur') ||
            (encLang === 'ur' && !h.chapter.chapterUrdu) ||
            (encLang === 'ar' && !h.chapter.chapterArabic))
        ) {
          phrases.push(h.chapter.chapterEnglish);
        }
        if (
          h.headingEnglish &&
          ((encLang !== 'ar' && encLang !== 'ur') ||
            (encLang === 'ur' && !h.headingUrdu) ||
            (encLang === 'ar' && !h.headingArabic))
        ) {
          phrases.push(h.headingEnglish);
        }
        if (h.englishNarrator && encLang === 'ur' && !h.urduNarrator) {
          phrases.push(h.englishNarrator);
        }
      });
    }

    if (sourceTab === 'hadeethenc') {
      const encHasNativeCats =
        encLang === 'hinglish' || encLanguages.some((l) => l.code === encLang);
      if (!encHasNativeCats) {
        allEncCategories.forEach((c) => phrases.push(c.title));
      }
      if (encListFallbackFromEn) {
        encList.forEach((item) => phrases.push(item.title));
      }
    }

    if (sourceTab === 'islamhouse') {
      const ihHasNative = ISLAMHOUSE_SUPPORTED_LANGS.has(encLang);
      if (!ihHasNative) {
        sunnahCategories.forEach((c) => phrases.push(c.title));
      }
      ihSunnah.forEach((item) => {
        if (item.type) phrases.push(item.type);
        if (!ihHasNative) {
          item.prepared_by?.forEach((p) => {
            if (p.title) phrases.push(p.title);
          });
        }
      });
    }

    if (sourceTab === 'risala') {
      if (encLang !== risalaHadithSourceLang) {
        risalaHadiths.forEach((h) => {
          if (h.grade) phrases.push(h.grade);
          if (h.attribution) phrases.push(h.attribution);
        });
      }
      if (encLang !== risalaContentSourceLang) {
        risalaContents.forEach((c) => {
          c.categories?.forEach((cat) => phrases.push(cat.name));
          c.topics?.forEach((t) => phrases.push(t.name));
          c.authors?.forEach((a) => {
            if (a.name || a.title) phrases.push(a.name || a.title || '');
          });
        });
      }
    }

    if (sourceTab === 'pdfs' && !ISLAMHOUSE_SUPPORTED_LANGS.has(encLang)) {
      pdfBooks.forEach((b) => {
        b.prepared_by?.forEach((p) => {
          if (p.title) phrases.push(p.title);
        });
      });
    }

    translateBatchStrings(phrases, encLang, 'en').then((map) => {
      if (!cancelled) {
        setDynTrans((prev) => ({ ...prev, ...map }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    encLang,
    sourceTab,
    collectionName,
    writerDisplayName,
    writerDeathDisplay,
    aboutWriterText,
    chaptersSig,
    activeHadithData?.data,
    encLanguages,
    encCatsSig,
    encList,
    encListFallbackFromEn,
    sunnahCatsSig,
    ihSunnah,
    risalaHadiths,
    risalaHadithSourceLang,
    risalaContents,
    risalaContentSourceLang,
    pdfBooks,
  ]);

  // Load ALL HadeethEnc categories + subcategories when language changes
  useEffect(() => {
    if (sourceTab !== 'hadeethenc') return;
    let cancelled = false;
    setLoadingEnc(true);
    fetchHadeethEncAllCategories(encLang)
      .then((cats) => {
        if (cancelled) return;
        setAllEncCategories(cats);
        const roots = cats.filter((c) => !c.parent_id);
        const firstId = roots[0]?.id || cats[0]?.id || '1';
        setActiveRootId(firstId);
        setActiveCatId(firstId);
        setEncPage(1);
        return fetchHadeethEncList(encLang, firstId, 1, 25);
      })
      .then((res) => {
        if (cancelled || !res) return;
        setEncList(res.data || []);
        setEncListFallbackFromEn(Boolean(res.fallbackFromEn));
        setEncTotalPages(res.meta?.last_page || 1);
        setEncTotalItems(res.meta?.total_items || res.data?.length || 0);
      })
      .finally(() => !cancelled && setLoadingEnc(false));
    return () => {
      cancelled = true;
    };
  }, [encLang, sourceTab]);

  const handleSelectEncCategory = async (catId: string, page = 1, isRoot = false) => {
    if (isRoot) setActiveRootId(catId);
    setActiveCatId(catId);
    setEncPage(page);
    setLoadingEnc(true);
    try {
      const res = await fetchHadeethEncList(encLang, catId, page, 25);
      setEncList(res.data || []);
      setEncListFallbackFromEn(Boolean(res.fallbackFromEn));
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
          // If HadeethEnc fell back from English for this language, auto-translate all detail fields cleanly
          if (detail._fallbackFromEn && encLang !== 'en') {
            const encHKey = `enc-${encLang}-${id}`;
            const [titleT, introT, bodyT, expT, attrT, gradeT, refT] = await Promise.all([
              translateTextToLanguage(detail.title, encLang, 'en'),
              detail.hadeeth_intro ? translateTextToLanguage(detail.hadeeth_intro, encLang, 'en') : Promise.resolve(''),
              translateTextToLanguage(detail.hadeeth, encLang, 'en'),
              detail.explanation ? translateTextToLanguage(detail.explanation, encLang, 'en') : Promise.resolve(''),
              detail.attribution ? translateTextToLanguage(detail.attribution, encLang, 'en') : Promise.resolve(''),
              detail.grade ? translateTextToLanguage(detail.grade, encLang, 'en') : Promise.resolve(''),
              detail.reference ? translateTextToLanguage(detail.reference, encLang, 'en') : Promise.resolve(''),
            ]);
            const hintsT = await Promise.all(
              (detail.hints || []).map((h) => translateTextToLanguage(h, encLang, 'en'))
            );
            const wmT = await Promise.all(
              (detail.words_meanings || []).map(async (wm) => ({
                word: await translateTextToLanguage(wm.word, encLang, 'en'),
                meaning: await translateTextToLanguage(wm.meaning, encLang, 'en'),
              }))
            );
            setHinglishOverrides((prev) => ({
              ...prev,
              [encHKey]: {
                title: titleT || undefined,
                intro: introT || undefined,
                body: bodyT || undefined,
                explanation: expT || undefined,
                hints: hintsT.length > 0 ? hintsT : undefined,
                attribution: attrT || undefined,
                grade: gradeT || undefined,
                reference: refT || undefined,
                wordsMeanings: wmT.length > 0 ? wmT : undefined,
              },
            }));
          }
        }
      } finally {
        setLoadingDetailId(null);
      }
    }
  };

  // Load Risala Hadiths (Native language if available, else English + auto-translate)
  useEffect(() => {
    if (sourceTab !== 'risala' || risalaSubMode !== 'hadiths') return;
    let cancelled = false;
    setLoadingRisala(true);
    fetchRisalaFeaturedHadiths(encLang, risalaPage)
      .then((res) => {
        if (cancelled) return;
        setRisalaHadiths(res.data);
        setRisalaHadithSourceLang(res.sourceLang);
        setRisalaLastPage(res.lastPage);
        setRisalaTotal(res.total);
      })
      .finally(() => !cancelled && setLoadingRisala(false));
    return () => {
      cancelled = true;
    };
  }, [sourceTab, risalaSubMode, risalaPage, encLang]);

  // Load Risala Publications / Search Content (/Api/content & /Api/search)
  useEffect(() => {
    if (sourceTab !== 'risala' || risalaSubMode !== 'content') return;
    let cancelled = false;
    setLoadingRisalaContent(true);
    const trimmed = risalaContentQuery.trim();
    const job = trimmed
      ? searchRisalaContents(trimmed, encLang, risalaContentPage).then((res) => ({
          data: res.data,
          total: res.total,
          lastPage: Math.max(1, Math.ceil(res.total / 15)),
          sourceLang: res.sourceLang,
        }))
      : fetchRisalaContents(encLang, risalaContentPage);

    job
      .then((res) => {
        if (cancelled) return;
        setRisalaContents(res.data);
        setRisalaContentTotal(res.total);
        setRisalaContentLastPage(res.lastPage);
        setRisalaContentSourceLang(res.sourceLang);
      })
      .finally(() => !cancelled && setLoadingRisalaContent(false));
    return () => {
      cancelled = true;
    };
  }, [sourceTab, risalaSubMode, risalaContentPage, risalaContentQuery, encLang]);

  // Auto-translate Risala Hadiths when active language differs from API returned sourceLang
  useEffect(() => {
    if (
      sourceTab !== 'risala' ||
      risalaSubMode !== 'hadiths' ||
      risalaHadiths.length === 0 ||
      encLang === risalaHadithSourceLang
    ) {
      return;
    }
    let cancelled = false;
    const srcLang: 'en' | 'ur' | 'ar' =
      risalaHadithSourceLang === 'ar'
        ? 'ar'
        : risalaHadithSourceLang === 'ur'
        ? 'ur'
        : 'en';
    (async () => {
      for (const h of risalaHadiths) {
        if (cancelled) return;
        const key = `${encLang}-risala-${h.id}`;
        if (hinglishOverrides[key]) continue;
        const [titleH, bodyH, expH, attrH, gradeH, hintsH] = await Promise.all([
          translateTextToLanguage(h.hadeeth_title, encLang, srcLang),
          h.hadeeth_text && h.hadeeth_text !== h.hadeeth_title
            ? translateTextToLanguage(h.hadeeth_text, encLang, srcLang)
            : Promise.resolve(''),
          h.explanation ? translateTextToLanguage(h.explanation, encLang, srcLang) : Promise.resolve(''),
          h.attribution ? translateTextToLanguage(h.attribution, encLang, srcLang) : Promise.resolve(''),
          h.grade ? translateTextToLanguage(h.grade, encLang, srcLang) : Promise.resolve(''),
          h.hints ? translateTextToLanguage(h.hints, encLang, srcLang) : Promise.resolve(''),
        ]);
        if (!cancelled) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [key]: {
              title: titleH || undefined,
              body: bodyH || undefined,
              explanation: expH || undefined,
              attribution: attrH || undefined,
              grade: gradeH || undefined,
              hints: hintsH ? [hintsH] : undefined,
            },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sourceTab, risalaSubMode, encLang, risalaHadithSourceLang, risalaHadiths]);

  // Auto-translate Risala Publications when active language differs from API sourceLang
  useEffect(() => {
    if (
      sourceTab !== 'risala' ||
      risalaSubMode !== 'content' ||
      risalaContents.length === 0 ||
      encLang === risalaContentSourceLang
    ) {
      return;
    }
    let cancelled = false;
    const srcLang: 'en' | 'ur' | 'ar' =
      risalaContentSourceLang === 'ar'
        ? 'ar'
        : risalaContentSourceLang === 'ur'
        ? 'ur'
        : 'en';
    (async () => {
      for (const item of risalaContents) {
        if (cancelled) return;
        const key = `${encLang}-risalac-${item.id}`;
        if (hinglishOverrides[key]) continue;
        const [nameT, descT] = await Promise.all([
          translateTextToLanguage(item.name, encLang, srcLang),
          item.description ? translateTextToLanguage(item.description, encLang, srcLang) : Promise.resolve(''),
        ]);
        if (!cancelled) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [key]: { title: nameT || undefined, body: descT || undefined },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sourceTab, risalaSubMode, encLang, risalaContentSourceLang, risalaContents]);

  // Auto-translate entire visible page of Classical Hadith Books when active language requires translation
  useEffect(() => {
    if (sourceTab !== 'books' || !activeHadithData?.data || activeHadithData.data.length === 0) {
      setIsTranslatingBookPage(false);
      return;
    }
    if (encLang === 'en' || encLang === 'ar') {
      setIsTranslatingBookPage(false);
      return;
    }

    let cancelled = false;
    setIsTranslatingBookPage(true);
    (async () => {
      try {
        for (const h of activeHadithData.data) {
          if (cancelled) return;
          if (encLang === 'ur' && h.hadithUrdu) continue;

          const key = `${encLang}-book-${h.id}`;
          if (hinglishOverrides[key]) continue;

          const srcLang: 'en' | 'ur' | 'ar' = h.hadithEnglish
            ? 'en'
            : h.hadithUrdu
            ? 'ur'
            : 'ar';
          const srcBody = h.hadithEnglish || h.hadithUrdu || h.hadithArabic || '';
          const [narratorT, bodyT, headingT] = await Promise.all([
            h.englishNarrator
              ? translateTextToLanguage(h.englishNarrator, encLang, 'en')
              : Promise.resolve(''),
            srcBody ? translateTextToLanguage(srcBody, encLang, srcLang) : Promise.resolve(''),
            h.headingEnglish
              ? translateTextToLanguage(h.headingEnglish, encLang, 'en')
              : Promise.resolve(''),
          ]);
          if (!cancelled && (narratorT || bodyT || headingT)) {
            setHinglishOverrides((prev) => ({
              ...prev,
              [key]: {
                narrator: narratorT || undefined,
                body: bodyT || undefined,
                heading: headingT || undefined,
              },
            }));
          }
        }
      } finally {
        if (!cancelled) setIsTranslatingBookPage(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sourceTab, encLang, activeHadithData?.data]);

  // Load IslamHouse Sunnah Category Tree (to surface ALL 7 Sunnah subcategories)
  useEffect(() => {
    if (sourceTab !== 'islamhouse') return;
    let cancelled = false;
    fetchIslamHouseCategoryTree(ihLangForEnc).then((nodes) => {
      if (cancelled || !nodes || nodes.length === 0) return;
      const flatSunnah = findSunnahSubTree(nodes);
      if (flatSunnah.length > 0) {
        setSunnahCategories(
          flatSunnah.map((n) => ({
            id: n.id,
            title: n.title,
            items_count: n.items_count,
          }))
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sourceTab, ihLangForEnc]);

  // Auto-translate IslamHouse Sunnah items when user selected an unsupported language code
  useEffect(() => {
    if (
      sourceTab !== 'islamhouse' ||
      ISLAMHOUSE_SUPPORTED_LANGS.has(encLang) ||
      ihSunnah.length === 0
    ) {
      return;
    }
    let cancelled = false;
    (async () => {
      for (const item of ihSunnah) {
        if (cancelled) return;
        const key = `${encLang}-ih-${item.id}`;
        if (hinglishOverrides[key]) continue;
        const [tH, bH] = await Promise.all([
          translateTextToLanguage(item.title, encLang, 'en'),
          item.description
            ? translateTextToLanguage(item.description, encLang, 'en')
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
  }, [sourceTab, encLang, ihSunnah]);

  // Auto-translate Hadith PDF list when active language isn't natively returned by IslamHouse
  useEffect(() => {
    if (
      sourceTab !== 'pdfs' ||
      ISLAMHOUSE_SUPPORTED_LANGS.has(encLang) ||
      pdfBooks.length === 0
    ) {
      return;
    }
    let cancelled = false;
    (async () => {
      for (const book of pdfBooks) {
        if (cancelled) return;
        const key = `${encLang}-pdf-${book.id}`;
        if (hinglishOverrides[key]) continue;
        const [tH, bH] = await Promise.all([
          translateTextToLanguage(book.title, encLang, 'en'),
          book.description
            ? translateTextToLanguage(book.description, encLang, 'en')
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
  }, [sourceTab, encLang, pdfBooks]);

  // Load IslamHouse Sunnah & Hadith Category + selected subcategory + media type
  useEffect(() => {
    if (sourceTab !== 'islamhouse') return;
    let cancelled = false;
    setLoadingIh(true);
    setIhExpandedId(null);
    setIhInlinePdfUrl(null);
    fetchIslamHouseCategoryItems(activeIhCategoryId, ihLangForEnc, ihPage, 20, activeIhMediaType)
      .then((res) => {
        if (cancelled) return;
        setIhSunnah(res.data);
        setIhTotalPages(res.totalPages);
        setIhTotalItems(res.totalItems);
      })
      .finally(() => !cancelled && setLoadingIh(false));
    return () => {
      cancelled = true;
    };
  }, [sourceTab, activeIhCategoryId, activeIhMediaType, ihPage, ihLangForEnc]);

  const handleAppendIhPage = async () => {
    if (ihPage >= ihTotalPages || loadingMoreIh) return;
    const nextPage = ihPage + 1;
    setLoadingMoreIh(true);
    try {
      const res = await fetchIslamHouseCategoryItems(
        activeIhCategoryId,
        ihLangForEnc,
        nextPage,
        20,
        activeIhMediaType
      );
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
    let cancelled = false;
    setLoadingPdfs(true);
    setActivePdfPreviewUrl(null);
    fetchIslamHouseCategoryItems(132381, pdfLang, pdfPage, 50, 'books')
      .then((res) => {
        if (cancelled) return;
        setPdfBooks(res.data);
        setPdfTotalPages(res.totalPages);
        setPdfTotalItems(res.totalItems);
      })
      .finally(() => !cancelled && setLoadingPdfs(false));
    return () => {
      cancelled = true;
    };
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
      activeCollectionId !== 'risala-hadith' &&
      activeCollectionId !== 'hadith-pdfs'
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

  const translateIslamHouseDetail = async (
    itemId: number,
    full: IslamHouseItem,
    sourceLang: 'en' | 'ur' | 'ar',
    prefix: 'ih' | 'pdf'
  ) => {
    if (encLang === sourceLang) return;
    const key = `${encLang}-${prefix}-${itemId}`;
    const bodyTxt = full.full_description || full.description || '';
    const attDescList = (full.attachments || []).map((a) => a.description || '').filter(Boolean);
    const authorList = (full.prepared_by || []).map((p) => p.title || '').filter(Boolean);

    const [tH, bH, batchMap] = await Promise.all([
      translateTextToLanguage(full.title, encLang, sourceLang),
      bodyTxt ? translateTextToLanguage(bodyTxt, encLang, sourceLang) : Promise.resolve(''),
      attDescList.length + authorList.length > 0
        ? translateBatchStrings([...attDescList, ...authorList], encLang, sourceLang)
        : Promise.resolve({} as Record<string, string>),
    ]);
    setHinglishOverrides((prev) => ({
      ...prev,
      [key]: { title: tH || undefined, body: bH || undefined },
    }));
    if (Object.keys(batchMap).length > 0) {
      setDynTrans((prev) => ({ ...prev, ...batchMap }));
    }
  };

  const handleOpenIhItem = async (item: IslamHouseItem) => {
    setIhDetailModal(item);
    const existingPdf = item.attachments?.find(isPdfAtt);
    setIhModalPdfUrl(existingPdf ? existingPdf.url : null);
    const full = await fetchIslamHouseItemDetails(item.id, ihLangForEnc);
    if (full) {
      setIhDetailModal(full);
      const firstPdf = full.attachments?.find(isPdfAtt);
      if (firstPdf) setIhModalPdfUrl(firstPdf.url);
      if (!ISLAMHOUSE_SUPPORTED_LANGS.has(encLang)) {
        await translateIslamHouseDetail(full.id, full, 'en', 'ih');
      }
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
    const inlineKey = `${ihLangForEnc}-${item.id}`;
    const cached =
      ihInlineDetails[inlineKey] || (item.attachments && item.attachments.length > 0 ? item : null);
    if (cached && cached.full_description) {
      const firstPdf = cached.attachments?.find(isPdfAtt);
      if (firstPdf) setIhInlinePdfUrl(firstPdf.url);
      if (!ISLAMHOUSE_SUPPORTED_LANGS.has(encLang)) {
        await translateIslamHouseDetail(item.id, cached, 'en', 'ih');
      }
      return;
    }
    setLoadingIhInlineId(item.id);
    try {
      const full = await fetchIslamHouseItemDetails(item.id, ihLangForEnc);
      if (full) {
        setIhInlineDetails((prev) => ({ ...prev, [inlineKey]: full }));
        const firstPdf = full.attachments?.find(isPdfAtt);
        if (firstPdf) setIhInlinePdfUrl(firstPdf.url);
        if (!ISLAMHOUSE_SUPPORTED_LANGS.has(encLang)) {
          await translateIslamHouseDetail(item.id, full, 'en', 'ih');
        }
      }
    } finally {
      setLoadingIhInlineId(null);
    }
  };

  const handleToggleHinglish = async (
    key: string,
    buildTranslation: () => Promise<{
      title?: string;
      intro?: string;
      narrator?: string;
      heading?: string;
      body?: string;
      explanation?: string;
      hints?: string[];
      attribution?: string;
      grade?: string;
      reference?: string;
    }>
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
        setExpandedDetails((prev) => ({ ...prev, [cacheKey]: detail! }));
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
      title: tDyn(item.title),
      bodyText: detail?.hadeeth || tDyn(item.title),
      arabicText: detail?.hadeeth_ar,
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
    let full = expandedPdfItems[key];
    if (!full) {
      setLoadingPdfKey(key);
      try {
        const fetched = await fetchIslamHouseItemDetails(id, lang);
        if (fetched) {
          full = fetched;
          setExpandedPdfItems((prev) => ({ ...prev, [key]: fetched }));
          const firstPdf = fetched.attachments?.find(isPdfAtt);
          if (firstPdf) setActivePdfPreviewUrl(firstPdf.url);
        }
      } finally {
        setLoadingPdfKey(null);
      }
    } else {
      const firstPdf = full.attachments?.find(isPdfAtt);
      if (firstPdf) setActivePdfPreviewUrl(firstPdf.url);
    }

    if (full) {
      const needsAttTrans =
        encLang !== lang &&
        (lang === 'en' || lang === 'ur' || lang === 'ar' || !ISLAMHOUSE_SUPPORTED_LANGS.has(encLang));
      if (needsAttTrans) {
        const srcLang: 'en' | 'ur' | 'ar' =
          lang === 'ur' ? 'ur' : lang === 'ar' ? 'ar' : 'en';
        await translateIslamHouseDetail(id, full, srcLang, 'pdf');
      }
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

  const rootCategories = allEncCategories.filter((c) => !c.parent_id);
  const subCategories = allEncCategories.filter((c) => c.parent_id === activeRootId);
  const filteredEncList = encSearch.trim()
    ? encList.filter((h) => {
        const q = encSearch.toLowerCase();
        return h.title.toLowerCase().includes(q) || tDyn(h.title).toLowerCase().includes(q);
      })
    : encList;
  const filteredPdfBooks = pdfSearch.trim()
    ? pdfBooks.filter((b) => {
        const q = pdfSearch.toLowerCase();
        const over = hinglishOverrides[`${encLang}-pdf-${b.id}`];
        return (
          b.title.toLowerCase().includes(q) ||
          (b.description || '').toLowerCase().includes(q) ||
          (over?.title || '').toLowerCase().includes(q) ||
          (over?.body || '').toLowerCase().includes(q)
        );
      })
    : pdfBooks;

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background relative">
      {/* Lightweight Scrollable Editorial Header */}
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
                aria-label={tUI('backToCollections')}
                className="md:hidden p-2 -ml-2 text-stone-600 hover:text-stone-900 transition-colors focus:outline-none shrink-0"
              >
                <ArrowLeft size={20} />
              </button>
              <div className="min-w-0" dir={isRtl ? 'rtl' : 'ltr'}>
                <p className="text-[11px] font-mono uppercase tracking-widest text-brand-accent">
                  {isClassicMode
                    ? tUI('classicalHadithBooks')
                    : sourceTab === 'pdfs'
                    ? tUI('completePdfLibrary')
                    : tUI('islamicContentEnc')}
                  {isClassicMode && activeHadithData
                    ? ` · ${activeHadithData.total.toLocaleString()} ${tUI('hadithsLabel')}`
                    : sourceTab === 'pdfs' && pdfTotalItems > 0
                    ? ` · ${pdfTotalItems.toLocaleString()} ${tUI('booksLabel')}`
                    : sourceTab === 'hadeethenc' && encTotalItems > 0
                    ? ` · ${encTotalItems.toLocaleString()} ${tUI('hadithsLabel')}`
                    : sourceTab === 'islamhouse' && ihTotalItems > 0
                    ? ` · ${ihTotalItems.toLocaleString()} ${tUI('materialsLabel')}`
                    : sourceTab === 'risala' && risalaTotal > 0
                    ? ` · ${(risalaSubMode === 'content' ? risalaContentTotal : risalaTotal).toLocaleString()} ${
                        risalaSubMode === 'content' ? tUI('booksLabel') : tUI('hadithsLabel')
                      }`
                    : ''}
                </p>
                <h1 className="font-playfair text-2xl font-bold text-stone-900 truncate">
                  {tDyn(collectionName)}
                </h1>
                {isClassicMode && (writerDisplayName || chapters.length > 0) && (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-xs text-stone-500">
                    {writerDisplayName && <span>{tDyn(writerDisplayName)}</span>}
                    {writerDeathDisplay && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {tUI('compilerDied')}: {tDyn(writerDeathDisplay)}
                        </span>
                      </>
                    )}
                    {chapters.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {chapters.length} {tUI('chaptersCountLabel')}
                        </span>
                      </>
                    )}
                    {aboutWriterText && (
                      <>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => setShowWriterBio((prev) => !prev)}
                          className="text-brand-accent hover:underline font-medium"
                        >
                          {tUI('aboutAuthor')} {showWriterBio ? '▴' : '▾'}
                        </button>
                      </>
                    )}
                  </div>
                )}
                {isClassicMode && showWriterBio && aboutWriterText && (
                  <p className="mt-2 text-xs text-stone-600 leading-relaxed max-w-2xl">
                    {tDyn(aboutWriterText)}
                  </p>
                )}
              </div>
            </div>

            <GlobalLanguagePicker
              options={unifiedLanguageOptions}
              onLanguageChange={() => {
                setIhPage(1);
                setIhExpandedId(null);
                setIhInlinePdfUrl(null);
                setIhDetailModal(null);
                setIhModalPdfUrl(null);
                setRisalaPage(1);
                setRisalaContentPage(1);
                setPdfPage(1);
                setOpenPdfKey(null);
                setActivePdfPreviewUrl(null);
              }}
            />
          </div>

          {/* Classical Books: Search, Chapter, Grade Status & Per-Page Controls */}
          {isClassicMode && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative flex-1 min-w-[200px] group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
                  <Search
                    className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                    size={16}
                  />
                  <input
                    type="text"
                    dir={isRtl ? 'rtl' : 'ltr'}
                    placeholder={tUI('searchBooksPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-6 pr-2 py-1.5 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                  />
                </div>
                {chapters.length > 0 && (
                  <select
                    aria-label={tUI('allChapters')}
                    value={selectedChapter}
                    dir={isRtl ? 'rtl' : 'ltr'}
                    onChange={(e) => setSelectedChapter(e.target.value)}
                    className="py-1.5 bg-transparent border-b border-stone-200 text-xs text-stone-700 outline-none max-w-full sm:max-w-[260px] cursor-pointer"
                  >
                    <option value="">
                      {tUI('allChapters')} ({chapters.length})
                    </option>
                    {chapters.map((ch) => {
                      const chLabel =
                        encLang === 'ar'
                          ? ch.chapterArabic || ch.chapterEnglish
                          : encLang === 'ur'
                          ? ch.chapterUrdu || ch.chapterEnglish
                          : tDyn(ch.chapterEnglish);
                      return (
                        <option key={ch.id} value={String(ch.chapterNumber)}>
                          {ch.chapterNumber}. {chLabel}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              {/* Clean Text Grade Tabs + Page Size */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5 text-xs">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                  {[
                    { value: '', label: tUI('allGrades') },
                    { value: 'Sahih', label: tUI('gradeSahih') },
                    { value: 'Hasan', label: tUI('gradeHasan') },
                    { value: "Da'eef", label: tUI('gradeDaeef') },
                  ].map((st) => {
                    const active = selectedStatus === st.value;
                    return (
                      <button
                        key={st.value || 'all'}
                        type="button"
                        onClick={() => setSelectedStatus(st.value)}
                        className={cn(
                          'pb-1 border-b-2 font-medium transition-colors',
                          active
                            ? 'border-brand-accent text-stone-900 font-semibold'
                            : 'border-transparent text-stone-500 hover:text-stone-800'
                        )}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-stone-500">
                  {[25, 50, 100].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPageSize(sz)}
                      className={cn(
                        'font-mono text-[11px] px-1.5 py-0.5 rounded transition-colors',
                        pageSize === sz
                          ? 'text-brand-accent font-bold underline underline-offset-4'
                          : 'text-stone-400 hover:text-stone-700'
                      )}
                    >
                      {sz}
                    </button>
                  ))}
                  <span className="text-[11px] text-stone-400">{tUI('perPage')}</span>
                </div>
              </div>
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
                  dir={isRtl ? 'rtl' : 'ltr'}
                  placeholder={tUI('searchEncPlaceholder')}
                  value={encSearch}
                  onChange={(e) => setEncSearch(e.target.value)}
                  className="w-full pl-6 pr-2 py-1.5 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
            </div>
          )}

          {sourceTab === 'risala' && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-stone-200/50 mt-1">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setRisalaSubMode('hadiths')}
                  className={cn(
                    'pb-1.5 text-xs font-medium border-b-2 transition-colors',
                    risalaSubMode === 'hadiths'
                      ? 'border-brand-accent text-stone-900 font-semibold'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  )}
                >
                  {tUI('risalaHadithsTab')} ({risalaTotal})
                </button>
                <button
                  type="button"
                  onClick={() => setRisalaSubMode('content')}
                  className={cn(
                    'pb-1.5 text-xs font-medium border-b-2 transition-colors',
                    risalaSubMode === 'content'
                      ? 'border-brand-accent text-stone-900 font-semibold'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  )}
                >
                  {tUI('risalaPublicationsTab')}
                  {risalaContentTotal > 0 ? ` (${risalaContentTotal})` : ''}
                </button>
              </div>
            </div>
          )}

          {sourceTab === 'pdfs' && (
            <div className="pt-3">
              <div className="relative group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                  size={16}
                />
                <input
                  type="text"
                  dir={isRtl ? 'rtl' : 'ltr'}
                  placeholder={tUI('searchPdfsPlaceholder')}
                  value={pdfSearch}
                  onChange={(e) => setPdfSearch(e.target.value)}
                  className="w-full pl-6 pr-2 py-1.5 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content Canvas */}
      <div className="px-6 pt-4 pb-60 md:pb-48 max-w-4xl mx-auto w-full">
        {/* SECTION A: CLASSICAL HADITH BOOKS */}
        {isClassicMode && (
          <>
            {isLoadingHadiths ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-10 h-10 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
                <p className="text-stone-500 animate-pulse font-inter text-sm">
                  {tUI('loadingCollection')}
                </p>
              </div>
            ) : activeHadithData ? (
              <div>
                <div
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs font-mono text-stone-400 border-b border-stone-200/70"
                  dir={isRtl ? 'rtl' : 'ltr'}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      {tUI('showing')} {activeHadithData.data.length} {tUI('of')}{' '}
                      {activeHadithData.total.toLocaleString()} {tUI('hadithsLabel')} ({activeEncLangLabel})
                    </span>
                    {isTranslatingBookPage && (
                      <span className="inline-flex items-center gap-1.5 text-brand-accent font-sans font-medium">
                        <Loader2 size={12} className="animate-spin" />
                        <span>{tUI('translatingPage')}</span>
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums">
                    {tUI('page')} {activeHadithData.current_page} {tUI('of')} {activeHadithData.last_page}
                  </span>
                </div>

                <div className="divide-y divide-stone-200/70">
                  {activeHadithData.data.length === 0 ? (
                    <p className="text-center text-stone-500 py-12">{tUI('noHadithsFound')}</p>
                  ) : (
                    activeHadithData.data.map((hadith) => {
                      const saveId = `hadith-${activeCollectionId}-${hadith.id}`;
                      const saved = isItemSaved(saveId);
                      const autoKey = `${encLang}-book-${hadith.id}`;
                      const manualHKey = `manual-hinglish-book-${hadith.id}`;
                      const hOverride =
                        encLang === 'en'
                          ? hinglishOverrides[manualHKey]
                          : hinglishOverrides[autoKey];
                      const isTranslatingHinglish = Boolean(loadingHinglishKeys[manualHKey]);

                      const chapterDisplay = hadith.chapter
                        ? encLang === 'ar'
                          ? hadith.chapter.chapterArabic || tDyn(hadith.chapter.chapterEnglish)
                          : encLang === 'ur'
                          ? hadith.chapter.chapterUrdu || tDyn(hadith.chapter.chapterEnglish)
                          : tDyn(hadith.chapter.chapterEnglish)
                        : '';

                      const headingDisplay =
                        encLang === 'ar'
                          ? hadith.headingArabic || tDyn(hadith.headingEnglish)
                          : encLang === 'ur'
                          ? hadith.headingUrdu || tDyn(hadith.headingEnglish)
                          : hOverride?.heading || tDyn(hadith.headingEnglish);

                      const narratorDisplay =
                        encLang === 'ur'
                          ? hadith.urduNarrator || tDyn(hadith.englishNarrator)
                          : encLang === 'ar'
                          ? null
                          : hOverride?.narrator || hadith.englishNarrator;

                      return (
                        <article key={hadith.id} className="py-8 space-y-4">
                          {/* Metadata Line */}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-stone-500">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-stone-800 uppercase tracking-wider">
                                {tUI('hadithWord')} {hadith.hadithNumber}
                              </span>
                              {hadith.volume && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-stone-500">
                                    {tUI('volWord')} {hadith.volume}
                                  </span>
                                </>
                              )}
                              {hadith.status && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={cn(
                                      'font-semibold uppercase tracking-wider',
                                      hadith.status.toLowerCase().includes('sahih')
                                        ? 'text-emerald-700'
                                        : hadith.status.toLowerCase().includes('da') ||
                                          hadith.status.toLowerCase().includes('weak')
                                        ? 'text-red-600'
                                        : 'text-stone-500'
                                    )}
                                  >
                                    {tDyn(hadith.status)}
                                  </span>
                                </>
                              )}
                            </div>

                            <div className="flex items-center gap-3">
                              {chapterDisplay && (
                                <span
                                  dir={isRtl ? 'rtl' : 'ltr'}
                                  className="text-stone-400 truncate max-w-[160px] sm:max-w-[260px]"
                                  title={chapterDisplay}
                                >
                                  {chapterDisplay}
                                </span>
                              )}
                              {encLang === 'en' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleHinglish(manualHKey, async () => {
                                      const srcLang: 'en' | 'ur' | 'ar' = hadith.hadithEnglish
                                        ? 'en'
                                        : hadith.hadithUrdu
                                        ? 'ur'
                                        : 'ar';
                                      const srcBody =
                                        hadith.hadithEnglish ||
                                        hadith.hadithUrdu ||
                                        hadith.hadithArabic ||
                                        '';
                                      const [narratorH, bodyH, headingH] = await Promise.all([
                                        hadith.englishNarrator
                                          ? translateTextToHinglish(hadith.englishNarrator, 'en')
                                          : Promise.resolve(''),
                                        srcBody
                                          ? translateTextToHinglish(srcBody, srcLang)
                                          : Promise.resolve(''),
                                        hadith.headingEnglish
                                          ? translateTextToHinglish(hadith.headingEnglish, 'en')
                                          : Promise.resolve(''),
                                      ]);
                                      return {
                                        narrator: narratorH || undefined,
                                        body: bodyH || undefined,
                                        heading: headingH || undefined,
                                      };
                                    })
                                  }
                                  aria-label={tUI('hinglish')}
                                  className={cn(
                                    'inline-flex items-center gap-1 font-sans text-[11px] font-semibold transition-colors',
                                    hOverride
                                      ? 'text-brand-accent'
                                      : 'text-stone-500 hover:text-brand-accent'
                                  )}
                                >
                                  {isTranslatingHinglish ? (
                                    <Loader2 size={12} className="animate-spin text-brand-accent" />
                                  ) : (
                                    <Languages size={12} />
                                  )}
                                  <span>{hOverride ? tUI('original') : tUI('hinglish')}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  toggleSavedItem({
                                    id: saveId,
                                    kind: 'hadith',
                                    sourceLabel: `Hadith · ${tDyn(collectionName)} · #${hadith.hadithNumber}`,
                                    title: `${tDyn(collectionName)} · ${tUI('hadithWord')} #${hadith.hadithNumber}`,
                                    subtitle: narratorDisplay || undefined,
                                    bodyText:
                                      encLang === 'ur' && hadith.hadithUrdu
                                        ? hadith.hadithUrdu
                                        : hOverride?.body || hadith.hadithEnglish,
                                    arabicText: hadith.hadithArabic,
                                    extraNotes: hadith.hadithUrdu,
                                    referenceText: [hadith.status, chapterDisplay]
                                      .filter(Boolean)
                                      .join(' · '),
                                    navPayload: {
                                      tab: 'hadith',
                                      hadithCollectionId: activeCollectionId || undefined,
                                      itemId: hadith.id,
                                    },
                                  })
                                }
                                aria-label={saved ? tUI('removeSavedHadith') : tUI('saveHadith')}
                                className={cn(
                                  'p-1 transition-colors',
                                  saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                                )}
                              >
                                <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                              </button>
                            </div>
                          </div>

                          {/* Chapter / Section Subheading (headingEnglish / headingUrdu / headingArabic) */}
                          {headingDisplay && (
                            <p
                              dir={isRtl ? 'rtl' : 'ltr'}
                              className="text-xs font-medium uppercase tracking-wide text-brand-accent"
                            >
                              {headingDisplay}
                            </p>
                          )}

                          {/* Narrator (Urdu Isnad when Urdu mode, translated narrator otherwise) */}
                          {narratorDisplay && (
                            <p
                              dir={isRtl ? 'rtl' : 'ltr'}
                              className="font-semibold text-stone-700 text-sm leading-relaxed"
                            >
                              {narratorDisplay}
                            </p>
                          )}

                          {encLang === 'ur' ? (
                            <>
                              <p
                                className="text-base md:text-lg leading-loose text-right text-stone-900 max-w-3xl"
                                dir="rtl"
                              >
                                {hadith.hadithUrdu || hOverride?.body || hadith.hadithEnglish}
                              </p>
                              {hadith.headingArabic && (
                                <p className="font-amiri text-base text-right text-brand-accent pt-1" dir="rtl">
                                  {hadith.headingArabic}
                                </p>
                              )}
                              {hadith.hadithArabic && (
                                <p
                                  className="font-amiri text-2xl leading-loose text-right text-stone-900 pt-1"
                                  dir="rtl"
                                >
                                  {hadith.hadithArabic}
                                </p>
                              )}
                            </>
                          ) : encLang === 'ar' ? (
                            <>
                              {hadith.hadithArabic && (
                                <p
                                  className="font-amiri text-2xl md:text-3xl leading-loose text-right text-stone-900 pt-1"
                                  dir="rtl"
                                >
                                  {hadith.hadithArabic}
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              <p
                                dir={isRtl ? 'rtl' : 'ltr'}
                                className="font-inter text-stone-800 leading-relaxed text-base max-w-3xl whitespace-pre-wrap"
                              >
                                {hOverride?.body || hadith.hadithEnglish}
                              </p>

                              {hadith.headingArabic && (
                                <p className="font-amiri text-base text-right text-brand-accent/80 pt-1" dir="rtl">
                                  {hadith.headingArabic}
                                </p>
                              )}

                              {hadith.hadithArabic && (
                                <p
                                  className="font-amiri text-2xl leading-loose text-right text-stone-900 pt-1"
                                  dir="rtl"
                                >
                                  {hadith.hadithArabic}
                                </p>
                              )}

                              {encLang === 'en' && hadith.hadithUrdu && (
                                <p className="text-sm leading-loose text-right text-stone-600 pt-1" dir="rtl">
                                  {hadith.hadithUrdu}
                                </p>
                              )}
                            </>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Pagination + Load More */}
                {activeHadithData.last_page > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-8 pb-8 border-t border-stone-200/70">
                    <div className="flex items-center gap-5 text-xs font-medium">
                      <button
                        type="button"
                        disabled={activeHadithData.current_page <= 1}
                        onClick={() => handleBookPageJump(activeHadithData.current_page - 1)}
                        className="text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        {tUI('prevPage')}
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
                        {tUI('nextPage')}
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
                          placeholder={`1-${activeHadithData.last_page}`}
                          value={jumpPageInput}
                          onChange={(e) => setJumpPageInput(e.target.value)}
                          className="w-24 py-1 bg-transparent border-b border-stone-300 focus:border-brand-accent outline-none text-stone-800 font-mono text-xs text-center"
                        />
                        <button
                          type="submit"
                          className="text-brand-accent font-medium hover:underline"
                        >
                          {tUI('go')}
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
                          {isLoadingMore ? tUI('loading') : `${tUI('append')} +${pageSize}`}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}

        {/* SECTION B.1: HADEETHENC ENCYCLOPEDIA */}
        {sourceTab === 'hadeethenc' && (
          <div>
            {rootCategories.length > 0 && (
              <div className="pb-4 border-b border-stone-200/70 space-y-2.5" dir={isRtl ? 'rtl' : 'ltr'}>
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
                      {tDyn(cat.title)} {cat.hadeeths_count ? `(${cat.hadeeths_count})` : ''}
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
                        {tDyn(sub.title)} {sub.hadeeths_count ? `(${sub.hadeeths_count})` : ''}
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
                    const showListTitle = encListFallbackFromEn ? tDyn(item.title) : item.title;

                    return (
                      <article key={item.id} className="py-7">
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleEncDetail(item.id)}
                            className="flex-1 text-left flex items-start justify-between gap-4 group min-w-0"
                          >
                            <div className="min-w-0" dir={isRtl ? 'rtl' : 'ltr'}>
                              <p className="font-mono text-xs text-stone-400 uppercase tracking-wider mb-1.5">
                                {tUI('hadithWord')} #{item.id}
                              </p>
                              <h3 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                                {showListTitle}
                              </h3>
                            </div>
                            <span className="text-stone-400 group-hover:text-stone-900 pt-1 shrink-0 transition-colors">
                              {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleSaveHadeethEnc(item)}
                            aria-label={saved ? tUI('removeSavedHadith') : tUI('saveHadith')}
                            className={cn(
                              'p-1.5 pt-1 transition-colors shrink-0',
                              saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                            )}
                          >
                            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        {isOpen && (
                          <div
                            className="mt-5 pt-5 border-t border-stone-200/60 space-y-5 max-w-3xl"
                            dir={isRtl ? 'rtl' : 'ltr'}
                          >
                            {isLoadingThis ? (
                              <div className="flex items-center gap-2 text-sm text-stone-500">
                                <Loader2 size={16} className="animate-spin text-brand-accent" />
                                <span>{tUI('loadingDetails')}</span>
                              </div>
                            ) : detail ? (() => {
                              const encHKey = `enc-${encLang}-${item.id}`;
                              const encOverride = hinglishOverrides[encHKey];
                              const encTranslating = Boolean(loadingHinglishKeys[encHKey]);
                              const displayedIntro = encOverride?.intro || detail.hadeeth_intro;
                              const displayedHadeeth = encOverride?.body || detail.hadeeth;
                              const displayedExp = encOverride?.explanation ?? detail.explanation;
                              const displayedHints = encOverride?.hints || detail.hints;
                              const displayedWM = encOverride?.wordsMeanings || detail.words_meanings;
                              const displayedAttr = encOverride?.attribution || detail.attribution;
                              const displayedGrade = encOverride?.grade || detail.grade;
                              const displayedRef = encOverride?.reference || detail.reference;
                              const categoryTitles = (detail.categories || [])
                                .map((cid) => allEncCategories.find((c) => c.id === String(cid))?.title)
                                .filter((t): t is string => Boolean(t))
                                .map((t) => tDyn(t));

                              return (
                                <>
                                  {encLang === 'en' && (
                                    <div className="flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleHinglish(encHKey, async () => {
                                            const [introH, bodyH, expH, attrH, gradeH, refH] =
                                              await Promise.all([
                                                detail.hadeeth_intro
                                                  ? translateTextToHinglish(detail.hadeeth_intro, 'en')
                                                  : Promise.resolve(''),
                                                translateTextToHinglish(detail.hadeeth, 'en'),
                                                detail.explanation
                                                  ? translateTextToHinglish(detail.explanation, 'en')
                                                  : Promise.resolve(''),
                                                detail.attribution
                                                  ? translateTextToHinglish(detail.attribution, 'en')
                                                  : Promise.resolve(''),
                                                detail.grade
                                                  ? translateTextToHinglish(detail.grade, 'en')
                                                  : Promise.resolve(''),
                                                detail.reference
                                                  ? translateTextToHinglish(detail.reference, 'en')
                                                  : Promise.resolve(''),
                                              ]);
                                            const hintsH = await Promise.all(
                                              (detail.hints || []).map((h) =>
                                                translateTextToHinglish(h, 'en')
                                              )
                                            );
                                            return {
                                              intro: introH || undefined,
                                              body: bodyH || undefined,
                                              explanation: expH || undefined,
                                              hints: hintsH.length > 0 ? hintsH : undefined,
                                              attribution: attrH || undefined,
                                              grade: gradeH || undefined,
                                              reference: refH || undefined,
                                            };
                                          })
                                        }
                                        className={cn(
                                          'inline-flex items-center gap-1.5 text-xs font-semibold transition-colors',
                                          encOverride
                                            ? 'text-brand-accent'
                                            : 'text-stone-500 hover:text-brand-accent'
                                        )}
                                      >
                                        {encTranslating ? (
                                          <Loader2 size={13} className="animate-spin text-brand-accent" />
                                        ) : (
                                          <Languages size={13} />
                                        )}
                                        <span>
                                          {encOverride ? tUI('originalLanguage') : tUI('readInHinglish')}
                                        </span>
                                      </button>
                                    </div>
                                  )}

                                  {displayedIntro && (
                                    <p className="text-sm font-semibold text-stone-700 leading-relaxed">
                                      {displayedIntro}
                                    </p>
                                  )}

                                  <p className="font-inter text-stone-800 leading-relaxed text-base">
                                    {displayedHadeeth}
                                  </p>

                                  {encLang !== 'ar' && (detail.hadeeth_intro_ar || detail.hadeeth_ar) && (
                                    <div className="pt-3 border-t border-stone-200/50 space-y-1.5" dir="rtl">
                                      <p className="text-[11px] font-mono text-stone-400 uppercase tracking-wider">
                                        {tUI('arabicOriginal')}
                                      </p>
                                      {detail.hadeeth_intro_ar && (
                                        <p className="font-amiri text-base text-stone-600 leading-relaxed">
                                          {detail.hadeeth_intro_ar}
                                        </p>
                                      )}
                                      {detail.hadeeth_ar && (
                                        <p className="font-amiri text-xl md:text-2xl text-stone-900 leading-loose">
                                          {detail.hadeeth_ar}
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {displayedExp && (
                                    <div className="pt-4 border-t border-stone-200/70 space-y-2">
                                      <p className="text-xs font-mono text-brand-accent uppercase tracking-wider">
                                        {tUI('scholarlyExplanation')}
                                      </p>
                                      <p className="text-sm md:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                                        {displayedExp}
                                      </p>
                                    </div>
                                  )}

                                  {displayedHints && displayedHints.length > 0 && (
                                    <div className="pt-4 border-t border-stone-200/70 space-y-2">
                                      <p className="text-xs font-mono text-stone-500 uppercase tracking-wider">
                                        {tUI('benefitsLessons')}
                                      </p>
                                      <ul className="list-disc pl-5 text-sm text-stone-600 space-y-1.5">
                                        {displayedHints.map((h, i) => (
                                          <li key={i}>{h}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}

                                  {displayedWM && displayedWM.length > 0 && (
                                    <div className="pt-4 border-t border-stone-200/70 space-y-2">
                                      <p className="text-xs font-mono text-stone-500 uppercase tracking-wider">
                                        {tUI('vocabularyMeanings')}
                                      </p>
                                      <dl className="divide-y divide-stone-200/60">
                                        {displayedWM.map((wm, idx) => (
                                          <div
                                            key={idx}
                                            className="py-2 text-xs flex flex-col sm:flex-row sm:gap-3"
                                          >
                                            <dt className="font-semibold text-stone-900 shrink-0">
                                              {wm.word}
                                            </dt>
                                            <dd className="text-stone-600">{wm.meaning}</dd>
                                          </div>
                                        ))}
                                      </dl>
                                    </div>
                                  )}

                                  {categoryTitles.length > 0 && (
                                    <div className="pt-3 border-t border-stone-200/70 text-xs text-stone-500">
                                      <span className="font-mono uppercase tracking-wider text-stone-400 mr-2">
                                        {tUI('topicCategories')}:
                                      </span>
                                      <span>{categoryTitles.join(' · ')}</span>
                                    </div>
                                  )}

                                  <p className="pt-3 border-t border-stone-200/70 text-xs font-mono text-stone-500">
                                    {[
                                      displayedGrade,
                                      displayedAttr,
                                      displayedRef,
                                      detail.translations?.length
                                        ? `${tUI('availableLanguages')} ${detail.translations.length} ${tUI('languagesWord')}`
                                        : '',
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                </>
                              );
                            })() : null}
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
                      {tUI('previous')}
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
                      {tUI('next')}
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
            {/* Sunnah Subcategory & Format Filters */}
            <div className="pb-4 border-b border-stone-200/70 space-y-3" dir={isRtl ? 'rtl' : 'ltr'}>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {sunnahCategories.map((cat) => {
                  const active = activeIhCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveIhCategoryId(cat.id);
                        setIhPage(1);
                      }}
                      className={cn(
                        'text-xs font-medium py-1 border-b transition-colors',
                        active
                          ? 'border-stone-900 text-stone-900 font-semibold'
                          : 'border-transparent text-stone-500 hover:text-stone-900'
                      )}
                    >
                      {tDyn(cat.title)}
                      {cat.items_count ? ` (${cat.items_count})` : ''}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
                {(
                  [
                    { id: 'showall', label: tUI('allTypes') },
                    { id: 'books', label: tUI('typeBooks') },
                    { id: 'audios', label: tUI('typeAudios') },
                    { id: 'videos', label: tUI('typeVideos') },
                    { id: 'articles', label: tUI('typeArticles') },
                    { id: 'fatwa', label: tUI('typeFatwa') },
                    { id: 'khotab', label: tUI('typeKhotab') },
                    { id: 'poster', label: tUI('typePoster') },
                  ] as const
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => {
                      setActiveIhMediaType(fmt.id);
                      setIhPage(1);
                    }}
                    className={cn(
                      'transition-colors',
                      activeIhMediaType === fmt.id
                        ? 'text-brand-accent font-semibold underline underline-offset-4'
                        : 'text-stone-500 hover:text-stone-800'
                    )}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            {loadingIh ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-brand-accent" size={28} />
              </div>
            ) : ihSunnah.length === 0 ? (
              <p className="text-center text-stone-500 py-12 text-sm">{tUI('noHadithsFound')}</p>
            ) : (
              <>
                <div className="divide-y divide-stone-200/70">
                  {ihSunnah.map((item) => {
                    const isExpanded = ihExpandedId === item.id;
                    const detail = ihInlineDetails[`${ihLangForEnc}-${item.id}`] || item;
                    const isLoadingInline = loadingIhInlineId === item.id;
                    const inlineAudios = (detail.attachments || []).filter(isAudioAtt);
                    const inlineVideos = (detail.attachments || []).filter(isVideoAtt);
                    const inlinePdfs = (detail.attachments || []).filter(isPdfAtt);
                    const ihHKey = `${encLang}-ih-${item.id}`;
                    const ihOverride = hinglishOverrides[ihHKey];
                    const ihTranslating = Boolean(loadingHinglishKeys[ihHKey]);
                    const authorNames = (item.prepared_by || [])
                      .map((p) => p.title)
                      .filter((t): t is string => Boolean(t))
                      .map((t) => tDyn(t));

                    return (
                      <article key={item.id} className="py-7 space-y-3 group" dir={isRtl ? 'rtl' : 'ltr'}>
                        <button
                          type="button"
                          onClick={() => handleOpenIhItem(item)}
                          className="w-full text-left block"
                          dir={isRtl ? 'rtl' : 'ltr'}
                        >
                          <p className="text-xs font-mono text-brand-accent uppercase tracking-wider mb-1.5">
                            {tDyn(item.type)} · {item.num_attachments}{' '}
                            {item.num_attachments === 1 ? tUI('fileWord') : tUI('filesWord')}
                            {item.locales && item.locales.length > 1
                              ? ` · ${item.locales.length} ${tUI('languagesWord')}`
                              : ''}
                          </p>
                          <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors mb-1.5">
                            {ihOverride?.title || item.title}
                          </h3>
                          {authorNames.length > 0 && (
                            <p className="text-xs text-stone-500 mb-2">
                              {tUI('preparedBy')}: {authorNames.join(', ')}
                            </p>
                          )}
                          {(ihOverride?.body || item.description) && (
                            <p className="text-sm text-stone-600 line-clamp-3 max-w-3xl">
                              {ihOverride?.body || item.description}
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
                            <span>
                              {isExpanded ? tUI('hideInlinePreview') : tUI('previewInline')}
                            </span>
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenIhItem(item)}
                            className="font-medium text-stone-500 hover:text-brand-accent transition-colors"
                          >
                            {tUI('openDetailsModal')}
                          </button>
                          {encLang === 'en' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleHinglish(ihHKey, async () => {
                                  const fullText = detail.full_description || item.description || '';
                                  const [tH, bH] = await Promise.all([
                                    translateTextToHinglish(item.title, 'en'),
                                    fullText
                                      ? translateTextToHinglish(fullText, 'en')
                                      : Promise.resolve(''),
                                  ]);
                                  return {
                                    title: tH || undefined,
                                    body: bH || undefined,
                                  };
                                })
                              }
                              className={cn(
                                'inline-flex items-center gap-1 font-semibold transition-colors',
                                ihOverride
                                  ? 'text-brand-accent'
                                  : 'text-stone-500 hover:text-brand-accent'
                              )}
                            >
                              {ihTranslating ? (
                                <Loader2 size={12} className="animate-spin text-brand-accent" />
                              ) : (
                                <Languages size={12} />
                              )}
                              <span>{ihOverride ? tUI('original') : tUI('hinglish')}</span>
                            </button>
                          )}
                        </div>

                        {isExpanded && (
                          <div className="mt-3 p-4 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-4">
                            {isLoadingInline ? (
                              <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                                <Loader2 size={14} className="animate-spin text-brand-accent" />
                                <span>{tUI('loadingAttachments')}</span>
                              </div>
                            ) : (
                              <>
                                {(ihOverride?.body || detail.full_description) && (
                                  <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
                                    {ihOverride?.body || detail.full_description}
                                  </p>
                                )}

                                {inlineVideos.map((att, idx) => (
                                  <div key={`ihv-${idx}`} className="space-y-1.5 max-w-3xl">
                                    <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                                      <Film size={13} className="text-brand-accent" />
                                      <span>
                                        {tDyn(att.description) || ihOverride?.title || item.title} · {att.size}
                                      </span>
                                    </p>
                                    <div className="bg-black rounded-xl overflow-hidden aspect-video">
                                      <video
                                        src={att.url}
                                        controls
                                        playsInline
                                        preload="metadata"
                                        className="w-full h-full"
                                      />
                                    </div>
                                  </div>
                                ))}

                                {inlineAudios.map((att, idx) => (
                                  <div key={`iha-${idx}`} className="py-2 space-y-1.5 max-w-3xl">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                                        <Headphones size={13} className="text-brand-accent shrink-0" />
                                        <span className="truncate">
                                          {tDyn(att.description) || ihOverride?.title || item.title}
                                        </span>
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
                                        <div
                                          key={`ihp-${idx}`}
                                          className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                                        >
                                          <span className="font-medium text-stone-800 truncate min-w-0">
                                            {tDyn(att.description) || ihOverride?.title || item.title}
                                          </span>
                                          <div className="flex items-center gap-4 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() => setIhInlinePdfUrl(isViewing ? null : att.url)}
                                              className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900"
                                            >
                                              <FileText size={13} />
                                              <span>
                                                {isViewing ? tUI('hidePages') : tUI('readAllPages')}
                                              </span>
                                            </button>
                                            <a
                                              href={att.url}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="inline-flex items-center gap-1 font-mono text-stone-500 hover:text-brand-accent"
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
                          ? tUI('loading')
                          : `${tUI('loadAppendNext')} (${ihPage + 1} ${tUI('of')} ${ihTotalPages})`}
                      </button>
                    )}

                    <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                      <button
                        type="button"
                        disabled={ihPage <= 1}
                        onClick={() => setIhPage((p) => Math.max(1, p - 1))}
                        className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        {tUI('previous')}
                      </button>
                      <span className="text-xs font-mono text-stone-500 tabular-nums">
                        {tUI('page')} {ihPage} / {ihTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={ihPage >= ihTotalPages}
                        onClick={() => setIhPage((p) => p + 1)}
                        className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                      >
                        {tUI('next')}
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
                          className="w-16 px-2 py-1 text-xs font-mono border-b border-stone-300 bg-transparent outline-none focus:border-brand-accent text-center tabular-nums"
                        />
                        <button
                          type="submit"
                          className="text-xs font-medium text-brand-accent hover:text-stone-900"
                        >
                          {tUI('go')}
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SECTION B.3: RISALAT AL-HARAMAIN HADITHS + PUBLICATIONS */}
        {sourceTab === 'risala' && risalaSubMode === 'hadiths' && (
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
                    const rKey = `${encLang}-risala-${h.id}`;
                    const rOverride = hinglishOverrides[rKey];
                    const rTranslating = Boolean(loadingHinglishKeys[rKey]);
                    const showTitle = rOverride?.title || h.hadeeth_title;
                    const showText = rOverride?.body || h.hadeeth_text;
                    const showExp = rOverride?.explanation || h.explanation;
                    const showAttr = rOverride?.attribution || tDyn(h.attribution);
                    const showGrade = rOverride?.grade || tDyn(h.grade);
                    const showHints = rOverride?.hints?.[0] || h.hints;

                    return (
                      <article key={h.id} className="py-8 space-y-3 max-w-3xl" dir={isRtl ? 'rtl' : 'ltr'}>
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-mono text-xs text-stone-400 uppercase tracking-wider">
                            {tUI('risalaPortalName')} · #{h.id}
                          </p>
                          <div className="flex items-center gap-3">
                            {(encLang === 'en' || encLang === 'ar') && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleHinglish(rKey, async () => {
                                    const srcLang: 'en' | 'ar' = encLang === 'ar' ? 'ar' : 'en';
                                    const [tH, bH, eH, aH, gH, hH] = await Promise.all([
                                      translateTextToHinglish(h.hadeeth_title, srcLang),
                                      h.hadeeth_text && h.hadeeth_text !== h.hadeeth_title
                                        ? translateTextToHinglish(h.hadeeth_text, srcLang)
                                        : Promise.resolve(''),
                                      h.explanation
                                        ? translateTextToHinglish(h.explanation, srcLang)
                                        : Promise.resolve(''),
                                      h.attribution
                                        ? translateTextToHinglish(h.attribution, srcLang)
                                        : Promise.resolve(''),
                                      h.grade ? translateTextToHinglish(h.grade, srcLang) : Promise.resolve(''),
                                      h.hints ? translateTextToHinglish(h.hints, srcLang) : Promise.resolve(''),
                                    ]);
                                    return {
                                      title: tH || undefined,
                                      body: bH || undefined,
                                      explanation: eH || undefined,
                                      attribution: aH || undefined,
                                      grade: gH || undefined,
                                      hints: hH ? [hH] : undefined,
                                    };
                                  })
                                }
                                className={cn(
                                  'inline-flex items-center gap-1 text-[11px] font-semibold transition-colors',
                                  rOverride
                                    ? 'text-brand-accent'
                                    : 'text-stone-500 hover:text-brand-accent'
                                )}
                              >
                                {rTranslating ? (
                                  <Loader2 size={12} className="animate-spin text-brand-accent" />
                                ) : (
                                  <Languages size={12} />
                                )}
                                <span>{rOverride ? tUI('original') : tUI('hinglish')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                toggleSavedItem({
                                  id: saveId,
                                  kind: 'hadith',
                                  sourceLabel: `Hadith · Risalat Al-Haramain · #${h.id}`,
                                  title: showTitle,
                                  bodyText: showText || showTitle,
                                  extraNotes: showExp || undefined,
                                  referenceText: [showGrade, showAttr].filter(Boolean).join(' · '),
                                  navPayload: {
                                    tab: 'hadith',
                                    hadithCollectionId: 'risala-hadith',
                                    itemId: h.id,
                                  },
                                })
                              }
                              aria-label={saved ? tUI('removeSavedHadith') : tUI('saveHadith')}
                              className={cn(
                                'p-1 transition-colors',
                                saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                              )}
                            >
                              <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                        </div>
                        <h3 className="font-playfair text-xl font-bold text-stone-900">{showTitle}</h3>
                        {showText && showText !== showTitle && (
                          <p className="text-stone-700 text-base leading-relaxed">{showText}</p>
                        )}
                        {showExp && (
                          <div className="pt-4 border-t border-stone-200/70 space-y-1.5">
                            <p className="text-xs font-mono text-brand-accent uppercase tracking-wider">
                              {tUI('scholarlyExplanation')}
                            </p>
                            <p className="text-stone-600 text-sm leading-relaxed whitespace-pre-line">
                              {showExp}
                            </p>
                          </div>
                        )}
                        {showHints && (
                          <div className="pt-3 border-t border-stone-200/70 space-y-1">
                            <p className="text-xs font-mono text-stone-500 uppercase tracking-wider">
                              {tUI('benefitsLessons')}
                            </p>
                            <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line">
                              {showHints}
                            </p>
                          </div>
                        )}
                        {(showGrade || showAttr) && (
                          <p className="pt-3 border-t border-stone-200/70 text-xs font-mono text-stone-500">
                            {[showGrade, showAttr].filter(Boolean).join(' · ')}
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
                      {tUI('previous')}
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
                      {tUI('next')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SECTION B.3.b: RISALAT AL-HARAMAIN PUBLICATIONS (/Api/content & /Api/search) */}
        {sourceTab === 'risala' && risalaSubMode === 'content' && (
          <div>
            <div className="py-3 flex items-center gap-3 border-b border-stone-200/70 mb-2">
              <div className="relative flex-1 group">
                <Search
                  className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
                  size={15}
                />
                <input
                  type="text"
                  dir={isRtl ? 'rtl' : 'ltr'}
                  placeholder={tUI('searchRisalaPlaceholder')}
                  value={risalaContentQuery}
                  onChange={(e) => {
                    setRisalaContentQuery(e.target.value);
                    setRisalaContentPage(1);
                  }}
                  className="w-full pl-6 pr-2 py-1 bg-transparent outline-none text-stone-900 placeholder:text-stone-400 text-sm"
                />
              </div>
              {risalaContentQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setRisalaContentQuery('');
                    setRisalaContentPage(1);
                  }}
                  className="text-xs font-medium text-brand-accent hover:underline"
                >
                  {tUI('clearSearch')}
                </button>
              )}
            </div>

            {loadingRisalaContent ? (
              <div className="flex justify-center py-12">
                <Loader2 className="animate-spin text-brand-accent" size={28} />
              </div>
            ) : risalaContents.length === 0 ? (
              <p className="text-center text-stone-500 py-12 text-sm">{tUI('noRisalaResults')}</p>
            ) : (
              <>
                <div className="divide-y divide-stone-200/70">
                  {risalaContents.map((item) => {
                    const rcKey = `${encLang}-risalac-${item.id}`;
                    const rcOver = hinglishOverrides[rcKey];
                    const isOpen = openRisalaContentId === item.id;
                    const authorNames = (item.authors || [])
                      .map((a) => a.name || a.title)
                      .filter((x): x is string => Boolean(x))
                      .map((x) => tDyn(x));
                    const catNames = (item.categories || []).map((c) => tDyn(c.name));
                    const atts = Array.isArray(item.attachments) ? item.attachments : [];

                    return (
                      <article key={item.id} className="py-7 space-y-2.5" dir={isRtl ? 'rtl' : 'ltr'}>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-brand-accent uppercase tracking-wider">
                          <BookOpen size={13} />
                          <span>{tUI('risalaPortalName')}</span>
                          {catNames.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-stone-500">{catNames.join(', ')}</span>
                            </>
                          )}
                          {item.translations && item.translations.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-stone-400">
                                {item.translations.length} {tUI('languagesWord')}
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setOpenRisalaContentId(isOpen ? null : item.id)}
                          className="w-full text-left block group"
                        >
                          <h3 className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                            {rcOver?.title || item.name}
                          </h3>
                        </button>
                        {item.name_ar && encLang !== 'ar' && (
                          <p className="font-amiri text-lg text-stone-600 text-right" dir="rtl">
                            {item.name_ar}
                          </p>
                        )}
                        {authorNames.length > 0 && (
                          <p className="text-xs text-stone-500">
                            {tUI('preparedBy')}: {authorNames.join(', ')}
                          </p>
                        )}
                        {(rcOver?.body || item.description) && (
                          <p className="text-sm text-stone-600 leading-relaxed max-w-3xl">
                            {rcOver?.body || item.description}
                          </p>
                        )}
                        {atts.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-4">
                            {atts.map((att, idx) => {
                              const href = att.url || att.file || '';
                              if (!href) return null;
                              return (
                                <a
                                  key={idx}
                                  href={href}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900"
                                >
                                  <Download size={13} />
                                  <span>{att.title || att.name || att.extension_type || 'PDF'}</span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>

                {risalaContentLastPage > 1 && (
                  <div className="flex items-center justify-center gap-6 pt-8">
                    <button
                      type="button"
                      disabled={risalaContentPage <= 1}
                      onClick={() => setRisalaContentPage((p) => Math.max(1, p - 1))}
                      className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                    >
                      {tUI('previous')}
                    </button>
                    <span className="text-xs font-mono text-stone-500 tabular-nums">
                      {risalaContentPage} / {risalaContentLastPage}
                    </span>
                    <button
                      type="button"
                      disabled={risalaContentPage >= risalaContentLastPage}
                      onClick={() => setRisalaContentPage((p) => p + 1)}
                      className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                    >
                      {tUI('next')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* SECTION C: COMPLETE HADITH PDF BOOKS */}
        {sourceTab === 'pdfs' && (
          <div className="space-y-8">
            <div className="py-4 border-b border-stone-200/80" dir={isRtl ? 'rtl' : 'ltr'}>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent mb-3">
                {tUI('canonicalSectionTitle')}
              </p>
              <div className="divide-y divide-stone-200/60">
                {EXTRA_CANONICAL_PDF_CATALOG.map((col) => (
                  <div key={col.bookSlug} className="py-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-playfair text-base md:text-lg font-bold text-stone-900">
                        {tDyn(col.label)}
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
                              className={cn(
                                'inline-flex items-center gap-1.5 text-xs font-semibold border-b pb-0.5 transition-colors',
                                isOpen
                                  ? 'border-brand-accent text-brand-accent'
                                  : 'border-stone-300 text-stone-700 hover:text-brand-accent hover:border-brand-accent'
                              )}
                            >
                              <FileText size={13} />
                              <span>{tDyn(ed.tag)}</span>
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
                        <div
                          key={key}
                          className="mt-2 p-4 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-3"
                        >
                          {isLoadingThis ? (
                            <div className="flex items-center gap-2 text-xs text-stone-500">
                              <Loader2 size={14} className="animate-spin text-brand-accent" />
                              <span>{tUI('loadingPdfVolumes')}</span>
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
                                        {tDyn(att.description) || tDyn(detail.title) || tDyn(col.label)}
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
                                            <span>
                                              {isPreviewing ? tUI('hidePages') : tUI('readAllPages')}
                                            </span>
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
                                  <InPagePdfViewer url={activePdfPreviewUrl} title={tDyn(col.label)} />
                                )}
                            </>
                          ) : (
                            <p className="text-xs text-stone-500">{tUI('noPdfFound')}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Full Language Archive of Hadith PDF Books */}
            <div dir={isRtl ? 'rtl' : 'ltr'}>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200/70">
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-500">
                  {tUI('fullPdfBooksArchive')} ({activeEncLangLabel}) · {pdfTotalItems} {tUI('availableWord')} · {tUI('page')} {pdfPage} / {pdfTotalPages}
                </p>
              </div>

              {loadingPdfs ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-brand-accent" size={28} />
                </div>
              ) : filteredPdfBooks.length === 0 ? (
                <p className="py-12 text-center text-sm text-stone-500">{tUI('noPdfMatch')}</p>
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
                      const pdfOver = hinglishOverrides[`${encLang}-pdf-${book.id}`];
                      const bookAuthors = (book.prepared_by || [])
                        .map((p) => p.title)
                        .filter((t): t is string => Boolean(t))
                        .map((t) => tDyn(t));

                      return (
                        <article key={book.id} className="py-6">
                          <button
                            type="button"
                            onClick={() => handleTogglePdfItem(book.id, pdfLang)}
                            className="w-full text-left flex items-start justify-between gap-4 group"
                          >
                            <div className="space-y-1 min-w-0">
                              <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                                {tUI('hadithBookPdf')} · {book.num_attachments || 1}{' '}
                                {(book.num_attachments || 1) === 1 ? tUI('fileWord') : tUI('filesWord')}
                              </p>
                              <h3 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                                {pdfOver?.title || book.title}
                              </h3>
                              {bookAuthors.length > 0 && (
                                <p className="text-xs text-stone-500">
                                  {tUI('preparedBy')}: {bookAuthors.join(', ')}
                                </p>
                              )}
                              {(pdfOver?.body || book.description) && (
                                <p className="text-sm text-stone-600 line-clamp-2 max-w-3xl">
                                  {pdfOver?.body || book.description}
                                </p>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent shrink-0 pt-1">
                              <FileText size={15} />
                              <span className="hidden sm:inline">
                                {isOpen ? tUI('hidePreview') : tUI('previewAndPdf')}
                              </span>
                              {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </span>
                          </button>

                          {isOpen && (
                            <div className="mt-4 p-4 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-4">
                              {isLoadingThis ? (
                                <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                                  <Loader2 size={14} className="animate-spin text-brand-accent" />
                                  <span>{tUI('loadingPdfMedia')}</span>
                                </div>
                              ) : detail?.attachments && detail.attachments.length > 0 ? (
                                <>
                                  {videos.map((att, idx) => (
                                    <div key={`bv-${idx}`} className="space-y-1.5 max-w-3xl">
                                      <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                                        <Film size={13} className="text-brand-accent" />
                                        <span>
                                          {tDyn(att.description) || pdfOver?.title || book.title} · {att.size}
                                        </span>
                                      </p>
                                      <div className="bg-black rounded-xl overflow-hidden aspect-video">
                                        <video
                                          src={att.url}
                                          controls
                                          playsInline
                                          preload="metadata"
                                          className="w-full h-full"
                                        />
                                      </div>
                                    </div>
                                  ))}

                                  {audios.map((att, idx) => (
                                    <div key={`ba-${idx}`} className="py-1.5 space-y-1.5 max-w-3xl">
                                      <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                                          <Headphones size={13} className="text-brand-accent shrink-0" />
                                          <span className="truncate">
                                            {tDyn(att.description) || pdfOver?.title || book.title}
                                          </span>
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
                                            {tDyn(att.description) || pdfOver?.title || book.title}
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
                                                <span>
                                                  {isPreviewing ? tUI('hidePages') : tUI('readAllPages')}
                                                </span>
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
                                      <InPagePdfViewer
                                        url={activePdfPreviewUrl}
                                        title={pdfOver?.title || book.title}
                                      />
                                    )}
                                </>
                              ) : (
                                <p className="text-xs text-stone-500 py-2">{tUI('noPdfFound')}</p>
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
                            ? tUI('loading')
                            : `${tUI('loadAppendNext')} (${pdfPage + 1} ${tUI('of')} ${pdfTotalPages})`}
                        </button>
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                        <button
                          type="button"
                          disabled={pdfPage <= 1}
                          onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                          className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                        >
                          {tUI('previous')}
                        </button>
                        <span className="text-xs font-mono text-stone-500 tabular-nums">
                          {tUI('page')} {pdfPage} / {pdfTotalPages}
                        </span>
                        <button
                          type="button"
                          disabled={pdfPage >= pdfTotalPages}
                          onClick={() => setPdfPage((p) => p + 1)}
                          className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
                        >
                          {tUI('next')}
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
                            className="w-16 px-2 py-1 text-xs font-mono border-b border-stone-300 bg-transparent outline-none focus:border-brand-accent text-center tabular-nums"
                          />
                          <button
                            type="submit"
                            className="text-xs font-medium text-brand-accent hover:text-stone-900"
                          >
                            {tUI('go')}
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

        {/* END-OF-HADITH PDF OPTION */}
        {sourceTab !== 'pdfs' && (
          <section className="mt-10 pt-8 border-t border-stone-200/80 space-y-4" dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent">
                  {tUI('hadithPdfsOffline')}
                </p>
                <h2 className="font-playfair text-xl font-bold text-stone-900 mt-0.5">
                  {matchingBookPdfEntry
                    ? `${tUI('downloadCompletePrefix')} ${tDyn(matchingBookPdfEntry.label)} PDF`
                    : tUI('downloadCompleteFallback')}
                </h2>
                <p className="text-xs text-stone-500 mt-1">{tUI('pdfSectionDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => fetchCollectionData('hadith-pdfs')}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 transition-colors shrink-0"
              >
                <FileText size={15} />
                <span>{tUI('openAllHadithPdfs')}</span>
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
                          {tDyn(matchingBookPdfEntry.label)} ({tDyn(ed.tag)})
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
                    <div
                      key={key}
                      className="mt-2 p-4 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-3"
                    >
                      {isLoadingThis ? (
                        <div className="flex items-center gap-2 text-xs text-stone-500">
                          <Loader2 size={14} className="animate-spin text-brand-accent" />
                          <span>{tUI('loadingPdfFiles')}</span>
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
                                    {tDyn(att.description) || tDyn(detail.title) || tDyn(matchingBookPdfEntry.label)}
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
                                        <span>
                                          {isPreviewing ? tUI('hidePages') : tUI('readAllPages')}
                                        </span>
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
                              <InPagePdfViewer
                                url={activePdfPreviewUrl}
                                title={tDyn(matchingBookPdfEntry.label)}
                              />
                            )}
                        </>
                      ) : (
                        <p className="text-xs text-stone-500">{tUI('noPdfFound')}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* IslamHouse Sunnah Detail Modal */}
      {ihDetailModal && (() => {
        const modalHKey = `${encLang}-ih-${ihDetailModal.id}`;
        const modalOverride = hinglishOverrides[modalHKey];
        const modalTranslating = Boolean(loadingHinglishKeys[modalHKey]);
        const modalAuthors = (ihDetailModal.prepared_by || [])
          .map((p) => p.title)
          .filter((t): t is string => Boolean(t))
          .map((t) => tDyn(t));
        const modalDate = ihDetailModal.add_date
          ? new Date(ihDetailModal.add_date * 1000).toLocaleDateString()
          : '';

        return (
          <div
            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
            onClick={handleCloseIhModal}
          >
            <div
              dir={isRtl ? 'rtl' : 'ltr'}
              className={`bg-brand-background rounded-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 md:p-8 shadow-2xl border border-stone-200 space-y-5 ${
                ihModalPdfUrl ? 'max-w-4xl' : 'max-w-2xl'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-stone-200/80 pb-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-widest text-brand-accent mb-1">
                    {tDyn(ihDetailModal.type)} · {tUI('islamhouseSunnahSource')}
                    {modalDate ? ` · ${tUI('publishedOn')}: ${modalDate}` : ''}
                  </p>
                  <h2 className="font-playfair text-2xl font-bold text-stone-900">
                    {modalOverride?.title || ihDetailModal.title}
                  </h2>
                  {modalAuthors.length > 0 && (
                    <p className="text-xs text-stone-500 mt-1">
                      {tUI('preparedBy')}: {modalAuthors.join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {encLang === 'en' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleHinglish(modalHKey, async () => {
                          const bodyTxt =
                            ihDetailModal.full_description || ihDetailModal.description || '';
                          const [tH, bH] = await Promise.all([
                            translateTextToHinglish(ihDetailModal.title, 'en'),
                            bodyTxt
                              ? translateTextToHinglish(bodyTxt, 'en')
                              : Promise.resolve(''),
                          ]);
                          return {
                            title: tH || undefined,
                            body: bH || undefined,
                          };
                        })
                      }
                      className={cn(
                        'inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 transition-colors',
                        modalOverride
                          ? 'text-brand-accent'
                          : 'text-stone-500 hover:text-brand-accent'
                      )}
                    >
                      {modalTranslating ? (
                        <Loader2 size={13} className="animate-spin text-brand-accent" />
                      ) : (
                        <Languages size={13} />
                      )}
                      <span>{modalOverride ? tUI('original') : tUI('hinglish')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      toggleSavedItem({
                        id: `ih-sunnah-${ihDetailModal.id}`,
                        kind: 'hadith',
                        sourceLabel: `Hadith · ${tUI('islamhouseSunnahSource')}`,
                        title: modalOverride?.title || ihDetailModal.title,
                        bodyText:
                          modalOverride?.body ||
                          ihDetailModal.full_description ||
                          ihDetailModal.description,
                        navPayload: {
                          tab: 'hadith',
                          hadithCollectionId: 'islamhouse-sunnah',
                          itemId: ihDetailModal.id,
                          attachments: ihDetailModal.attachments,
                        },
                      })
                    }
                    aria-label={tUI('saveHadith')}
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
                    aria-label={tUI('closeLabel')}
                    className="p-2 text-stone-400 hover:text-stone-900"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              {(modalOverride?.body || ihDetailModal.full_description || ihDetailModal.description) && (
                <p className="text-sm md:text-base text-stone-700 leading-relaxed whitespace-pre-line">
                  {modalOverride?.body || ihDetailModal.full_description || ihDetailModal.description}
                </p>
              )}

              {/* Inline MP4 Video Previews */}
              {ihDetailModal.attachments?.filter(isVideoAtt).map((att, i) => (
                <div key={`mv-${i}`} className="space-y-1.5">
                  <p className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                    <Film size={13} className="text-brand-accent" />
                    <span>
                      {tDyn(att.description) || modalOverride?.title || ihDetailModal.title} · {att.size}
                    </span>
                  </p>
                  <div className="bg-black rounded-xl overflow-hidden aspect-video">
                    <video
                      src={att.url}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full"
                    />
                  </div>
                </div>
              ))}

              {/* Inline MP3 Audio Previews */}
              {ihDetailModal.attachments?.filter(isAudioAtt).map((att, i) => (
                <div key={`ma-${i}`} className="py-2 space-y-1.5 border-y border-stone-200/60">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-stone-800 flex items-center gap-1.5 truncate">
                      <Headphones size={13} className="text-brand-accent shrink-0" />
                      <span className="truncate">
                        {tDyn(att.description) || modalOverride?.title || ihDetailModal.title}
                      </span>
                    </span>
                    <span className="font-mono text-stone-400 shrink-0">{att.size}</span>
                  </div>
                  <audio controls preload="none" src={att.url} className="w-full h-9" />
                </div>
              ))}

              {/* Inline Multi-Page PDF Preview */}
              {ihModalPdfUrl && (
                <InPagePdfViewer
                  url={ihModalPdfUrl}
                  title={modalOverride?.title || ihDetailModal.title}
                />
              )}

              {ihDetailModal.attachments && ihDetailModal.attachments.length > 0 && (
                <div className="pt-4 border-t border-stone-200/80 divide-y divide-stone-200/60">
                  {ihDetailModal.attachments.map((att, i) => {
                    const isPdf = isPdfAtt(att);
                    const isPreviewing = ihModalPdfUrl === att.url;
                    return (
                      <div key={i} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0 pr-3">
                          <p className="text-sm font-medium text-stone-900 truncate">
                            {tDyn(att.description) || modalOverride?.title || ihDetailModal.title}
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
                              <span>{isPreviewing ? tUI('hidePages') : tUI('readAllPages')}</span>
                            </button>
                          )}
                          <a
                            href={att.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={att.description || ihDetailModal.title}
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

              {ihDetailModal.locales && ihDetailModal.locales.length > 0 && (
                <p className="text-[11px] font-mono text-stone-400 pt-2 border-t border-stone-200/60">
                  {tUI('availableLanguages')}: {ihDetailModal.locales.join(', ').toUpperCase()}
                </p>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
