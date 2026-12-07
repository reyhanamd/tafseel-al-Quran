"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  Search,
} from "lucide-react";
import { motion } from "motion/react";
import { useAppStore } from "@/stores/useAppStore";
import { useHadithStore } from "@/stores/useHadithStore";
import {
  fetchSurahsList,
  fetchSurahAyahs,
  fetchQuranEncEditions,
  fetchIslamHouseCategoryItems,
  fetchIslamHouseItemDetails,
} from "@/lib/api";
import { getSurahHref } from "@/lib/routes";
import { IslamHouseItem, Surah } from "@/lib/types";

type DirectoryTab = "All" | "Meccan" | "Medinan" | "PDFs";

function formatBytesToMb(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const SurahDirectoryView = () => {
  const {
    surahsList,
    setSurahsList,
    setActiveSurah,
    setActiveAyahs,
    setIsLoading,
    setDesktopTab,
    setMobileTab,
    quranTranslationKey,
    quranEditions,
    setQuranEditions,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });
  const [activeTab, setActiveTab] = useState<DirectoryTab>("All");
  const [ihQuranBooks, setIhQuranBooks] = useState<IslamHouseItem[]>([]);
  const [loadingIhBooks, setLoadingIhBooks] = useState(false);
  const [openIhId, setOpenIhId] = useState<number | null>(null);
  const [ihDetailsCache, setIhDetailsCache] = useState<Record<number, IslamHouseItem>>({});
  const [loadingIhDetailId, setLoadingIhDetailId] = useState<number | null>(null);

  useEffect(() => {
    if (surahsList.length === 0) {
      fetchSurahsList().then(setSurahsList).catch(() => {});
    }
    if (quranEditions.length === 0) {
      fetchQuranEncEditions()
        .then((list) => {
          if (list.length > 0) setQuranEditions(list);
        })
        .catch(() => {});
    }
  }, [surahsList.length, setSurahsList, quranEditions.length, setQuranEditions]);

  useEffect(() => {
    setLoadingIhBooks(true);
    Promise.all([
      fetchIslamHouseCategoryItems(24767, "en", 1, 20, "books"),
      fetchIslamHouseCategoryItems(86219, "en", 1, 10, "books"),
      fetchIslamHouseCategoryItems(86219, "ur", 1, 10, "books"),
    ])
      .then(([transEn, quranEn, quranUr]) => {
        const merged = [...transEn.data, ...quranEn.data, ...quranUr.data];
        const unique = Array.from(new Map(merged.map((b) => [b.id, b])).values());
        setIhQuranBooks(unique);
      })
      .finally(() => setLoadingIhBooks(false));
  }, []);

  const handleSelectSurah = async (surah: Surah) => {
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("surahs");
    setMobileTab("surahs");
    setActiveSurah(surah);
    setIsLoading(true);
    try {
      const ayahs = await fetchSurahAyahs(surah.number, quranTranslationKey);
      setActiveAyahs(ayahs);
    } catch (error) {
      console.error("Failed to fetch ayahs", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleIhBook = async (book: IslamHouseItem) => {
    if (openIhId === book.id) {
      setOpenIhId(null);
      return;
    }
    setOpenIhId(book.id);
    if (!ihDetailsCache[book.id]) {
      setLoadingIhDetailId(book.id);
      try {
        const lang = book.source_language || book.translated_language || "en";
        const detail = await fetchIslamHouseItemDetails(book.id, lang);
        if (detail) {
          setIhDetailsCache((prev) => ({ ...prev, [book.id]: detail }));
        }
      } finally {
        setLoadingIhDetailId(null);
      }
    }
  };

  const handleBackHome = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("discover");
    setMobileTab("discover");
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSurahs = surahsList.filter((surah) => {
    if (activeTab === "PDFs") return false;
    const matchesFilter =
      activeTab === "All" ||
      surah.revelationType.toLowerCase() === activeTab.toLowerCase();

    if (!matchesFilter) return false;
    if (!normalizedQuery) return true;

    return (
      surah.englishName.toLowerCase().includes(normalizedQuery) ||
      surah.englishNameTranslation.toLowerCase().includes(normalizedQuery) ||
      surah.name.includes(searchQuery.trim()) ||
      surah.number.toString() === normalizedQuery
    );
  });

  const quranPdfEditions = quranEditions.filter((ed) => ed.pdf_url || ed.pdf_pure_url);
  const filteredQuranPdfs = normalizedQuery
    ? quranPdfEditions.filter(
        (ed) =>
          ed.title.toLowerCase().includes(normalizedQuery) ||
          ed.language_iso_code.toLowerCase().includes(normalizedQuery)
      )
    : quranPdfEditions;

  const filteredIhQuranBooks = normalizedQuery
    ? ihQuranBooks.filter((b) => b.title.toLowerCase().includes(normalizedQuery))
    : ihQuranBooks;

  const renderPdfSection = () => (
    <section className="mt-10 pt-8 border-t border-stone-200/80 space-y-8">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent">
          Complete Qur&apos;an &amp; Surah PDFs
        </p>
        <h2 className="font-playfair text-2xl font-bold text-stone-900 mt-1">
          Download Full Qur&apos;an &amp; Surah PDF Editions
        </h2>
        <p className="text-xs sm:text-sm text-stone-500 mt-1">
          Complete 114-Surah Mushaf translations and individual Surah studies in PDF from QuranEnc and IslamHouse.
        </p>
      </div>

      {/* IslamHouse Surah & Noble Qur'an PDFs */}
      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-400 pb-2 border-b border-stone-200/70">
          Qur&apos;an &amp; Surah PDF Books ({filteredIhQuranBooks.length})
        </p>
        {loadingIhBooks ? (
          <div className="flex items-center gap-2 py-6 text-xs text-stone-500">
            <Loader2 size={15} className="animate-spin text-brand-accent" />
            <span>Loading Qur&apos;an PDF books...</span>
          </div>
        ) : (
          <div className="divide-y divide-stone-200/70">
            {filteredIhQuranBooks.map((book) => {
              const isOpen = openIhId === book.id;
              const detail = ihDetailsCache[book.id];
              const isLoadingThis = loadingIhDetailId === book.id;
              return (
                <div key={book.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => handleToggleIhBook(book)}
                    className="w-full text-left flex items-start justify-between gap-4 group"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-brand-accent">
                        {book.source_language.toUpperCase()} · Qur&apos;an PDF
                      </p>
                      <h3 className="font-playfair text-base md:text-lg font-semibold text-stone-900 group-hover:text-brand-accent transition-colors">
                        {book.title}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent shrink-0 pt-1">
                      <FileText size={14} />
                      <span>{isOpen ? "Hide PDF" : "Get PDF"}</span>
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-3 pl-3 border-l-2 border-brand-accent/40">
                      {isLoadingThis ? (
                        <div className="flex items-center gap-2 text-xs text-stone-500 py-2">
                          <Loader2 size={14} className="animate-spin text-brand-accent" />
                          <span>Fetching PDF download links...</span>
                        </div>
                      ) : detail?.attachments && detail.attachments.length > 0 ? (
                        <div className="divide-y divide-stone-200/50">
                          {detail.attachments.map((att, idx) => (
                            <a
                              key={idx}
                              href={att.url}
                              target="_blank"
                              rel="noreferrer"
                              className="py-2 flex items-center justify-between gap-4 text-xs hover:text-brand-accent transition-colors"
                            >
                              <span className="font-medium text-stone-800 truncate">
                                {att.description || book.title}
                              </span>
                              <span className="inline-flex items-center gap-1.5 font-mono text-brand-accent shrink-0">
                                <span>
                                  {att.extension_type} · {att.size}
                                </span>
                                <Download size={13} />
                              </span>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-stone-500 py-2">No PDF files found.</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* QuranEnc Complete 114-Surah Translation PDFs */}
      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-400 pb-2 border-b border-stone-200/70">
          QuranEnc Complete 114-Surah PDF Editions ({filteredQuranPdfs.length})
        </p>
        <div className="divide-y divide-stone-200/70">
          {filteredQuranPdfs.map((ed) => (
            <div
              key={ed.key}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-baseline gap-3 min-w-0">
                <span className="font-mono text-xs font-semibold text-brand-accent uppercase w-8 shrink-0">
                  {ed.language_iso_code}
                </span>
                <span className="font-playfair text-base font-semibold text-stone-900">
                  {ed.title}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0 sm:pl-4">
                {ed.pdf_url && (
                  <a
                    href={ed.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-stone-900 transition-colors"
                  >
                    <Download size={13} />
                    <span>
                      Full PDF{ed.pdf_size ? ` (${formatBytesToMb(ed.pdf_size)})` : ""}
                    </span>
                  </a>
                )}
                {ed.pdf_pure_url && (
                  <a
                    href={ed.pdf_pure_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-brand-accent transition-colors"
                  >
                    <FileText size={13} />
                    <span>Clean Text PDF</span>
                  </a>
                )}
                {ed.pdf_mobile_url && (
                  <a
                    href={ed.pdf_mobile_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-brand-accent transition-colors"
                  >
                    <FileText size={13} />
                    <span>Mobile PDF</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background pb-60 md:pb-48">
      <div className="max-w-4xl mx-auto px-6 md:px-10 pt-8 md:pt-12">
        {/* Clean Editorial Header */}
        <div className="pb-6 border-b border-stone-200/80">
          <button
            type="button"
            onClick={handleBackHome}
            className="inline-flex items-center gap-2 text-xs font-medium text-stone-500 hover:text-brand-accent transition-colors mb-5"
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          <p className="font-amiri text-2xl text-brand-accent mb-1">القرآن الكريم</p>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tracking-tight">
                {activeTab === "PDFs"
                  ? "Complete Qur'an & Surah PDFs"
                  : "Select a Surah to Read"}
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                {activeTab === "PDFs"
                  ? "Download full 114-Surah PDFs and individual Surah editions across multiple languages."
                  : "Browse all 114 Surahs with Uthmani script, verse-by-verse audio, and Tafsir footnotes."}
              </p>
            </div>
            <span className="text-xs font-mono text-stone-400 tabular-nums shrink-0">
              {activeTab === "PDFs"
                ? `${filteredQuranPdfs.length + filteredIhQuranBooks.length} PDFs`
                : `${filteredSurahs.length} of ${surahsList.length || 114} Surahs`}
            </span>
          </div>

          {/* Search & Underline Filter Controls */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="relative flex-1 group border-b border-stone-200 focus-within:border-brand-accent transition-colors">
              <Search
                size={16}
                className="absolute left-0 top-1/2 -translate-y-1/2 text-stone-400 group-focus-within:text-brand-accent transition-colors"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === "PDFs"
                    ? "Search Qur'an or Surah PDF editions..."
                    : "Search Surah by name, meaning, Arabic, or number (e.g. 36, Kahf)..."
                }
                className="w-full pl-7 pr-2 py-2.5 bg-transparent border-none outline-none text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>

            <div className="flex items-center gap-5 border-b border-stone-200 sm:border-b-0 shrink-0">
              {(
                [
                  { id: "All", label: "All (114)" },
                  { id: "Meccan", label: "Makki" },
                  { id: "Medinan", label: "Madani" },
                  { id: "PDFs", label: "PDFs" },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-2.5 text-xs font-medium border-b-2 transition-colors ${
                      isActive
                        ? "border-brand-accent text-stone-900"
                        : "border-transparent text-stone-400 hover:text-stone-700"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hairline-Divided 114 Surahs List + End-of-Surahs PDF Section */}
        {activeTab === "PDFs" ? (
          renderPdfSection()
        ) : surahsList.length === 0 ? (
          <div className="py-16 text-center text-sm text-stone-500">
            Loading all 114 Surahs...
          </div>
        ) : filteredSurahs.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="font-playfair text-lg text-stone-800">No matching Surahs found</p>
            <p className="text-xs text-stone-500">
              Try searching a Surah number (1–114) or clear your filter.
            </p>
          </div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="divide-y divide-stone-200/70"
            >
              {filteredSurahs.map((surah) => (
                <a
                  key={surah.number}
                  href={getSurahHref(surah.number)}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      handleSelectSurah(surah);
                    }
                  }}
                  className="w-full py-4 px-2 -mx-2 rounded-lg flex items-center justify-between gap-4 text-left group hover:bg-stone-900/[0.025] transition-colors"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono text-xs text-stone-400 group-hover:text-brand-accent tabular-nums w-8 shrink-0 transition-colors">
                      {String(surah.number).padStart(3, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="font-playfair text-lg font-semibold text-stone-900 group-hover:text-brand-accent transition-colors">
                          {surah.englishName}
                        </span>
                        <span className="text-xs text-stone-500">
                          {surah.englishNameTranslation}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-stone-400 uppercase tracking-wider mt-0.5">
                        {surah.revelationType === "Meccan" ? "Makki" : "Madani"} ·{" "}
                        {surah.numberOfAyahs} Verses
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-amiri text-2xl text-brand-accent leading-none">
                      {surah.name}
                    </span>
                    <ArrowRight
                      size={16}
                      className="text-stone-400 group-hover:text-brand-accent group-hover:translate-x-0.5 transition-all"
                    />
                  </div>
                </a>
              ))}
            </motion.div>

            {/* Also show Qur'an & Surah PDFs at the end of the Surah list */}
            {renderPdfSection()}
          </>
        )}
      </div>
    </div>
  );
};

