"use client";

import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronDown,
  ChevronUp,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  ListMusic,
  BookOpenText,
  Disc3,
  Bookmark,
  X,
  Loader2,
  Languages,
} from 'lucide-react';
import * as Slider from '@radix-ui/react-slider';
import { motion, AnimatePresence } from 'motion/react';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { fetchSurahAyahs } from '@/lib/api';
import { translateTextToLanguage } from '@/lib/hinglish';
import { pushBackOverlay, dismissBackOverlay, clearOverlayEntryWithoutBack } from '@/lib/useBackNavigation';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlayerBar = () => {
  const {
    queue,
    currentIndex,
    queueContextTitle,
    isPlaying,
    isBuffering,
    isExpanded,
    currentTime,
    duration,
    seekTarget,
    playbackRate,
    volume,
    playbackMode,
    repeatMode,
    togglePlayPause,
    setPlaying,
    setBuffering,
    setExpanded,
    nextTrack,
    prevTrack,
    selectTrackIndex,
    setProgress,
    seekTo,
    clearSeekTarget,
    setPlaybackRate,
    setVolume,
    cycleRepeatMode,
    closePlayer,
  } = useAudioStore();

  const { isBookmarked, addBookmark, removeBookmark } = useBookmarkStore();
  const { activeSurah, mobileTab, desktopTab, appLanguage, setAppLanguage, quranTranslationKey } =
    useAppStore();
  const { activeCollectionId } = useHadithStore();
  const isHomePage = !activeSurah && !activeCollectionId && mobileTab === 'discover';

  useEffect(() => {
    if (!isExpanded) {
      clearOverlayEntryWithoutBack('player-expanded');
      return;
    }
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    pushBackOverlay(
      'player-expanded',
      () => setExpanded(false),
      {
        tab: currentTab,
        surahNumber: activeSurah?.number ?? null,
        collectionId: activeCollectionId ?? null,
      }
    );
    return () => clearOverlayEntryWithoutBack('player-expanded');
  }, [isExpanded, setExpanded, activeCollectionId, activeSurah?.number, desktopTab, mobileTab]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [rightPanelTab, setRightPanelTab] = useState<'lyrics' | 'queue'>('lyrics');
  const [mobileView, setMobileView] = useState<'cover' | 'lyrics' | 'queue'>('cover');
  const activeLyricsRef = useRef<HTMLButtonElement | null>(null);
  const isHinglishActive = appLanguage === 'hinglish' || quranTranslationKey === 'hinglish_omari';
  const [loadingTranslation, setLoadingTranslation] = useState(false);
  const [quranTransCache, setQuranTransCache] = useState<
    Record<string, Record<number, { translation: string; footnotes?: string }>>
  >({});
  const [trackTransCache, setTrackTransCache] = useState<
    Record<string, { title?: string; subtitle?: string; translationText?: string }>
  >({});

  const currentTrack = queue[currentIndex] || null;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  useEffect(() => {
    if (!currentTrack) return;
    let cancelled = false;
    const surahNum = currentTrack.surahNumber;

    if (surahNum) {
      const qKey = `${quranTranslationKey}:${surahNum}`;
      if (!quranTransCache[qKey]) {
        setLoadingTranslation(true);
        fetchSurahAyahs(surahNum, quranTranslationKey)
          .then((ayahs) => {
            if (cancelled) return;
            const map: Record<number, { translation: string; footnotes?: string }> = {};
            for (const a of ayahs) {
              map[a.numberInSurah] = {
                translation: a.translation,
                footnotes: a.footnotes,
              };
            }
            setQuranTransCache((prev) => ({ ...prev, [qKey]: map }));
          })
          .finally(() => !cancelled && setLoadingTranslation(false));
      }
    } else if (appLanguage !== 'en') {
      const tKey = `${appLanguage}:${currentTrack.id}`;
      if (!trackTransCache[tKey]) {
        setLoadingTranslation(true);
        Promise.all([
          translateTextToLanguage(currentTrack.title, appLanguage, 'en'),
          currentTrack.subtitle
            ? translateTextToLanguage(currentTrack.subtitle, appLanguage, 'en')
            : Promise.resolve(''),
          currentTrack.translationText
            ? translateTextToLanguage(currentTrack.translationText, appLanguage, 'en')
            : Promise.resolve(''),
        ])
          .then(([title, subtitle, translationText]) => {
            if (cancelled) return;
            setTrackTransCache((prev) => ({
              ...prev,
              [tKey]: { title, subtitle, translationText },
            }));
          })
          .finally(() => !cancelled && setLoadingTranslation(false));
      }
    }

    return () => {
      cancelled = true;
    };
  }, [appLanguage, quranTranslationKey, currentTrack, quranTransCache, trackTransCache]);

  const activeTrackTrans =
    currentTrack && !currentTrack.surahNumber && appLanguage !== 'en'
      ? trackTransCache[`${appLanguage}:${currentTrack.id}`]
      : undefined;

  // Sync audio source when current track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.audioUrl) return;

    if (audio.src !== currentTrack.audioUrl) {
      audio.src = currentTrack.audioUrl;
      audio.load();
    }
    audio.playbackRate = playbackRate;
    audio.volume = volume;

    if (isPlaying) {
      setBuffering(true);
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setBuffering(false))
          .catch(() => {
            setBuffering(false);
            setPlaying(false);
          });
      }
    }
  }, [currentTrack?.id, currentTrack?.audioUrl]);

  // Sync play/pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.audioUrl) return;

    if (isPlaying) {
      const p = audio.play();
      if (p !== undefined) {
        p.catch(() => setPlaying(false));
      }
    } else {
      audio.pause();
    }
  }, [isPlaying, currentTrack?.audioUrl, setPlaying]);

  // Sync rate & volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Handle seekTarget
  useEffect(() => {
    if (seekTarget !== null && audioRef.current) {
      audioRef.current.currentTime = seekTarget;
      clearSeekTarget();
    }
  }, [seekTarget, clearSeekTarget]);

  // Auto-scroll active verse in synced lyrics panel
  useEffect(() => {
    if (isExpanded && activeLyricsRef.current) {
      activeLyricsRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentIndex, isExpanded, rightPanelTab, mobileView]);

  const handleEnded = () => {
    if (repeatMode === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      return;
    }
    if (playbackMode === 'ayah-by-ayah') {
      setPlaying(false);
      return;
    }
    nextTrack();
  };

  const canBookmarkVerse =
    currentTrack &&
    typeof currentTrack.surahNumber === 'number' &&
    typeof currentTrack.ayahNumber === 'number' &&
    currentTrack.arabicText;

  const isCurrentBookmarked = canBookmarkVerse
    ? isBookmarked(currentTrack.surahNumber!, currentTrack.ayahNumber!)
    : false;

  const handleToggleBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canBookmarkVerse || !currentTrack) return;
    if (isCurrentBookmarked) {
      removeBookmark(currentTrack.surahNumber!, currentTrack.ayahNumber!);
    } else {
      addBookmark({
        surahNumber: currentTrack.surahNumber!,
        numberInSurah: currentTrack.ayahNumber!,
        surahName: queueContextTitle.replace(/^Surah\s+/i, '') || `Surah ${currentTrack.surahNumber}`,
        text: currentTrack.arabicText || '',
        translation: currentTrack.translationText || '',
        footnotes: currentTrack.footnotes,
      });
    }
  };

  const cycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5];
    const nextIdx = (speeds.indexOf(playbackRate) + 1) % speeds.length;
    setPlaybackRate(speeds[nextIdx]);
  };

  const handleStopAndClose = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    closePlayer();
  };

  return (
    <>
      {/* Persistent HTML5 Audio Engine */}
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setProgress(el.currentTime, el.duration || 0);
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setProgress(el.currentTime, el.duration || 0);
          setBuffering(false);
        }}
        onWaiting={() => setBuffering(true)}
        onCanPlay={() => setBuffering(false)}
        onEnded={handleEnded}
      />

      {/* Spotify-Style Mini Player Bar */}
      <AnimatePresence>
        {currentTrack && !isExpanded && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={() => setExpanded(true)}
            role="button"
            tabIndex={0}
            aria-label="Open full-screen audio player"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setExpanded(true);
              }
            }}
            className={`fixed md:bottom-0 left-0 right-0 z-40 cursor-pointer select-none bg-[#181512]/95 backdrop-blur-xl text-white border-t border-white/10 shadow-[0_-10px_35px_rgba(0,0,0,0.22)] ${
              isHomePage ? 'bottom-0' : 'bottom-[76px]'
            }`}
          >
            {/* Top Progress Strip */}
            <div className="w-full h-[2.5px] bg-white/15 overflow-hidden">
              <div
                className="h-full bg-brand-accent transition-[width] duration-200 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="h-[58px] md:h-[68px] px-3 md:px-6 flex items-center justify-between gap-3">
              {/* Left: Cover Art + Title */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-lg overflow-hidden shrink-0 bg-stone-800 border border-white/10">
                  <img
                    src={currentTrack.artworkUrl}
                    alt={currentTrack.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-white truncate">
                      {activeTrackTrans?.title || currentTrack.title}
                    </p>
                  </div>
                  <p className="text-xs text-stone-400 truncate">
                    {activeTrackTrans?.subtitle || currentTrack.subtitle}
                  </p>
                </div>
              </div>

              {/* Center / Right Controls */}
              <div className="flex items-center gap-1 md:gap-3 shrink-0">
                {canBookmarkVerse && (
                  <button
                    type="button"
                    onClick={handleToggleBookmark}
                    aria-label="Bookmark verse"
                    className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-stone-300 hover:text-brand-accent transition-colors"
                  >
                    <Bookmark
                      size={17}
                      className={isCurrentBookmarked ? 'text-brand-accent fill-brand-accent' : ''}
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    prevTrack();
                  }}
                  aria-label="Previous track"
                  className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-stone-300 hover:text-white transition-colors"
                >
                  <SkipBack size={18} fill="currentColor" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlayPause();
                  }}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-10 h-10 rounded-full bg-white text-stone-900 hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shadow-md"
                >
                  {isBuffering ? (
                    <Loader2 size={18} className="animate-spin text-stone-900" />
                  ) : isPlaying ? (
                    <Pause size={18} fill="currentColor" />
                  ) : (
                    <Play size={18} fill="currentColor" className="ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    nextTrack();
                  }}
                  aria-label="Next track"
                  className="w-9 h-9 rounded-full items-center justify-center text-stone-300 hover:text-white transition-colors flex"
                >
                  <SkipForward size={18} fill="currentColor" />
                </button>

                <span className="hidden lg:inline-block font-mono text-[11px] text-stone-400 tabular-nums ml-1">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded(true);
                  }}
                  aria-label="Expand player"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-white transition-colors"
                >
                  <ChevronUp size={18} />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStopAndClose();
                  }}
                  aria-label="Stop and close audio"
                  title="Stop audio"
                  className="flex w-8 h-8 rounded-full items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full-Screen Spotify-Style Now Playing Modal */}
      <AnimatePresence>
        {currentTrack && isExpanded && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 280, damping: 32 }}
            className="fixed inset-0 z-[80] bg-[#12100E] text-white flex flex-col overflow-hidden"
          >
            {/* Dynamic Blurred Cover Ambient Backdrop */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <img
                src={currentTrack.artworkUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-125 blur-3xl opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-[#12100E]/80 to-[#0C0A09]" />
            </div>

            {/* Top Header */}
            <header className="relative z-10 flex items-center justify-between px-5 md:px-10 py-4 border-b border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  dismissBackOverlay('player-expanded');
                }}
                aria-label="Collapse player"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <ChevronDown size={22} />
              </button>

              <div className="text-center min-w-0 px-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-stone-400 font-medium">
                  Playing From
                </p>
                <p className="text-sm font-semibold text-white truncate max-w-[240px] md:max-w-md">
                  {queueContextTitle || currentTrack.sourceLabel || 'Tafseel-al-Qur’an'}
                </p>
              </div>

              {/* Mobile View Switcher + Close/Cut Audio Button */}
              <div className="flex items-center gap-2">
                <div className="flex lg:hidden items-center bg-white/10 rounded-lg p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setMobileView('cover')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      mobileView === 'cover' ? 'bg-brand-accent text-white' : 'text-stone-300'
                    }`}
                    aria-label="Cover view"
                  >
                    <Disc3 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileView('lyrics')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      mobileView === 'lyrics' ? 'bg-brand-accent text-white' : 'text-stone-300'
                    }`}
                    aria-label="Lyrics and Tafsir view"
                  >
                    <BookOpenText size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileView('queue')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      mobileView === 'queue' ? 'bg-brand-accent text-white' : 'text-stone-300'
                    }`}
                    aria-label="Queue view"
                  >
                    <ListMusic size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStopAndClose}
                  aria-label="Stop and close audio"
                  title="Stop audio"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-stone-200 hover:text-white"
                >
                  <X size={19} />
                </button>
              </div>
            </header>

            {/* Main Content Body */}
            <div className="relative z-10 flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-6 px-5 md:px-10 py-6 max-w-7xl w-full mx-auto overflow-hidden">
              {/* LEFT COLUMN: Cover Artwork & Spotify Transport Controls */}
              <div
                className={`lg:col-span-5 flex flex-col justify-between min-h-0 ${
                  mobileView !== 'cover' ? 'hidden lg:flex' : 'flex flex-1'
                }`}
              >
                {/* Cover Art Stage */}
                <div className="flex-1 flex items-center justify-center py-2 min-h-0">
                  <motion.div
                    key={currentTrack.id}
                    initial={{ scale: 0.94, opacity: 0.8 }}
                    animate={{ scale: isPlaying ? 1 : 0.97, opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="relative w-full max-w-[290px] sm:max-w-[330px] lg:max-w-[360px] aspect-square rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)] border border-white/15"
                  >
                    <img
                      src={currentTrack.artworkUrl}
                      alt={currentTrack.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      {currentTrack.arabicText && (
                        <p className="rtl font-amiri text-xl text-white/95 line-clamp-2 leading-relaxed drop-shadow">
                          {currentTrack.arabicText}
                        </p>
                      )}
                    </div>
                  </motion.div>
                </div>

                {/* Track Title + Controls */}
                <div className="pt-4 shrink-0 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <h2 className="font-playfair text-2xl md:text-3xl font-semibold text-white truncate">
                        {activeTrackTrans?.title || currentTrack.title}
                      </h2>
                      <p className="text-sm text-stone-300 truncate mt-1">
                        {activeTrackTrans?.subtitle || currentTrack.subtitle}
                      </p>
                    </div>
                    {canBookmarkVerse && (
                      <button
                        type="button"
                        onClick={handleToggleBookmark}
                        aria-label="Bookmark verse"
                        className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Bookmark
                          size={19}
                          className={
                            isCurrentBookmarked ? 'text-brand-accent fill-brand-accent' : 'text-white'
                          }
                        />
                      </button>
                    )}
                  </div>

                  {/* Interactive Scrubber */}
                  <div className="space-y-2">
                    <Slider.Root
                      className="relative flex items-center select-none touch-none w-full h-5 cursor-pointer group"
                      value={[duration > 0 ? currentTime : 0]}
                      max={duration > 0 ? duration : 100}
                      step={0.1}
                      onValueChange={(vals) => {
                        if (duration > 0) seekTo(vals[0]);
                      }}
                    >
                      <Slider.Track className="bg-white/20 relative grow rounded-full h-1.5 group-hover:h-2 transition-all">
                        <Slider.Range className="absolute bg-brand-accent rounded-full h-full" />
                      </Slider.Track>
                      <Slider.Thumb
                        aria-label="Seek time"
                        className="block w-4 h-4 bg-white rounded-full shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-accent"
                      />
                    </Slider.Root>
                    <div className="flex items-center justify-between text-xs font-mono text-stone-400 tabular-nums">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>

                  {/* Main Transport Row */}
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={cycleSpeed}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-mono text-xs font-medium text-stone-200 transition-colors tabular-nums"
                      aria-label="Playback speed"
                    >
                      {playbackRate}x
                    </button>

                    <div className="flex items-center gap-5 sm:gap-7">
                      <button
                        type="button"
                        onClick={prevTrack}
                        aria-label="Previous"
                        className="text-stone-200 hover:text-white transition-colors p-2"
                      >
                        <SkipBack size={26} fill="currentColor" />
                      </button>

                      <button
                        type="button"
                        onClick={togglePlayPause}
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                        className="w-16 h-16 rounded-full bg-white text-stone-900 hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shadow-2xl"
                      >
                        {isBuffering ? (
                          <Loader2 size={28} className="animate-spin" />
                        ) : isPlaying ? (
                          <Pause size={28} fill="currentColor" />
                        ) : (
                          <Play size={28} fill="currentColor" className="ml-1" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={nextTrack}
                        aria-label="Next"
                        className="text-stone-200 hover:text-white transition-colors p-2"
                      >
                        <SkipForward size={26} fill="currentColor" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={cycleRepeatMode}
                      aria-label="Repeat mode"
                      className={`p-2 rounded-lg transition-colors ${
                        repeatMode !== 'off' ? 'text-brand-accent bg-brand-accent/15' : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      {repeatMode === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
                    </button>
                  </div>

                  {/* Desktop Volume Control */}
                  <div className="hidden lg:flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setVolume(volume === 0 ? 1 : 0)}
                      aria-label="Toggle mute"
                      className="text-stone-400 hover:text-white transition-colors"
                    >
                      {volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
                    </button>
                    <Slider.Root
                      className="relative flex items-center select-none touch-none w-28 h-4 cursor-pointer"
                      value={[volume]}
                      max={1}
                      step={0.02}
                      onValueChange={(vals) => setVolume(vals[0])}
                    >
                      <Slider.Track className="bg-white/20 relative grow rounded-full h-1">
                        <Slider.Range className="absolute bg-white rounded-full h-full" />
                      </Slider.Track>
                      <Slider.Thumb
                        aria-label="Volume"
                        className="block w-3 h-3 bg-white rounded-full shadow focus:outline-none"
                      />
                    </Slider.Root>
                    <span className="ml-auto text-xs text-stone-400 font-mono tabular-nums">
                      Track {currentIndex + 1} of {queue.length}
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Synced Verse / Tafsir & Queue (Open Spotify Lyrics Experience) */}
              <div
                className={`lg:col-span-7 flex flex-col min-h-0 overflow-hidden ${
                  mobileView === 'cover' ? 'hidden lg:flex' : 'flex flex-1'
                }`}
              >
                {/* Panel Tabs + Hinglish Toggle */}
                <div className="hidden lg:flex items-center justify-between gap-4 px-2 pb-3 border-b border-white/10 shrink-0">
                  <div className="flex items-center gap-6">
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('lyrics')}
                      className={`py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 border-b-2 ${
                        rightPanelTab === 'lyrics'
                          ? 'border-brand-accent text-brand-accent'
                          : 'border-transparent text-stone-400 hover:text-white'
                      }`}
                    >
                      <BookOpenText size={14} />
                      <span>Verse, Translation & Tafsir</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('queue')}
                      className={`py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 border-b-2 ${
                        rightPanelTab === 'queue'
                          ? 'border-brand-accent text-brand-accent'
                          : 'border-transparent text-stone-400 hover:text-white'
                      }`}
                    >
                      <ListMusic size={14} />
                      <span>Up Next ({queue.length})</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAppLanguage(isHinglishActive ? 'en' : 'hinglish')}
                    aria-pressed={isHinglishActive}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      isHinglishActive
                        ? 'bg-brand-accent text-white'
                        : 'bg-white/10 text-stone-300 hover:text-white'
                    }`}
                  >
                    {loadingTranslation ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Languages size={13} />
                    )}
                    <span>{isHinglishActive ? 'Hinglish On' : 'Hinglish'}</span>
                  </button>
                </div>

                {/* Mobile Hinglish Quick Toggle inside Lyrics/Queue pane */}
                <div className="flex lg:hidden items-center justify-between px-2 pb-2 border-b border-white/10 shrink-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400">
                    {mobileView === 'queue' ? `Up Next (${queue.length})` : 'Lyrics & Translation'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAppLanguage(isHinglishActive ? 'en' : 'hinglish')}
                    aria-pressed={isHinglishActive}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                      isHinglishActive
                        ? 'bg-brand-accent text-white'
                        : 'bg-white/10 text-stone-300 hover:text-white'
                    }`}
                  >
                    {loadingTranslation ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Languages size={12} />
                    )}
                    <span>{isHinglishActive ? 'Hinglish On' : 'Hinglish'}</span>
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto py-5 md:px-2 space-y-2">
                  {(mobileView === 'lyrics' || (mobileView === 'cover' && rightPanelTab === 'lyrics')) && (
                    <>
                      {/* If Quran verses exist in queue, show Spotify-style synced verses */}
                      {queue.some((t) => t.arabicText) ? (
                        <div className="divide-y divide-white/10">
                          {queue.map((track, idx) => {
                            const isActive = idx === currentIndex;
                            const surahTransMap = track.surahNumber
                              ? quranTransCache[`${quranTranslationKey}:${track.surahNumber}`]
                              : undefined;
                            const ayahTrans =
                              track.ayahNumber && surahTransMap
                                ? surahTransMap[track.ayahNumber]
                                : undefined;
                            const displayTranslation =
                              ayahTrans?.translation || track.translationText;
                            const displayFootnotes =
                              ayahTrans?.footnotes || track.footnotes;

                            return (
                              <button
                                key={track.id}
                                ref={isActive ? activeLyricsRef : null}
                                type="button"
                                onClick={() => selectTrackIndex(idx)}
                                className={`w-full text-left py-6 px-3 transition-all ${
                                  isActive
                                    ? 'opacity-100'
                                    : 'opacity-45 hover:opacity-85'
                                }`}
                              >
                                <div className="flex items-center justify-between mb-2 text-xs font-mono text-brand-accent tabular-nums">
                                  <span>{track.title}</span>
                                  {isActive && (
                                    <span>
                                      {appLanguage !== 'en'
                                        ? `Now Playing · ${appLanguage.toUpperCase()}`
                                        : 'Now Playing'}
                                    </span>
                                  )}
                                </div>
                                {track.arabicText && (
                                  <p className="rtl font-amiri text-2xl md:text-3xl text-white leading-[1.9] mb-3 text-right">
                                    {track.arabicText}
                                  </p>
                                )}
                                {displayTranslation && (
                                  <p className="text-sm md:text-base text-stone-200 leading-relaxed">
                                    {displayTranslation}
                                  </p>
                                )}
                                {isActive && displayFootnotes && (
                                  <div className="mt-4 pt-3 border-t border-white/10 text-xs text-stone-300 leading-relaxed whitespace-pre-line">
                                    <span className="font-semibold text-brand-accent block mb-1">
                                      Tafsir & Footnotes
                                    </span>
                                    {displayFootnotes}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        /* Audio Lecture / Recitation Details */
                        <div className="space-y-4">
                          <span className="text-xs font-mono uppercase tracking-widest text-brand-accent">
                            {appLanguage !== 'en'
                              ? `Audio Details · ${appLanguage.toUpperCase()}`
                              : 'Audio Details'}
                          </span>
                          <h3 className="font-playfair text-2xl text-white">
                            {activeTrackTrans?.title || currentTrack.title}
                          </h3>
                          <p className="text-sm text-stone-300">
                            {activeTrackTrans?.subtitle || currentTrack.subtitle}
                          </p>
                          {(currentTrack.translationText || activeTrackTrans?.translationText) && (
                            <p className="text-base text-stone-200 leading-relaxed pt-2">
                              {activeTrackTrans?.translationText || currentTrack.translationText}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {(mobileView === 'queue' || (mobileView === 'cover' && rightPanelTab === 'queue')) && (
                    <div className="divide-y divide-white/10">
                      {queue.map((track, idx) => {
                        const isActive = idx === currentIndex;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => selectTrackIndex(idx)}
                            className={`w-full text-left px-2 py-3.5 flex items-center gap-3.5 transition-colors ${
                              isActive
                                ? 'text-brand-accent'
                                : 'hover:text-white text-stone-300'
                            }`}
                          >
                            <span className="font-mono text-xs w-6 text-right tabular-nums text-stone-400">
                              {idx + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate text-white">{track.title}</p>
                              <p className="text-xs text-stone-400 truncate">{track.subtitle}</p>
                            </div>
                            {track.durationHint && (
                              <span className="text-xs font-mono text-stone-400 tabular-nums">
                                {track.durationHint}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
