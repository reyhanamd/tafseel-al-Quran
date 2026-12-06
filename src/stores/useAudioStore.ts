import { create } from 'zustand';
import { AudioTrack, MergedAyah, Surah } from '@/lib/types';
import { getSurahBackground } from '@/lib/images';

export type RepeatMode = 'off' | 'all' | 'one';

interface AudioState {
  queue: AudioTrack[];
  currentIndex: number;
  queueContextTitle: string;
  isPlaying: boolean;
  isBuffering: boolean;
  isExpanded: boolean;
  currentTime: number;
  duration: number;
  seekTarget: number | null;
  playbackRate: number;
  volume: number;
  playbackMode: 'continuous' | 'ayah-by-ayah' | 'full-surah';
  repeatMode: RepeatMode;
  showTranslation: boolean;
  currentAyah: number;
  currentAyahNumber: number;

  // Actions
  playQuranSurah: (
    surah: Surah,
    ayahs: MergedAyah[],
    startAyahNumber?: number,
    mode?: 'continuous' | 'ayah-by-ayah' | 'full-surah',
    reciterLabel?: string
  ) => void;
  playTrackList: (tracks: AudioTrack[], startIndex?: number, contextTitle?: string) => void;
  togglePlayPause: () => void;
  setPlaying: (playing: boolean) => void;
  setBuffering: (buffering: boolean) => void;
  setExpanded: (expanded: boolean) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  selectTrackIndex: (index: number) => void;
  setProgress: (currentTime: number, duration: number) => void;
  seekTo: (time: number) => void;
  clearSeekTarget: () => void;
  setPlaybackRate: (rate: number) => void;
  setVolume: (vol: number) => void;
  cycleRepeatMode: () => void;
  setPlaybackMode: (mode: 'continuous' | 'ayah-by-ayah' | 'full-surah') => void;
  setShowTranslation: (show: boolean) => void;
  setCurrentAyah: (ayah: number) => void;
  setCurrentAyahNumber: (ayah: number) => void;
  closePlayer: () => void;
}

export const useAudioStore = create<AudioState>((set, get) => ({
  queue: [],
  currentIndex: 0,
  queueContextTitle: '',
  isPlaying: false,
  isBuffering: false,
  isExpanded: false,
  currentTime: 0,
  duration: 0,
  seekTarget: null,
  playbackRate: 1,
  volume: 1,
  playbackMode: 'continuous',
  repeatMode: 'off',
  showTranslation: true,
  currentAyah: 1,
  currentAyahNumber: 1,

  playQuranSurah: (
    surah,
    ayahs,
    startAyahNumber = 1,
    mode = 'continuous',
    reciterLabel = 'Mishary Rashid Alafasy'
  ) => {
    const artwork = getSurahBackground(surah.number);
    const tracks: AudioTrack[] = ayahs
      .filter((a) => Boolean(a.audio))
      .map((ayah) => ({
        id: `quran-${surah.number}-${ayah.numberInSurah}`,
        title: `${surah.englishName} · Ayah ${ayah.numberInSurah}`,
        subtitle: `${reciterLabel} · ${surah.name}`,
        arabicText: ayah.text,
        translationText: ayah.translation,
        footnotes: ayah.footnotes,
        audioUrl: ayah.audio,
        artworkUrl: artwork,
        surahNumber: surah.number,
        ayahNumber: ayah.numberInSurah,
        sourceLabel: `Surah ${surah.number}: ${surah.englishName}`,
      }));

    if (tracks.length === 0) return;

    const startIdx = Math.max(
      0,
      tracks.findIndex((t) => t.ayahNumber === startAyahNumber)
    );
    const activeTrack = tracks[startIdx];

    set({
      queue: tracks,
      currentIndex: startIdx,
      queueContextTitle: `Surah ${surah.englishName}`,
      playbackMode: mode,
      isPlaying: true,
      currentTime: 0,
      duration: 0,
      currentAyah: activeTrack.ayahNumber || 1,
      currentAyahNumber: activeTrack.ayahNumber || 1,
    });
  },

  playTrackList: (tracks, startIndex = 0, contextTitle = 'Islamic Audio Library') => {
    if (tracks.length === 0) return;
    const safeIdx = Math.max(0, Math.min(startIndex, tracks.length - 1));
    set({
      queue: tracks,
      currentIndex: safeIdx,
      queueContextTitle: contextTitle,
      playbackMode: 'continuous',
      isPlaying: true,
      currentTime: 0,
      duration: 0,
      currentAyah: tracks[safeIdx]?.ayahNumber || 0,
      currentAyahNumber: tracks[safeIdx]?.ayahNumber || 0,
    });
  },

  togglePlayPause: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setPlaying: (playing) => set({ isPlaying: playing }),
  setBuffering: (buffering) => set({ isBuffering: buffering }),
  setExpanded: (expanded) => set({ isExpanded: expanded }),

  nextTrack: () => {
    const { queue, currentIndex, repeatMode } = get();
    if (queue.length === 0) return;
    if (currentIndex < queue.length - 1) {
      const nextIdx = currentIndex + 1;
      const track = queue[nextIdx];
      set({
        currentIndex: nextIdx,
        currentTime: 0,
        isPlaying: true,
        currentAyah: track?.ayahNumber || 0,
        currentAyahNumber: track?.ayahNumber || 0,
      });
    } else if (repeatMode === 'all') {
      const track = queue[0];
      set({
        currentIndex: 0,
        currentTime: 0,
        isPlaying: true,
        currentAyah: track?.ayahNumber || 0,
        currentAyahNumber: track?.ayahNumber || 0,
      });
    } else {
      set({ isPlaying: false });
    }
  },

  prevTrack: () => {
    const { queue, currentIndex, currentTime } = get();
    if (queue.length === 0) return;
    if (currentTime > 3) {
      set({ seekTarget: 0, currentTime: 0 });
      return;
    }
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      const track = queue[prevIdx];
      set({
        currentIndex: prevIdx,
        currentTime: 0,
        isPlaying: true,
        currentAyah: track?.ayahNumber || 0,
        currentAyahNumber: track?.ayahNumber || 0,
      });
    }
  },

  selectTrackIndex: (index) => {
    const { queue } = get();
    if (index < 0 || index >= queue.length) return;
    const track = queue[index];
    set({
      currentIndex: index,
      currentTime: 0,
      isPlaying: true,
      currentAyah: track?.ayahNumber || 0,
      currentAyahNumber: track?.ayahNumber || 0,
    });
  },

  setProgress: (currentTime, duration) => set({ currentTime, duration }),
  seekTo: (time) => set({ seekTarget: time, currentTime: time }),
  clearSeekTarget: () => set({ seekTarget: null }),
  setPlaybackRate: (rate) => set({ playbackRate: rate }),
  setVolume: (vol) => set({ volume: vol }),

  cycleRepeatMode: () =>
    set((state) => ({
      repeatMode: state.repeatMode === 'off' ? 'all' : state.repeatMode === 'all' ? 'one' : 'off',
    })),

  setPlaybackMode: (mode) => set({ playbackMode: mode }),
  setShowTranslation: (show) => set({ showTranslation: show }),
  setCurrentAyah: (ayah) => set({ currentAyah: ayah, currentAyahNumber: ayah }),
  setCurrentAyahNumber: (ayah) => set({ currentAyahNumber: ayah, currentAyah: ayah }),

  closePlayer: () =>
    set({
      isPlaying: false,
      isExpanded: false,
      queue: [],
      currentIndex: 0,
      currentTime: 0,
      duration: 0,
    }),
}));
