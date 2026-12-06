"use client";

import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Bookmark,
  Share2,
  ArrowLeft,
  BookOpenText,
  Globe,
  Check,
  ChevronDown,
  Download,
  FileText,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { MergedAyah } from '@/lib/types';
import { getSurahBackground } from '@/lib/images';
import { fetchQuranEncEditions, fetchSurahAyahs } from '@/lib/api';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const FEATURED_EDITIONS = [
  { key: 'english_saheeh', lang: 'EN', title: 'Saheeh International' },
  { key: 'english_rwwad', lang: 'EN', title: 'Rowwad Translation Center' },
  { key: 'arabic_mokhtasar', lang: 'AR', title: 'Al-Mukhtasar Tafsir' },
  { key: 'urdu_junagarhi', lang: 'UR', title: 'Muhammad Junagarhi' },
  { key: 'french_montada', lang: 'FR', title: 'Montada Islamic Foundation' },
  { key: 'spanish_montada_eu', lang: 'ES', title: 'Montada Islamic Foundation' },
  { key: 'turkish_rwwad', lang: 'TR', title: 'Rowwad Translation Center' },
  { key: 'indonesian_sabiq', lang: 'ID', title: 'Sabiq' },
];

interface AyahCardProps {
  ayah: MergedAyah;
  surahNumber: number;
  surahName: string;
  isActive: boolean;
  onPlayAyah: (ayahNumber: number) => void;
}

export const AyahCard: React.FC<AyahCardProps> = ({
  ayah,
  surahNumber,
  surahName,
  isActive,
  onPlayAyah,
}) => {
  const { isPlaying, togglePlayPause, showTranslation } = useAudioStore();
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarkStore();
  const [showTafsir, setShowTafsir] = useState(false);
  const [copied, setCopied] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isActive && rowRef.current) {
      rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isActive]);

  const bookmarked = isBookmarked(surahNumber, ayah.numberInSurah);

  const toggleBookmark = () => {
    if (bookmarked) {
      removeBookmark(surahNumber, ayah.numberInSurah);
    } else {
      addBookmark({
        surahNumber,
        numberInSurah: ayah.numberInSurah,
        surahName,
        text: ayah.text,
        translation: ayah.translation,
      });
    }
  };

  const playThisAyah = () => {
    if (isActive) {
      togglePlayPause();
    } else {
      onPlayAyah(ayah.numberInSurah);
    }
  };

  const handleShare = async () => {
    const shareText = `${ayah.text}\n\n"${ayah.translation}"\n— ${surahName} (${surahNumber}:${ayah.numberInSurah})`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <motion.div
      ref={rowRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'py-8 md:py-10 px-4 md:px-6 transition-colors duration-300 border-b border-stone-200/70',
        isActive ? 'bg-brand-accent/[0.04]' : 'bg-transparent'
      )}
    >
      {/* Top Action Strip - Unboxed Minimal Controls */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <span
            className={cn(
              'font-mono text-sm tabular-nums',
              isActive ? 'text-brand-accent font-semibold' : 'text-stone-400'
            )}
          >
            {surahNumber}:{ayah.numberInSurah}
          </span>
          <button
            type="button"
            onClick={playThisAyah}
            aria-label={isActive && isPlaying ? 'Pause verse' : 'Play verse'}
            className={cn(
              'flex items-center gap-1.5 text-xs font-medium transition-colors py-1 px-2 -ml-2 rounded-full',
              isActive && isPlaying
                ? 'text-brand-accent'
                : 'text-stone-500 hover:text-brand-accent'
            )}
          >
            {isActive && isPlaying ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
            <span>{isActive && isPlaying ? 'Playing' : 'Listen'}</span>
          </button>
        </div>

        <div className="flex items-center gap-4">
          {ayah.footnotes && (
            <button
              type="button"
              onClick={() => setShowTafsir((prev) => !prev)}
              title="Toggle Tafsir & Footnotes"
              className={cn(
                'flex items-center gap-1.5 text-xs font-medium transition-colors',
                showTafsir
                  ? 'text-brand-accent'
                  : 'text-stone-400 hover:text-stone-800'
              )}
            >
              <BookOpenText size={16} />
              <span className="hidden sm:inline">Tafsir</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleBookmark}
            aria-label="Bookmark verse"
            className={cn(
              'transition-colors p-1',
              bookmarked ? 'text-red-500' : 'text-stone-400 hover:text-red-500'
            )}
          >
            <Bookmark size={17} fill={bookmarked ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Copy verse"
            className="text-stone-400 hover:text-brand-accent transition-colors p-1"
          >
            {copied ? <Check size={17} className="text-emerald-600" /> : <Share2 size={17} />}
          </button>
        </div>
      </div>

      {/* Arabic Verse */}
      <div className="rtl font-amiri text-4xl md:text-5xl text-stone-900 leading-[2.05] mb-8 text-right">
        {ayah.text}
      </div>

      {/* Translation */}
      <AnimatePresence>
        {showTranslation && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <p className="text-stone-600 font-inter text-base md:text-lg leading-relaxed max-w-2xl">
              {ayah.translation}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Open Editorial Tafsir Footnotes (no nested box) */}
      <AnimatePresence>
        {showTafsir && ayah.footnotes && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-6 pt-5 border-t border-stone-200/60 text-stone-600 text-sm leading-relaxed whitespace-pre-line max-w-2xl">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-brand-accent mb-2">
                Tafsir & Footnotes
              </span>
              {ayah.footnotes}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export const SurahView = () => {
  const {
    activeSurah,
    activeAyahs,
    isLoading,
    setActiveSurah,
    setActiveAyahs,
    setIsLoading,
    quranTranslationKey,
    setQuranTranslationKey,
    quranEditions,
    setQuranEditions,
  } = useAppStore();

  const { queue, currentIndex, isPlaying, playQuranSurah, togglePlayPause } = useAudioStore();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAllQuranPdfs, setShowAllQuranPdfs] = useState(false);

  useEffect(() => {
    if (quranEditions.length === 0) {
      fetchQuranEncEditions().then((list) => {
        if (list.length > 0) setQuranEditions(list);
      });
    }
  }, [quranEditions.length, setQuranEditions]);

  useEffect(() => {
    if (activeSurah && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeSurah]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickerOpen]);

  const handleEditionChange = async (newKey: string) => {
    setPickerOpen(false);
    if (newKey === quranTranslationKey) return;
    setQuranTranslationKey(newKey);
    if (!activeSurah) return;
    setIsLoading(true);
    try {
      const ayahs = await fetchSurahAyahs(activeSurah.number, newKey);
      setActiveAyahs(ayahs);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12">
        <div className="w-12 h-12 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
        <p className="text-stone-500 animate-pulse font-inter">Preparing the revelation...</p>
      </div>
    );
  }

  if (!activeSurah) return null;

  const activeTrack = queue[currentIndex];
  const isThisSurahPlaying = activeTrack?.surahNumber === activeSurah.number && isPlaying;

  const playFullSurah = () => {
    if (activeTrack?.surahNumber === activeSurah.number) {
      togglePlayPause();
    } else {
      playQuranSurah(activeSurah, activeAyahs, 1, 'full-surah', 'Mishary Rashid Alafasy');
    }
  };

  const playFromAyah = (ayahNumber: number) => {
    playQuranSurah(activeSurah, activeAyahs, ayahNumber, 'ayah-by-ayah', 'Mishary Rashid Alafasy');
  };

  const currentImage = getSurahBackground(activeSurah.number);

  const priorityKeys = [
    'english_saheeh',
    'english_rwwad',
    'arabic_mokhtasar',
    'urdu_junagarhi',
    'hindi_omari',
    'bengali_zakaria',
    'indonesian_sabiq',
    'turkish_rwwad',
    'french_montada',
    'spanish_montada_eu',
  ];

  const rawOptions =
    quranEditions.length > 0
      ? quranEditions.map((e) => ({
          key: e.key,
          lang: e.language_iso_code.toUpperCase(),
          title: e.title,
        }))
      : FEATURED_EDITIONS;

  const editionOptions = [...rawOptions].sort((a, b) => {
    const aIdx = priorityKeys.indexOf(a.key);
    const bIdx = priorityKeys.indexOf(b.key);
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return a.lang.localeCompare(b.lang);
  });

  const activeEdition =
    editionOptions.find((ed) => ed.key === quranTranslationKey) || editionOptions[0];

  const allQuranPdfEditions = quranEditions.filter((ed) => ed.pdf_url || ed.pdf_pure_url);
  const currentEditionWithPdf =
    allQuranPdfEditions.find((ed) => ed.key === quranTranslationKey) ||
    allQuranPdfEditions.find((ed) => ed.key === 'english_rwwad') ||
    allQuranPdfEditions[0];

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-auto bg-brand-background pb-[180px] md:pb-32 relative"
    >
      {/* Surah Header with Full-Bleed Background */}
      <div className="relative min-h-[48vh] md:min-h-[56vh] flex flex-col items-center justify-center text-center px-4">
        {/* Top Navigation Control */}
        <div className="absolute top-0 left-0 right-0 p-5 md:p-6 z-30 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveSurah(null);
              useAppStore.getState().setDesktopTab('surahs');
              useAppStore.getState().setMobileTab('surahs');
            }}
            aria-label="Back to Surahs"
            className="w-11 h-11 rounded-full bg-black/25 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/40 transition-colors shrink-0"
          >
            <ArrowLeft size={22} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPickerOpen((prev) => !prev)}
              aria-expanded={pickerOpen}
              aria-label="Select Translation and Tafsir Edition"
              className="inline-flex items-center gap-2 bg-black/30 hover:bg-black/45 backdrop-blur-md rounded-full px-4 py-2 text-white text-xs md:text-sm font-medium transition-colors max-w-[220px] sm:max-w-[290px]"
            >
              <Globe size={15} className="text-brand-accent shrink-0" />
              <span className="font-mono text-[11px] text-brand-accent shrink-0">
                {activeEdition.lang}
              </span>
              <span className="truncate">{activeEdition.title}</span>
              <ChevronDown
                size={14}
                className={`text-white/80 shrink-0 transition-transform duration-200 ${
                  pickerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {pickerOpen && (
              <>
                <div
                  className="fixed inset-0 z-[90]"
                  onClick={() => setPickerOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-full mt-2 z-[100] w-[min(320px,calc(100vw-2.5rem))] max-h-[56vh] overflow-y-auto bg-brand-background rounded-xl shadow-2xl border border-stone-200/90 py-1.5 px-1.5 text-left">
                  <div className="px-3 py-2 text-[10px] font-mono uppercase tracking-[0.2em] text-stone-400 border-b border-stone-200/60 mb-1">
                    Translation &amp; Tafsir
                  </div>
                  <div className="divide-y divide-stone-200/50">
                    {editionOptions.map((ed) => {
                      const isSelected = ed.key === quranTranslationKey;
                      return (
                        <button
                          key={ed.key}
                          type="button"
                          onClick={() => handleEditionChange(ed.key)}
                          className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left rounded-lg transition-colors ${
                            isSelected
                              ? 'bg-brand-accent/[0.08]'
                              : 'hover:bg-stone-900/[0.04]'
                          }`}
                        >
                          <div className="flex items-baseline gap-3 min-w-0">
                            <span className="font-mono text-[11px] font-semibold text-brand-accent w-7 shrink-0">
                              {ed.lang}
                            </span>
                            <span
                              className={`text-xs sm:text-sm truncate ${
                                isSelected
                                  ? 'font-semibold text-stone-900'
                                  : 'text-stone-700'
                              }`}
                            >
                              {ed.title}
                            </span>
                          </div>
                          {isSelected && (
                            <Check size={15} className="text-brand-accent shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Adaptive Header Background */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src={currentImage}
            alt={activeSurah.englishName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-stone-900/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-background via-brand-background/45 to-transparent" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 max-w-4xl py-20 flex flex-col items-center"
        >
          <span className="text-white/85 font-mono tracking-[0.35em] uppercase text-xs mb-3 block drop-shadow-md">
            Surah {activeSurah.number}
          </span>
          <h1 className="font-playfair text-5xl md:text-8xl mb-3 text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            {activeSurah.englishName}
          </h1>
          <p className="font-amiri text-5xl text-brand-accent mb-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
            {activeSurah.name}
          </p>
          <p className="text-white/90 font-inter text-sm tracking-wide mb-10 drop-shadow">
            {activeSurah.revelationType} · {activeSurah.numberOfAyahs} Verses
          </p>

          <button
            type="button"
            onClick={playFullSurah}
            className="group flex items-center gap-3 bg-brand-accent text-white px-8 py-4 rounded-full shadow-xl hover:opacity-95 hover:-translate-y-0.5 transition-all duration-200"
          >
            {isThisSurahPlaying ? (
              <Pause size={18} fill="currentColor" />
            ) : (
              <Play size={18} fill="currentColor" />
            )}
            <span className="font-semibold tracking-widest text-xs uppercase">
              {isThisSurahPlaying ? 'Pause Revelation' : 'Listen to Revelation'}
            </span>
          </button>
        </motion.div>
      </div>

      {/* Open Reading Flow Container */}
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        {activeSurah.number !== 1 && activeSurah.number !== 9 && (
          <div className="font-amiri text-4xl md:text-5xl text-stone-900 text-center py-10 border-b border-stone-200/70 opacity-85 leading-relaxed">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </div>
        )}

        <div>
          {activeAyahs.map((ayah) => (
            <AyahCard
              key={ayah.number}
              ayah={ayah}
              surahNumber={activeSurah.number}
              surahName={activeSurah.englishName}
              isActive={
                activeTrack?.surahNumber === activeSurah.number &&
                activeTrack?.ayahNumber === ayah.numberInSurah
              }
              onPlayAyah={playFromAyah}
            />
          ))}
        </div>

        {/* End-of-Surah Complete Qur'an & Surah PDFs */}
        <section className="mt-10 pt-8 pb-6 border-t border-stone-200/80 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-brand-accent">
                Complete Qur&apos;an PDF Editions
              </p>
              <h2 className="font-playfair text-xl font-bold text-stone-900 mt-0.5">
                Download All 114 Surahs in PDF
              </h2>
              <p className="text-xs text-stone-500 mt-1">
                Save complete Mushaf editions with translation and footnotes from QuranEnc.
              </p>
            </div>
            {allQuranPdfEditions.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAllQuranPdfs((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 transition-colors shrink-0"
              >
                <FileText size={15} />
                <span>
                  {showAllQuranPdfs
                    ? 'Hide All Languages'
                    : `Browse All ${allQuranPdfEditions.length} PDF Editions →`}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            {currentEditionWithPdf?.pdf_url ? (
              <a
                href={currentEditionWithPdf.pdf_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-800 hover:text-brand-accent border-b border-stone-300 hover:border-brand-accent pb-0.5 transition-colors"
              >
                <Download size={13} className="text-brand-accent" />
                <span>
                  {currentEditionWithPdf.title} (Full PDF
                  {currentEditionWithPdf.pdf_size
                    ? ` · ${(currentEditionWithPdf.pdf_size / (1024 * 1024)).toFixed(1)} MB`
                    : ''}
                  )
                </span>
              </a>
            ) : (
              <a
                href="https://quranenc.com/downloads/pdf/english_rwwad.pdf"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-800 hover:text-brand-accent border-b border-stone-300 hover:border-brand-accent pb-0.5 transition-colors"
              >
                <Download size={13} className="text-brand-accent" />
                <span>Complete Qur&apos;an PDF (English · Rowwad Center)</span>
              </a>
            )}
            {currentEditionWithPdf?.pdf_mobile_url && (
              <a
                href={currentEditionWithPdf.pdf_mobile_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 hover:text-brand-accent border-b border-stone-200 hover:border-brand-accent pb-0.5 transition-colors"
              >
                <FileText size={13} className="text-brand-accent" />
                <span>Mobile PDF</span>
              </a>
            )}
          </div>

          {showAllQuranPdfs && allQuranPdfEditions.length > 0 && (
            <div className="pt-3 border-t border-stone-200/60 divide-y divide-stone-200/50 max-h-80 overflow-y-auto">
              {allQuranPdfEditions.map((ed) => (
                <div
                  key={ed.key}
                  className="py-2.5 flex items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="font-mono font-semibold text-brand-accent uppercase w-7 shrink-0">
                      {ed.language_iso_code}
                    </span>
                    <span className="text-stone-800 truncate">{ed.title}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {ed.pdf_url && (
                      <a
                        href={ed.pdf_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand-accent hover:text-stone-900"
                      >
                        <Download size={12} />
                        <span>
                          PDF
                          {ed.pdf_size
                            ? ` (${(ed.pdf_size / (1024 * 1024)).toFixed(1)} MB)`
                            : ''}
                        </span>
                      </a>
                    )}
                    {ed.pdf_pure_url && (
                      <a
                        href={ed.pdf_pure_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-stone-500 hover:text-brand-accent"
                      >
                        Text PDF
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
