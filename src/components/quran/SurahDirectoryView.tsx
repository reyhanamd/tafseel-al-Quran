"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  Search,
} from "lucide-react";
import { motion } from "motion/react";
import { useAppStore } from "@/stores/useAppStore";
import { useHadithStore } from "@/stores/useHadithStore";
import {
  fetchSurahsList,
  fetchSurahAyahs,
  fetchQuranEncEditions,
} from "@/lib/api";
import { getSurahHref } from "@/lib/routes";
import { Surah } from "@/lib/types";
import { GlobalLanguagePicker } from "@/components/layout/GlobalLanguagePicker";
import { translateTextToLanguage } from "@/lib/hinglish";

type DirectoryTab = "All" | "Meccan" | "Medinan";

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
    appLanguage,
    quranTranslationKey,
    quranEditions,
    setQuranEditions,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });
  const [activeTab, setActiveTab] = useState<DirectoryTab>("All");
  const [dirTranslations, setDirTranslations] = useState<Record<string, string>>({});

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

  const openQuranPdfsPage = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("quran-pdfs");
    setMobileTab("quran-pdfs");
  };

  const handleBackHome = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("discover");
    setMobileTab("discover");
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSurahs = surahsList.filter((surah) => {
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

  const targetIso = appLanguage === "hinglish" ? "hi" : appLanguage;
  const quranPdfEditions = quranEditions.filter((ed) => ed.pdf_url || ed.pdf_pure_url);
  const featuredQuranPdf =
    quranPdfEditions.find((ed) => ed.language_iso_code.toLowerCase() === targetIso) ||
    quranPdfEditions.find((ed) => ed.key === "english_rwwad") ||
    quranPdfEditions[0];

  const tDir = (text: string) =>
    appLanguage === "en" ? text : dirTranslations[`${appLanguage}|${text}`] || text;

  useEffect(() => {
    if (appLanguage === "en") return;
    let cancelled = false;
    const phrases = [
      "Select a Surah to Read",
      "Browse all 114 Surahs with Uthmani script, verse-by-verse audio, and Tafsir footnotes.",
      "Complete Qur'an & Surah PDFs",
      "Preview inside page or download complete 114-Surah Mushafs, translations, Tafsir, and Qur'an Sciences in PDF across 38+ languages.",
      ...filteredSurahs.slice(0, 24).map((s) => s.englishNameTranslation),
    ];
    (async () => {
      for (const phrase of phrases) {
        if (cancelled) return;
        const cacheKey = `${appLanguage}|${phrase}`;
        if (dirTranslations[cacheKey]) continue;
        const translated = await translateTextToLanguage(phrase, appLanguage, "en");
        if (!cancelled && translated) {
          setDirTranslations((prev) =>
            prev[cacheKey] ? prev : { ...prev, [cacheKey]: translated }
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appLanguage, normalizedQuery, activeTab, surahsList.length]);

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background pb-60 md:pb-48">
      <div className="max-w-4xl mx-auto px-6 md:px-10 pt-8 md:pt-12">
        {/* Clean Editorial Header */}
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
            <GlobalLanguagePicker />
          </div>

          <p className="font-amiri text-2xl text-brand-accent mb-1">القرآن الكريم</p>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tracking-tight">
                {tDir("Select a Surah to Read")}
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                {tDir("Browse all 114 Surahs with Uthmani script, verse-by-verse audio, and Tafsir footnotes.")}
              </p>
            </div>
            <span className="text-xs font-mono text-stone-400 tabular-nums shrink-0">
              {filteredSurahs.length} of {surahsList.length || 114} Surahs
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
                placeholder="Search Surah by name, meaning, Arabic, or number (e.g. 36, Kahf)..."
                className="w-full pl-7 pr-2 py-2.5 bg-transparent border-none outline-none text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>

            <div className="flex items-center gap-5 border-b border-stone-200 sm:border-b-0 shrink-0">
              {(
                [
                  { id: "All", label: "All (114)" },
                  { id: "Meccan", label: "Makki" },
                  { id: "Medinan", label: "Madani" },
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

              <a
                href="/surahs/pdfs"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    openQuranPdfsPage();
                  }
                }}
                className="pb-2.5 text-xs font-medium border-b-2 border-transparent text-brand-accent hover:text-stone-900 transition-colors inline-flex items-center gap-1"
              >
                <FileText size={13} />
                <span>PDFs</span>
              </a>
            </div>
          </div>
        </div>

        {/* Hairline-Divided 114 Surahs List + End-of-Surahs PDF Page Link (matching Hadith) */}
        {surahsList.length === 0 ? (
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
                          {tDir(surah.englishNameTranslation)}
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

            {/* END-OF-SURAH PDF OPTION (Mirrors Hadith End-of-Page PDF section + opens dedicated /surahs/pdfs page) */}
            <section className="mt-10 pt-8 border-t border-stone-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent">
                    Qur&apos;an PDFs &amp; Offline Editions
                  </p>
                  <h2 className="font-playfair text-xl font-bold text-stone-900 mt-0.5">
                    {tDir("Complete Qur'an & Surah PDFs")}
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    {tDir("Preview inside page or download complete 114-Surah Mushafs, translations, Tafsir, and Qur'an Sciences in PDF across 38+ languages.")}
                  </p>
                </div>
                <a
                  href="/surahs/pdfs"
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      openQuranPdfsPage();
                    }
                  }}
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 transition-colors shrink-0"
                >
                  <FileText size={15} />
                  <span>Open All Qur&apos;an PDFs →</span>
                </a>
              </div>

              {featuredQuranPdf?.pdf_url && (
                <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
                  <a
                    href={featuredQuranPdf.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-stone-800 hover:text-brand-accent border-b border-stone-300 hover:border-brand-accent pb-0.5 transition-colors"
                  >
                    <Download size={13} className="text-brand-accent" />
                    <span>
                      {featuredQuranPdf.title}
                      {featuredQuranPdf.pdf_size
                        ? ` (${formatBytesToMb(featuredQuranPdf.pdf_size)})`
                        : ""}
                    </span>
                  </a>
                  {featuredQuranPdf.pdf_mobile_url && (
                    <a
                      href={featuredQuranPdf.pdf_mobile_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-stone-600 hover:text-brand-accent transition-colors"
                    >
                      <FileText size={13} />
                      <span>Mobile PDF</span>
                    </a>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

