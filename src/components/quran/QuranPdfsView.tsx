"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Film,
  Globe,
  Headphones,
  Loader2,
  Search,
  Check,
  Languages,
} from "lucide-react";
import {
  translateTextToHinglish,
  translateTextToLanguage,
  APP_TRANSLATION_LANGUAGES,
  ISLAMHOUSE_SUPPORTED_LANGS,
  resolveIslamHouseLang,
} from "@/lib/hinglish";
import { useAppStore } from "@/stores/useAppStore";
import { useHadithStore } from "@/stores/useHadithStore";
import { useBookmarkStore } from "@/stores/useBookmarkStore";
import {
  fetchIslamHouseCategoryItems,
  fetchIslamHouseItemDetails,
  fetchQuranEncEditions,
} from "@/lib/api";
import { IslamHouseAttachment, IslamHouseItem } from "@/lib/types";
import { InPagePdfViewer } from "@/components/library/InPagePdfViewer";
import { APP_IMAGES } from "@/lib/images";

type QuranPdfCategoryTab = "quranenc" | "translations" | "tafsir" | "sciences" | "noble";

const CATEGORY_MAP: Record<Exclude<QuranPdfCategoryTab, "quranenc">, { id: number; label: string }> = {
  translations: { id: 24767, label: "Qur'an Translations (PDF)" },
  tafsir: { id: 728011, label: "Qur'an Tafsir & Interpretation" },
  sciences: { id: 192742, label: "Qur'an Sciences" },
  noble: { id: 86219, label: "Noble Qur'an Editions" },
};

function formatBytesToMb(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isAudioAtt(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || "";
  const url = att.url?.toLowerCase() || "";
  return ext === "mp3" || ext === "m4a" || ext === "ogg" || url.endsWith(".mp3") || url.endsWith(".m4a");
}

function isVideoAtt(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || "";
  const url = att.url?.toLowerCase() || "";
  return ext.includes("mp4") || url.includes(".mp4");
}

function isPdfAtt(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || "";
  const url = att.url?.toLowerCase() || "";
  return ext.includes("pdf") || url.includes(".pdf");
}

export const QuranPdfsView = () => {
  const {
    quranEditions,
    setQuranEditions,
    setActiveSurah,
    setDesktopTab,
    setMobileTab,
    appLanguage,
    setAppLanguage,
  } = useAppStore();
  const { isItemSaved, saveItem, removeSavedItem } = useBookmarkStore();
  const language = resolveIslamHouseLang(appLanguage);

  const [sourceTab, setSourceTab] = useState<QuranPdfCategoryTab>("quranenc");
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [langFilterQuranEnc, setLangFilterQuranEnc] = useState<string>(() =>
    appLanguage === "en" ? "all" : appLanguage
  );
  const [hinglishOverrides, setHinglishOverrides] = useState<
    Record<string, { title?: string; description?: string }>
  >({});
  const [loadingHinglishKeys, setLoadingHinglishKeys] = useState<Record<string, boolean>>({});

  // QuranEnc inline PDF preview state
  const [previewQuranEncPdf, setPreviewQuranEncPdf] = useState<{
    key: string;
    url: string;
    title: string;
  } | null>(null);

  // IslamHouse paginated PDFs state
  const [ihBooks, setIhBooks] = useState<IslamHouseItem[]>([]);
  const [ihPage, setIhPage] = useState(1);
  const [ihTotalPages, setIhTotalPages] = useState(1);
  const [ihTotalItems, setIhTotalItems] = useState(0);
  const [loadingIh, setLoadingIh] = useState(false);
  const [loadingMoreIh, setLoadingMoreIh] = useState(false);
  const [jumpPageInput, setJumpPageInput] = useState("");

  // Expanded IslamHouse attachments + inline preview
  const [expandedDetails, setExpandedDetails] = useState<Record<string, IslamHouseItem>>({});
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [activeInlinePreviewUrl, setActiveInlinePreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (quranEditions.length === 0) {
      fetchQuranEncEditions()
        .then((list) => {
          if (list.length > 0) setQuranEditions(list);
        })
        .catch(() => {});
    }
  }, [quranEditions.length, setQuranEditions]);

  useEffect(() => {
    setLangFilterQuranEnc(appLanguage === "en" ? "all" : appLanguage);
  }, [appLanguage]);

  useEffect(() => {
    if (sourceTab === "quranenc") return;
    const catInfo = CATEGORY_MAP[sourceTab];
    let cancelled = false;
    setLoadingIh(true);
    setOpenKey(null);
    setActiveInlinePreviewUrl(null);

    fetchIslamHouseCategoryItems(catInfo.id, language, ihPage, 30, "books")
      .then((res) => {
        if (!cancelled) {
          setIhBooks(res.data);
          setIhTotalPages(res.totalPages);
          setIhTotalItems(res.totalItems);
        }
      })
      .finally(() => !cancelled && setLoadingIh(false));

    return () => {
      cancelled = true;
    };
  }, [sourceTab, language, ihPage]);

  useEffect(() => {
    if (
      sourceTab === "quranenc" ||
      ISLAMHOUSE_SUPPORTED_LANGS.has(appLanguage) ||
      ihBooks.length === 0
    ) {
      return;
    }
    let cancelled = false;
    (async () => {
      for (const book of ihBooks) {
        if (cancelled) return;
        const hKey = `${appLanguage}-qpdf-${book.id}`;
        if (hinglishOverrides[hKey]) continue;
        const [tH, dH] = await Promise.all([
          translateTextToLanguage(book.title, appLanguage, "en"),
          book.description
            ? translateTextToLanguage(book.description, appLanguage, "en")
            : Promise.resolve(""),
        ]);
        if (!cancelled) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [hKey]: { title: tH || undefined, description: dH || undefined },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sourceTab, appLanguage, ihBooks]);

  const handleAppendNextPage = async () => {
    if (sourceTab === "quranenc" || ihPage >= ihTotalPages || loadingMoreIh) return;
    const catInfo = CATEGORY_MAP[sourceTab];
    const nextPage = ihPage + 1;
    setLoadingMoreIh(true);
    try {
      const res = await fetchIslamHouseCategoryItems(catInfo.id, language, nextPage, 30, "books");
      setIhBooks((prev) => {
        const merged = [...prev, ...res.data];
        return Array.from(new Map(merged.map((b) => [b.id, b])).values());
      });
      setIhPage(nextPage);
      setIhTotalPages(res.totalPages);
      setIhTotalItems(res.totalItems);
    } finally {
      setLoadingMoreIh(false);
    }
  };

  const handleToggleIhBook = async (book: IslamHouseItem) => {
    const key = `${language}-${book.id}`;
    if (openKey === key) {
      setOpenKey(null);
      setActiveInlinePreviewUrl(null);
      return;
    }
    setOpenKey(key);
    setActiveInlinePreviewUrl(null);

    if (!expandedDetails[key] || language === "hinglish") {
      setLoadingKey(key);
      try {
        const reqLang = language === "hinglish" ? "hinglish" : book.source_language || language;
        const detail = await fetchIslamHouseItemDetails(book.id, reqLang);
        if (detail) {
          setExpandedDetails((prev) => ({ ...prev, [key]: detail }));
          const firstPdf = detail.attachments?.find(isPdfAtt);
          if (firstPdf) {
            setActiveInlinePreviewUrl(firstPdf.url);
          }
        }
      } finally {
        setLoadingKey(null);
      }
    } else {
      const firstPdf = expandedDetails[key]?.attachments?.find(isPdfAtt);
      if (firstPdf) {
        setActiveInlinePreviewUrl(firstPdf.url);
      }
    }
  };

  const handleToggleHinglish = async (
    key: string,
    buildTranslation: () => Promise<{ title?: string; description?: string }>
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

  const handleBackToSurahs = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("surahs");
    setMobileTab("surahs");
  };

  const handleToggleSaveQuranEnc = (ed: (typeof quranEditions)[number]) => {
    const saveId = `quran-pdf-qenc-${ed.key}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const attachments: IslamHouseAttachment[] = [];
    if (ed.pdf_url) {
      attachments.push({
        order: 0,
        size: formatBytesToMb(ed.pdf_size) || "PDF",
        extension_type: "PDF",
        description: `${ed.title} (Full Edition)`,
        url: ed.pdf_url,
      });
    }
    if (ed.pdf_mobile_url) {
      attachments.push({
        order: 1,
        size: formatBytesToMb(ed.pdf_mobile_size) || "Mobile PDF",
        extension_type: "PDF",
        description: `${ed.title} (Mobile Edition)`,
        url: ed.pdf_mobile_url,
      });
    }
    if (ed.pdf_pure_url) {
      attachments.push({
        order: 2,
        size: formatBytesToMb(ed.pdf_pure_size) || "Text PDF",
        extension_type: "PDF",
        description: `${ed.title} (Clean Text PDF)`,
        url: ed.pdf_pure_url,
      });
    }
    saveItem({
      id: saveId,
      kind: "library",
      sourceLabel: `Qur'an PDF · QuranEnc (${ed.language_iso_code.toUpperCase()})`,
      title: ed.title,
      subtitle: `114-Surah Complete Mushaf PDF (${ed.language_iso_code.toUpperCase()})`,
      bodyText: ed.description || `Complete 114-Surah Qur'an translation & Tafsir PDF edition.`,
      navPayload: {
        tab: "quran-pdfs",
        attachments,
      },
    });
  };

  const handleToggleSaveIhBook = async (book: IslamHouseItem) => {
    const saveId = `quran-pdf-ih-${book.id}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const key = `${language}-${book.id}`;
    const full =
      expandedDetails[key] ||
      (await fetchIslamHouseItemDetails(book.id, book.source_language || language)) ||
      book;
    const author = full.prepared_by?.find((p) => p.title)?.title || "IslamHouse";
    saveItem({
      id: saveId,
      kind: "library",
      sourceLabel: `Qur'an PDF · IslamHouse (${language.toUpperCase()})`,
      title: full.title,
      subtitle: author,
      bodyText: full.full_description || full.description,
      navPayload: {
        tab: "quran-pdfs",
        itemId: full.id,
        language,
        attachments: full.attachments,
      },
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const quranPdfEditions = quranEditions.filter(
    (ed) => ed.pdf_url || ed.pdf_pure_url || ed.pdf_mobile_url
  );
  const availableQuranEncLangs = Array.from(
    new Set(quranPdfEditions.map((ed) => ed.language_iso_code.toLowerCase()))
  ).sort();

  const filteredQuranEnc = quranPdfEditions.filter((ed) => {
    if (langFilterQuranEnc !== "all") {
      const iso = ed.language_iso_code.toLowerCase();
      if (langFilterQuranEnc === "hinglish") {
        if (iso !== "hi") return false;
      } else if (iso !== langFilterQuranEnc) {
        return false;
      }
    }
    if (!normalizedQuery) return true;
    return (
      ed.title.toLowerCase().includes(normalizedQuery) ||
      ed.language_iso_code.toLowerCase().includes(normalizedQuery) ||
      (ed.description || "").toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredIhBooks = normalizedQuery
    ? ihBooks.filter(
        (b) =>
          b.title.toLowerCase().includes(normalizedQuery) ||
          (b.description || "").toLowerCase().includes(normalizedQuery)
      )
    : ihBooks;

  const activeQuranPdfLangLabel =
    sourceTab === "quranenc"
      ? langFilterQuranEnc === "all"
        ? `All Languages (${availableQuranEncLangs.length})`
        : langFilterQuranEnc === "hinglish"
        ? "Hinglish (Roman Hindi)"
        : langFilterQuranEnc.toUpperCase()
      : APP_TRANSLATION_LANGUAGES.find((l) => l.code === appLanguage)?.label ||
        appLanguage.toUpperCase();

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background pb-60 md:pb-48">
      <div className="max-w-4xl mx-auto px-6 md:px-10 pt-8 md:pt-12">
        {/* Clean Editorial Header */}
        <div className="pb-6 border-b border-stone-200/80">
          <div className="flex flex-wrap items-center gap-4 mb-5">
            <a
              href="/surahs"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleBackToSurahs();
                }
              }}
              className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 hover:text-brand-accent transition-colors"
            >
              <ArrowLeft size={15} />
              <span>Back to All 114 Surahs</span>
            </a>
          </div>

          <p className="font-amiri text-2xl text-brand-accent mb-1">مكتبة مصاحف القرآن</p>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tracking-tight">
                Complete Qur&apos;an &amp; Surah PDFs
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                Read full 114-Surah Mushafs, translations, Tafsir, and Qur&apos;an Sciences PDFs directly inside this page or save offline.
              </p>
            </div>
            <span className="text-xs font-mono text-stone-400 tabular-nums shrink-0">
              {sourceTab === "quranenc"
                ? `${filteredQuranEnc.length} Mushaf PDFs`
                : `${ihTotalItems || filteredIhBooks.length} Editions`}
            </span>
          </div>

          {/* Source Category Tabs */}
          <div className="mt-6 flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-stone-200/70">
            {(
              [
                { id: "quranenc", label: `QuranEnc Mushafs (${quranPdfEditions.length})` },
                { id: "translations", label: "Translations PDF" },
                { id: "tafsir", label: "Tafsir & Commentary" },
                { id: "sciences", label: "Qur'an Sciences" },
                { id: "noble", label: "Noble Qur'an Books" },
              ] as const
            ).map((tab) => {
              const active = sourceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSourceTab(tab.id);
                    setIhPage(1);
                    setSearchQuery("");
                  }}
                  className={`pb-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? "border-brand-accent text-stone-900 font-semibold"
                      : "border-transparent text-stone-400 hover:text-stone-800"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Language Filter Row */}
          <div className="mt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="relative flex-1 group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
              <Search
                size={16}
                className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Qur'an PDFs by language, translator, Tafsir, or title..."
                className="w-full pl-7 pr-2 py-2 bg-transparent border-none outline-none text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                aria-label="Select Qur'an PDF language"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-brand-accent border-b border-stone-200 pb-0.5 transition-colors max-w-[165px]"
              >
                <Globe size={13} className="text-brand-accent shrink-0" />
                <span className="truncate">{activeQuranPdfLangLabel}</span>
                <ChevronDown
                  size={12}
                  className={`shrink-0 transition-transform duration-200 ${langMenuOpen ? "rotate-180" : ""}`}
                />
              </button>

              {langMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setLangMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 top-full mt-1.5 z-50 w-56 max-w-[calc(100vw-2.5rem)] max-h-[60vh] overflow-y-auto bg-brand-background rounded-xl shadow-xl border border-stone-200/90 py-1 px-1 divide-y divide-stone-200/50">
                    {sourceTab === "quranenc" ? (
                      [
                        { code: "all", label: `All Languages (${availableQuranEncLangs.length})` },
                        { code: "hinglish", label: "Hinglish (Roman Hindi)" },
                        ...availableQuranEncLangs.map((code) => ({
                          code,
                          label: code.toUpperCase(),
                        })),
                      ].map((opt) => {
                        const selected = opt.code === langFilterQuranEnc;
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            onClick={() => {
                              setLangFilterQuranEnc(opt.code);
                              if (opt.code !== "all") {
                                setAppLanguage(opt.code);
                              }
                              setLangMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs rounded-lg transition-colors text-left ${
                              selected
                                ? "bg-brand-accent/[0.08] font-semibold text-stone-900"
                                : "text-stone-700 hover:bg-stone-900/[0.04]"
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {selected && <Check size={14} className="text-brand-accent shrink-0" />}
                          </button>
                        );
                      })
                    ) : (
                      APP_TRANSLATION_LANGUAGES.map((l) => {
                        const selected = l.code === appLanguage;
                        return (
                          <button
                            key={l.code}
                            type="button"
                            onClick={() => {
                              setAppLanguage(l.code);
                              setIhPage(1);
                              setLangMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs rounded-lg transition-colors text-left ${
                              selected
                                ? "bg-brand-accent/[0.08] font-semibold text-stone-900"
                                : "text-stone-700 hover:bg-stone-900/[0.04]"
                            }`}
                          >
                            <span className="truncate">{l.label}</span>
                            {selected && <Check size={14} className="text-brand-accent shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* CONTENT BODY */}
        {sourceTab === "quranenc" ? (
          filteredQuranEnc.length === 0 ? (
            <p className="py-16 text-center text-sm text-stone-500">
              No QuranEnc PDF editions match your search.
            </p>
          ) : (
            <div className="divide-y divide-stone-200/70">
              {filteredQuranEnc.map((ed) => {
                const primaryPdfUrl = ed.pdf_url || ed.pdf_mobile_url || ed.pdf_pure_url || "";
                const isPreviewing = previewQuranEncPdf?.key === ed.key;
                const saved = isItemSaved(`quran-pdf-qenc-${ed.key}`);
                const hKey = `qenc-${ed.key}`;
                const hOver = hinglishOverrides[hKey];
                const hTranslating = Boolean(loadingHinglishKeys[hKey]);
                return (
                  <article key={ed.key} className="py-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        {ed.pdf_cover && (
                          <img
                            src={ed.pdf_cover}
                            alt={`${ed.title} cover`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = APP_IMAGES.manuscript;
                            }}
                            className="w-14 h-20 object-cover rounded-lg shadow-sm bg-stone-100 shrink-0"
                          />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
                              {ed.language_iso_code.toUpperCase()} · Complete 114 Surahs
                            </span>
                          </div>
                          <h2 className="font-playfair text-lg md:text-xl font-bold text-stone-900">
                            {hOver?.title || ed.title}
                          </h2>
                          {(hOver?.description || ed.description) && (
                            <p className="text-xs text-stone-500 line-clamp-2 max-w-2xl">
                              {hOver?.description || ed.description}
                            </p>
                          )}

                          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleHinglish(hKey, async () => {
                                  const srcLang: "en" | "ur" | "ar" =
                                    ed.language_iso_code.toLowerCase() === "ar"
                                      ? "ar"
                                      : ed.language_iso_code.toLowerCase() === "ur"
                                      ? "ur"
                                      : "en";
                                  const [tH, dH] = await Promise.all([
                                    translateTextToHinglish(ed.title, srcLang),
                                    ed.description
                                      ? translateTextToHinglish(ed.description, srcLang)
                                      : Promise.resolve(""),
                                  ]);
                                  return { title: tH || undefined, description: dH || undefined };
                                })
                              }
                              className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                                hOver ? "text-brand-accent" : "text-stone-500 hover:text-brand-accent"
                              }`}
                            >
                              {hTranslating ? (
                                <Loader2 size={12} className="animate-spin text-brand-accent" />
                              ) : (
                                <Languages size={12} />
                              )}
                              <span>{hOver ? "Original" : "Hinglish"}</span>
                            </button>
                            {primaryPdfUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewQuranEncPdf(
                                    isPreviewing
                                      ? null
                                      : {
                                          key: ed.key,
                                          url: primaryPdfUrl,
                                          title: ed.title,
                                        }
                                  )
                                }
                                className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                              >
                                <FileText size={14} />
                                <span>{isPreviewing ? "Hide PDF Preview" : "Preview Inside Page"}</span>
                              </button>
                            )}
                            {ed.pdf_url && (
                              <a
                                href={ed.pdf_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-stone-700 hover:text-brand-accent transition-colors"
                              >
                                <Download size={13} className="text-brand-accent" />
                                <span>
                                  Full PDF{ed.pdf_size ? ` (${formatBytesToMb(ed.pdf_size)})` : ""}
                                </span>
                              </a>
                            )}
                            {ed.pdf_mobile_url && (
                              <a
                                href={ed.pdf_mobile_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-stone-600 hover:text-brand-accent transition-colors"
                              >
                                <FileText size={13} />
                                <span>
                                  Mobile PDF
                                  {ed.pdf_mobile_size ? ` (${formatBytesToMb(ed.pdf_mobile_size)})` : ""}
                                </span>
                              </a>
                            )}
                            {ed.pdf_pure_url && (
                              <a
                                href={ed.pdf_pure_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-stone-600 hover:text-brand-accent transition-colors"
                              >
                                <FileText size={13} />
                                <span>
                                  Clean Text PDF
                                  {ed.pdf_pure_size ? ` (${formatBytesToMb(ed.pdf_pure_size)})` : ""}
                                </span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSaveQuranEnc(ed)}
                        aria-label={saved ? "Remove saved Qur'an PDF" : "Save Qur'an PDF"}
                        className={`p-1.5 transition-colors shrink-0 self-start ${
                          saved ? "text-red-500" : "text-stone-400 hover:text-brand-accent"
                        }`}
                      >
                        <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
                      </button>
                    </div>

                    {isPreviewing && previewQuranEncPdf && (
                      <div className="pt-3 border-t border-stone-200/70 space-y-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="font-mono uppercase tracking-wider text-stone-400">
                            Preview Edition:
                          </span>
                          {ed.pdf_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewQuranEncPdf({
                                  key: ed.key,
                                  url: ed.pdf_url!,
                                  title: `${ed.title} (Full)`,
                                })
                              }
                              className={`font-medium ${
                                previewQuranEncPdf.url === ed.pdf_url
                                  ? "text-brand-accent underline underline-offset-4"
                                  : "text-stone-600 hover:text-stone-900"
                              }`}
                            >
                              Full PDF
                            </button>
                          )}
                          {ed.pdf_mobile_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewQuranEncPdf({
                                  key: ed.key,
                                  url: ed.pdf_mobile_url!,
                                  title: `${ed.title} (Mobile)`,
                                })
                              }
                              className={`font-medium ${
                                previewQuranEncPdf.url === ed.pdf_mobile_url
                                  ? "text-brand-accent underline underline-offset-4"
                                  : "text-stone-600 hover:text-stone-900"
                              }`}
                            >
                              Mobile PDF
                            </button>
                          )}
                          {ed.pdf_pure_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewQuranEncPdf({
                                  key: ed.key,
                                  url: ed.pdf_pure_url!,
                                  title: `${ed.title} (Clean Text)`,
                                })
                              }
                              className={`font-medium ${
                                previewQuranEncPdf.url === ed.pdf_pure_url
                                  ? "text-brand-accent underline underline-offset-4"
                                  : "text-stone-600 hover:text-stone-900"
                              }`}
                            >
                              Clean Text PDF
                            </button>
                          )}
                        </div>
                        <InPagePdfViewer
                          url={previewQuranEncPdf.url}
                          title={previewQuranEncPdf.title}
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )
        ) : loadingIh ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={28} className="animate-spin text-brand-accent" />
            <p className="text-sm text-stone-500">Loading Qur&apos;an PDFs...</p>
          </div>
        ) : filteredIhBooks.length === 0 ? (
          <p className="py-16 text-center text-sm text-stone-500">
            No Qur&apos;an PDFs found for this language or search.
          </p>
        ) : (
          <>
            <div className="divide-y divide-stone-200/70">
              {filteredIhBooks.map((book) => {
                const key = `${language}-${book.id}`;
                const hKey = `${appLanguage}-qpdf-${book.id}`;
                const isOpen = openKey === key;
                const detail = expandedDetails[key];
                const isLoadingThis = loadingKey === key;
                const saved = isItemSaved(`quran-pdf-ih-${book.id}`);
                const hOver = hinglishOverrides[hKey] || hinglishOverrides[key];
                const hTranslating = Boolean(loadingHinglishKeys[hKey] || loadingHinglishKeys[key]);

                return (
                  <article key={book.id} className="py-6 space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => handleToggleIhBook(book)}
                        className="flex-1 text-left flex items-start gap-4 group min-w-0"
                      >
                        {book.image && (
                          <img
                            src={book.image}
                            alt={book.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-14 h-20 object-cover rounded-lg shadow-sm bg-stone-100 shrink-0"
                          />
                        )}
                        <div className="space-y-1 min-w-0 flex-1">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                            {book.source_language.toUpperCase()} · {CATEGORY_MAP[sourceTab].label} ·{" "}
                            {book.num_attachments || 1} file
                            {(book.num_attachments || 1) !== 1 ? "s" : ""}
                          </p>
                          <h2 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                            {hOver?.title || book.title}
                          </h2>
                          {(hOver?.description || book.description) && (
                            <p className="text-sm text-stone-600 line-clamp-2 max-w-3xl">
                              {hOver?.description || book.description}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent shrink-0 pt-1">
                          <FileText size={15} />
                          <span className="hidden sm:inline">
                            {isOpen ? "Hide Files" : "Preview / PDF"}
                          </span>
                          {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        </span>
                      </button>

                      {language !== "hinglish" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleHinglish(key, async () => {
                              const srcLang: "en" | "ur" | "ar" =
                                language === "ar" ? "ar" : language === "ur" ? "ur" : "en";
                              const [tH, dH] = await Promise.all([
                                translateTextToHinglish(book.title, srcLang),
                                book.description
                                  ? translateTextToHinglish(book.description, srcLang)
                                  : Promise.resolve(""),
                              ]);
                              return { title: tH || undefined, description: dH || undefined };
                            })
                          }
                          aria-label="Translate PDF book info to Hinglish"
                          className={`p-1.5 transition-colors shrink-0 ${
                            hOver ? "text-brand-accent" : "text-stone-400 hover:text-brand-accent"
                          }`}
                        >
                          {hTranslating ? (
                            <Loader2 size={14} className="animate-spin text-brand-accent" />
                          ) : (
                            <Languages size={14} />
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleSaveIhBook(book)}
                        aria-label={saved ? "Remove saved PDF" : "Save PDF"}
                        className={`p-1.5 transition-colors shrink-0 ${
                          saved ? "text-red-500" : "text-stone-400 hover:text-brand-accent"
                        }`}
                      >
                        <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
                      </button>
                    </div>

                    {isOpen && (
                      <div className="pt-3 border-t border-stone-200/60 pl-3 border-l-2 border-brand-accent/40 space-y-4">
                        {isLoadingThis ? (
                          <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                            <Loader2 size={14} className="animate-spin text-brand-accent" />
                            <span>Loading all PDF, MP3 &amp; MP4 attachments...</span>
                          </div>
                        ) : detail?.attachments && detail.attachments.length > 0 ? (
                          <div className="divide-y divide-stone-200/50">
                            {detail.attachments.map((att, idx) => {
                              const pdf = isPdfAtt(att);
                              const audio = isAudioAtt(att);
                              const video = isVideoAtt(att);
                              const previewing = activeInlinePreviewUrl === att.url;

                              return (
                                <div key={idx} className="py-3 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                                    <span className="font-medium text-stone-800 truncate min-w-0 flex-1">
                                      {att.description || book.title}
                                    </span>
                                    <div className="flex items-center gap-4 shrink-0">
                                      {pdf && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setActiveInlinePreviewUrl(previewing ? null : att.url)
                                          }
                                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                                        >
                                          <FileText size={13} />
                                          <span>{previewing ? "Hide Pages" : "Preview Pages"}</span>
                                        </button>
                                      )}
                                      {audio && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-brand-accent">
                                          <Headphones size={12} /> MP3
                                        </span>
                                      )}
                                      {video && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-brand-accent">
                                          <Film size={12} /> MP4
                                        </span>
                                      )}
                                      <a
                                        href={att.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 font-mono text-xs text-brand-accent hover:text-stone-900"
                                      >
                                        <span>
                                          {att.extension_type} · {att.size}
                                        </span>
                                        <Download size={14} />
                                      </a>
                                    </div>
                                  </div>

                                  {audio && (
                                    <audio
                                      controls
                                      preload="none"
                                      src={att.url}
                                      className="w-full h-9"
                                    />
                                  )}

                                  {video && (
                                    <video
                                      controls
                                      playsInline
                                      preload="metadata"
                                      src={att.url}
                                      className="w-full max-w-2xl aspect-video rounded-xl bg-black"
                                    />
                                  )}

                                  {pdf && previewing && (
                                    <InPagePdfViewer
                                      url={att.url}
                                      title={att.description || book.title}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-stone-500 py-2">
                            No files found for this entry.
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {ihTotalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-4 pt-8 border-t border-stone-200/70">
                <div className="flex items-center gap-5 text-xs font-medium">
                  <button
                    type="button"
                    disabled={ihPage <= 1}
                    onClick={() => setIhPage((p) => Math.max(1, p - 1))}
                    className="text-stone-700 hover:text-brand-accent disabled:opacity-35"
                  >
                    ← Prev Page
                  </button>
                  <span className="font-mono text-stone-500 tabular-nums">
                    {ihPage} / {ihTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={ihPage >= ihTotalPages}
                    onClick={() => setIhPage((p) => p + 1)}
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
                      if (!Number.isNaN(num) && num >= 1 && num <= ihTotalPages) {
                        setIhPage(num);
                        setJumpPageInput("");
                      }
                    }}
                    className="flex items-center gap-2 text-xs"
                  >
                    <input
                      type="number"
                      min={1}
                      max={ihTotalPages}
                      placeholder={`Go to 1-${ihTotalPages}`}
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

                  {ihPage < ihTotalPages && (
                    <button
                      type="button"
                      onClick={handleAppendNextPage}
                      disabled={loadingMoreIh}
                      className="text-brand-accent hover:text-stone-900 border-b border-brand-accent/40 pb-0.5 font-medium text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      {loadingMoreIh && <Loader2 size={13} className="animate-spin" />}
                      <span>{loadingMoreIh ? "Loading..." : "Append +30"}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
