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
  Languages,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { MergedAyah } from '@/lib/types';
import { getSurahBackground } from '@/lib/images';
import { fetchQuranEncEditions, fetchSurahAyahs } from '@/lib/api';
import { translateTextToHinglish, translateTextToLanguage } from '@/lib/hinglish';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const FEATURED_EDITIONS = [
  { key: 'english_saheeh', lang: 'EN', title: 'Saheeh International' },
  { key: 'english_rwwad', lang: 'EN', title: 'Rowwad Translation Center' },
  { key: 'hinglish_omari', lang: 'HI-EN', title: 'Hinglish (Roman Hindi) · Al-Omari & Tafsir' },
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
  isTargeted?: boolean;
  onPlayAyah: (ayahNumber: number) => void;
}

export const AyahCard: React.FC<AyahCardProps> = ({
  ayah,
  surahNumber,
  surahName,
  isActive,
  isTargeted = false,
  onPlayAyah,
}) => {
  const { isPlaying, togglePlayPause, showTranslation } = useAudioStore();
  const { quranTranslationKey } = useAppStore();
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarkStore();
  const [showTafsir, setShowTafsir] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showHinglish, setShowHinglish] = useState(false);
  const [hinglishTrans, setHinglishTrans] = useState<string | null>(null);
  const [hinglishFootnotes, setHinglishFootnotes] = useState<string | null>(null);
  const [loadingHinglish, setLoadingHinglish] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setShowHinglish(false);
    setHinglishTrans(null);
    setHinglishFootnotes(null);
  }, [ayah.number, quranTranslationKey]);

  useEffect(() => {
    if ((isActive || isTargeted) && rowRef.current) {
      rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isActive, isTargeted]);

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
        footnotes: ayah.footnotes,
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

  const handleToggleHinglish = async () => {
    if (showHinglish) {
      setShowHinglish(false);
      return;
    }
    setShowHinglish(true);
    if (hinglishTrans) return;
    setLoadingHinglish(true);
    try {
      const [tr, fn] = await Promise.all([
        translateTextToHinglish(ayah.translation),
        ayah.footnotes ? translateTextToHinglish(ayah.footnotes) : Promise.resolve(''),
      ]);
      setHinglishTrans(tr);
      if (fn) setHinglishFootnotes(fn);
    } finally {
      setLoadingHinglish(false);
    }
  };

  return (
    <motion.div
      ref={rowRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'py-8 md:py-10 px-4 md:px-6 transition-colors duration-300 border-b border-stone-200/70',
        isActive || isTargeted ? 'bg-brand-accent/[0.06]' : 'bg-transparent'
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

        <div className="flex items-center gap-3.5 sm:gap-4">
          {quranTranslationKey !== 'hinglish_omari' && (
            <button
              type="button"
              onClick={handleToggleHinglish}
              title="Translate verse to Hinglish"
              className={cn(
                'flex items-center gap-1 text-xs font-medium transition-colors',
                showHinglish
                  ? 'text-brand-accent'
                  : 'text-stone-400 hover:text-stone-800'
              )}
            >
              {loadingHinglish ? (
                <Loader2 size={14} className="animate-spin text-brand-accent" />
              ) : (
                <Languages size={15} />
              )}
              <span>Hinglish</span>
            </button>
          )}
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
            className="overflow-hidden space-y-2.5"
          >
            <p className="text-stone-600 font-inter text-base md:text-lg leading-relaxed max-w-2xl">
              {showHinglish && hinglishTrans ? hinglishTrans : ayah.translation}
            </p>
            {showHinglish && (
              <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                {loadingHinglish ? 'Translating to Hinglish...' : 'Hinglish Translation'}
              </p>
            )}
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
              {showHinglish && hinglishFootnotes ? hinglishFootnotes : ayah.footnotes}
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
    targetAyahNumber,
    setTargetAyahNumber,
    isLoading,
    setActiveSurah,
    setActiveAyahs,
    setIsLoading,
    quranTranslationKey,
    setQuranTranslationKey,
    appLanguage,
    quranEditions,
    setQuranEditions,
  } = useAppStore();

  const { queue, currentIndex, isPlaying, playQuranSurah, togglePlayPause } = useAudioStore();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const prevSurahTransRef = useRef<string | null>(null);
  const [fallbackOverrides, setFallbackOverrides] = useState<
    Record<string, { translation: string; footnotes?: string }>
  >({});

  useEffect(() => {
    if (quranEditions.length === 0) {
      fetchQuranEncEditions().then((list) => {
        if (list.length > 0) setQuranEditions(list);
      });
    }
  }, [quranEditions.length, setQuranEditions]);

  useEffect(() => {
    if (activeSurah && !targetAyahNumber && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [activeSurah, targetAyahNumber]);

  useEffect(() => {
    if (!targetAyahNumber) return;
    const timer = setTimeout(() => setTargetAyahNumber(null), 5000);
    return () => clearTimeout(timer);
  }, [targetAyahNumber, setTargetAyahNumber]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickerOpen]);

  // Sync Surah ayahs whenever quranTranslationKey changes externally (e.g. from global header picker)
  useEffect(() => {
    if (!activeSurah) {
      prevSurahTransRef.current = quranTranslationKey;
      return;
    }
    if (prevSurahTransRef.current === null) {
      prevSurahTransRef.current = quranTranslationKey;
      return;
    }
    if (prevSurahTransRef.current === quranTranslationKey) return;
    prevSurahTransRef.current = quranTranslationKey;

    let cancelled = false;
    setIsLoading(true);
    fetchSurahAyahs(activeSurah.number, quranTranslationKey)
      .then((ayahs) => {
        if (!cancelled) setActiveAyahs(ayahs);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSurah, quranTranslationKey, setActiveAyahs, setIsLoading]);

  // If user chose an appLanguage with no matching native QuranEnc edition, auto-translate active Surah ayahs
  useEffect(() => {
    if (!activeSurah || activeAyahs.length === 0 || appLanguage === 'en') return;
    const matchedEd = quranEditions.find((e) => e.key === quranTranslationKey);
    const loadedIso =
      quranTranslationKey === 'hinglish_omari'
        ? 'hinglish'
        : matchedEd?.language_iso_code.toLowerCase() || '';

    const isNativeMatch =
      loadedIso === appLanguage ||
      (appLanguage === 'en' && quranTranslationKey.startsWith('english_')) ||
      (appLanguage === 'ar' && quranTranslationKey.startsWith('arabic_')) ||
      (appLanguage === 'ur' && quranTranslationKey.startsWith('urdu_')) ||
      (appLanguage === 'hi' && quranTranslationKey.startsWith('hindi_'));

    if (isNativeMatch) return;

    let cancelled = false;
    (async () => {
      for (const ayah of activeAyahs) {
        if (cancelled) return;
        const key = `${appLanguage}-${activeSurah.number}-${ayah.numberInSurah}`;
        if (fallbackOverrides[key] || !ayah.translation) continue;
        const [tr, fn] = await Promise.all([
          translateTextToLanguage(ayah.translation, appLanguage, 'en'),
          ayah.footnotes
            ? translateTextToLanguage(ayah.footnotes, appLanguage, 'en')
            : Promise.resolve(''),
        ]);
        if (!cancelled && tr) {
          setFallbackOverrides((prev) => ({
            ...prev,
            [key]: { translation: tr, footnotes: fn || undefined },
          }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeSurah, activeAyahs, appLanguage, quranTranslationKey, quranEditions]);

  const handleEditionChange = async (newKey: string) => {
    setPickerOpen(false);
    if (newKey === quranTranslationKey) return;
    prevSurahTransRef.current = newKey;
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
    'hinglish_omari',
    'arabic_mokhtasar',
    'urdu_junagarhi',
    'hindi_omari',
    'bengali_zakaria',
    'indonesian_sabiq',
    'turkish_rwwad',
    'french_montada',
    'spanish_montada_eu',
  ];

  const baseOptions =
    quranEditions.length > 0
      ? quranEditions.map((e) => ({
          key: e.key,
          lang: e.language_iso_code.toUpperCase(),
          title: e.title,
        }))
      : FEATURED_EDITIONS;

  const rawOptions = baseOptions.some((e) => e.key === 'hinglish_omari')
    ? baseOptions
    : [
        {
          key: 'hinglish_omari',
          lang: 'HI-EN',
          title: 'Hinglish (Roman Hindi) · Al-Omari & Tafsir',
        },
        ...baseOptions,
      ];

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

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-auto bg-brand-background pb-60 md:pb-48 relative"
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
          {activeAyahs.map((ayah) => {
            const ov =
              appLanguage !== 'en'
                ? fallbackOverrides[`${appLanguage}-${activeSurah.number}-${ayah.numberInSurah}`]
                : undefined;
            const displayAyah = ov
              ? {
                  ...ayah,
                  translation: ov.translation,
                  footnotes: ov.footnotes ?? ayah.footnotes,
                }
              : ayah;
            return (
              <AyahCard
                key={ayah.number}
                ayah={displayAyah}
                surahNumber={activeSurah.number}
                surahName={activeSurah.englishName}
                isActive={
                  activeTrack?.surahNumber === activeSurah.number &&
                  activeTrack?.ayahNumber === ayah.numberInSurah
                }
                isTargeted={targetAyahNumber === ayah.numberInSurah}
                onPlayAyah={playFromAyah}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
