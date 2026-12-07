"use client";

import React, { useEffect, useState } from 'react';
import {
  Video,
  Headphones,
  Play,
  Globe,
  Loader2,
  X,
  Download,
  User,
  Mic2,
  ChevronRight,
  Search,
  ChevronDown,
  Check,
  ExternalLink,
  Bookmark,
} from 'lucide-react';
import {
  fetchIslamHouseItems,
  fetchIslamHouseItemDetails,
  fetchIslamHouseWholeQuranRecitations,
  fetchIslamHouseRecitationDetail,
} from '@/lib/api';
import {
  IslamHouseItem,
  IslamHouseRecitationItem,
  IslamHouseRecitationDetail,
  AudioTrack,
} from '@/lib/types';
import { SURAH_BACKGROUNDS } from '@/lib/images';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
import { pushBackOverlay, dismissBackOverlay, clearOverlayEntryWithoutBack } from '@/lib/useBackNavigation';

const MEDIA_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'id', label: 'Bahasa Indonesia' },
];

type MediaTab = 'recitations' | 'audios' | 'videos';

export const MediaView = () => {
  const [activeTab, setActiveTab] = useState<MediaTab>('recitations');
  const [language, setLanguage] = useState('en');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [videos, setVideos] = useState<IslamHouseItem[]>([]);
  const [audios, setAudios] = useState<IslamHouseItem[]>([]);
  const [recitations, setRecitations] = useState<IslamHouseRecitationItem[]>([]);
  const [recitationCategoryId, setRecitationCategoryId] = useState<number>(364764);
  const [selectedRecitation, setSelectedRecitation] = useState<IslamHouseRecitationDetail | null>(null);
  const [loading, setLoading] = useState(false);

  const [activeVideo, setActiveVideo] = useState<{
    item: IslamHouseItem;
    mp4Url: string | null;
    fallbackUrl: string | null;
  } | null>(null);

  const [audioFallbackItem, setAudioFallbackItem] = useState<IslamHouseItem | null>(null);
  const [loadingItemId, setLoadingItemId] = useState<number | null>(null);
  const { playTrackList } = useAudioStore();
  const { isItemSaved, saveItem, removeSavedItem } = useBookmarkStore();
  const { desktopTab, mobileTab, activeSurah } = useAppStore();

  useEffect(() => {
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    if (!selectedRecitation) {
      clearOverlayEntryWithoutBack('media-reciter');
      return;
    }
    pushBackOverlay(
      'media-reciter',
      () => {
        setSelectedRecitation(null);
        setSearchQuery('');
      },
      { tab: currentTab, surahNumber: activeSurah?.number ?? null, collectionId: null }
    );
    return () => clearOverlayEntryWithoutBack('media-reciter');
  }, [selectedRecitation, activeSurah?.number, desktopTab, mobileTab]);

  useEffect(() => {
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    if (!activeVideo) {
      clearOverlayEntryWithoutBack('media-video-modal');
      return;
    }
    pushBackOverlay(
      'media-video-modal',
      () => setActiveVideo(null),
      { tab: currentTab, surahNumber: activeSurah?.number ?? null, collectionId: null }
    );
    return () => clearOverlayEntryWithoutBack('media-video-modal');
  }, [activeVideo, activeSurah?.number, desktopTab, mobileTab]);

  useEffect(() => {
    const currentTab =
      typeof window !== 'undefined' && window.innerWidth < 768 ? mobileTab : desktopTab;
    if (!audioFallbackItem) {
      clearOverlayEntryWithoutBack('media-audio-modal');
      return;
    }
    pushBackOverlay(
      'media-audio-modal',
      () => setAudioFallbackItem(null),
      { tab: currentTab, surahNumber: activeSurah?.number ?? null, collectionId: null }
    );
    return () => clearOverlayEntryWithoutBack('media-audio-modal');
  }, [audioFallbackItem, activeSurah?.number, desktopTab, mobileTab]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSelectedRecitation(null);

    if (activeTab === 'videos') {
      fetchIslamHouseItems('videos', language, page, 18)
        .then((res) => {
          if (!cancelled) {
            setVideos(res.data);
            setTotalPages(res.totalPages);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else if (activeTab === 'audios') {
      fetchIslamHouseItems('audios', language, page, 20)
        .then((res) => {
          if (!cancelled) {
            setAudios(res.data);
            setTotalPages(res.totalPages);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else {
      fetchIslamHouseWholeQuranRecitations(language, recitationCategoryId)
        .then((list) => {
          if (!cancelled) {
            setRecitations(list);
            setTotalPages(1);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    }

    return () => {
      cancelled = true;
    };
  }, [activeTab, language, page, recitationCategoryId]);

  const handleOpenVideo = async (item: IslamHouseItem) => {
    setLoadingItemId(item.id);
    const full =
      item.attachments && item.attachments.length > 0
        ? item
        : await fetchIslamHouseItemDetails(item.id, language);
    setLoadingItemId(null);

    const resolved = full || item;
    const attachments = resolved.attachments || [];
    const mp4Att = attachments.find(
      (a) =>
        a.extension_type?.toLowerCase().includes('mp4') ||
        a.url?.toLowerCase().includes('.mp4')
    );
    const anyUrl = mp4Att?.url || attachments[0]?.url || null;

    setActiveVideo({
      item: resolved,
      mp4Url: mp4Att?.url || null,
      fallbackUrl: anyUrl,
    });
  };

  const handlePlayAudioItem = async (item: IslamHouseItem, idx: number) => {
    setLoadingItemId(item.id);
    const full =
      item.attachments &&
      item.attachments.length > 0 &&
      item.num_attachments <= item.attachments.length
        ? item
        : await fetchIslamHouseItemDetails(item.id, language);
    setLoadingItemId(null);

    const target = full || item;
    const playableAudio = (target.attachments || []).filter((a) => {
      const ext = a.extension_type?.toLowerCase() || '';
      const url = a.url?.toLowerCase() || '';
      return (
        ext === 'mp3' ||
        ext === 'm4a' ||
        ext === 'ogg' ||
        ext === 'wav' ||
        url.endsWith('.mp3') ||
        url.endsWith('.m4a') ||
        url.endsWith('.ogg') ||
        url.endsWith('.wav')
      );
    });

    if (playableAudio.length === 0) {
      setAudioFallbackItem(target);
      return;
    }

    const speaker = target.prepared_by?.find((p) => p.title)?.title || 'IslamHouse Audio';
    const artwork = target.image || SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length];

    const tracks: AudioTrack[] = playableAudio.map((att, attIdx) => ({
      id: `ih-audio-${target.id}-${attIdx}`,
      title:
        playableAudio.length > 1
          ? att.description || `${target.title} · Part ${attIdx + 1}`
          : target.title,
      subtitle: speaker,
      translationText: target.description || target.full_description || '',
      audioUrl: att.url,
      artworkUrl: artwork,
      sourceLabel: target.title,
      durationHint: att.size,
    }));

    playTrackList(tracks, 0, target.title);
  };

  const handleOpenReciter = async (rec: IslamHouseRecitationItem) => {
    setLoadingItemId(rec.id);
    const detail = await fetchIslamHouseRecitationDetail(rec.id, language);
    setLoadingItemId(null);
    if (detail) {
      setSelectedRecitation(detail);
      setSearchQuery('');
    }
  };

  const handlePlayRecitationSurah = (detail: IslamHouseRecitationDetail, startIndex: number) => {
    const reciter =
      detail.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title || detail.title;

    const tracks: AudioTrack[] = detail.attachments
      .filter((a) => Boolean(a.url))
      .map((att, i) => ({
        id: `ih-quran-${detail.id}-${att.id || i}`,
        title: att.title || att.description || `Surah ${i + 1}`,
        subtitle: reciter,
        audioUrl: att.url,
        artworkUrl: SURAH_BACKGROUNDS[i % SURAH_BACKGROUNDS.length],
        sourceLabel: detail.title,
        durationHint: att.size,
      }));

    if (tracks.length > 0) {
      playTrackList(tracks, startIndex, detail.title);
    }
  };

  const handleToggleSaveMediaItem = async (
    item: IslamHouseItem,
    mediaType: 'videos' | 'audios'
  ) => {
    const saveId = `media-${mediaType}-${item.id}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const full =
      item.attachments && item.attachments.length > 0 && item.full_description
        ? item
        : (await fetchIslamHouseItemDetails(item.id, language)) || item;

    const speaker = full.prepared_by?.find((p) => p.title)?.title;
    const mp4Att = (full.attachments || []).find(
      (a) =>
        a.extension_type?.toLowerCase().includes('mp4') ||
        a.url?.toLowerCase().includes('.mp4')
    );
    const mp3Att = (full.attachments || []).find(
      (a) =>
        a.extension_type?.toLowerCase().includes('mp3') ||
        a.url?.toLowerCase().endsWith('.mp3')
    );

    saveItem({
      id: saveId,
      kind: 'media',
      sourceLabel:
        mediaType === 'videos'
          ? `Media · Islamic Videos (${language.toUpperCase()})`
          : `Media · Audio Lectures (${language.toUpperCase()})`,
      title: full.title,
      subtitle: speaker,
      bodyText: full.full_description || full.description,
      navPayload: {
        tab: 'media',
        mediaTab: mediaType,
        itemId: full.id,
        language,
        audioUrl: mp3Att?.url,
        videoUrl: mp4Att?.url,
        attachments: full.attachments,
      },
    });
  };

  const handleToggleSaveRecitation = async (rec: IslamHouseRecitationItem) => {
    const saveId = `media-recitation-${rec.id}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const detail =
      selectedRecitation?.id === rec.id
        ? selectedRecitation
        : await fetchIslamHouseRecitationDetail(rec.id, language);
    const reciterName =
      rec.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title ||
      'Master Reciter';
    saveItem({
      id: saveId,
      kind: 'media',
      sourceLabel: `Media · Qur'an Reciters (${language.toUpperCase()})`,
      title: rec.title,
      subtitle: reciterName,
      bodyText: detail
        ? `Complete ${detail.attachments.length}-Surah Qur'an recitation by ${reciterName}.`
        : `Qur'an recitation by ${reciterName}.`,
      navPayload: {
        tab: 'media',
        mediaTab: 'recitations',
        itemId: rec.id,
        language,
        audioUrl: detail?.attachments?.[0]?.url,
        attachments: detail?.attachments?.slice(0, 15).map((a) => ({
          url: a.url,
          extension_type: a.extension_type || 'mp3',
          size: a.size,
          description: a.title || a.description,
        })),
      },
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const activeLangLabel =
    MEDIA_LANGUAGES.find((l) => l.code === language)?.label || language.toUpperCase();

  const filteredRecitations = normalizedQuery
    ? recitations.filter((r) => {
        const reciterName =
          r.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title || '';
        return (
          r.title.toLowerCase().includes(normalizedQuery) ||
          reciterName.toLowerCase().includes(normalizedQuery)
        );
      })
    : recitations;

  const filteredRecitationSurahs = selectedRecitation
    ? selectedRecitation.attachments
        .map((att, idx) => ({ att, originalIdx: idx }))
        .filter(({ att }) => {
          if (!normalizedQuery) return true;
          const label = (att.title || att.description || '').toLowerCase();
          return label.includes(normalizedQuery);
        })
    : [];

  const filteredAudios = normalizedQuery
    ? audios.filter((a) => {
        const speaker = a.prepared_by?.find((p) => p.title)?.title || '';
        return (
          a.title.toLowerCase().includes(normalizedQuery) ||
          speaker.toLowerCase().includes(normalizedQuery) ||
          (a.description || '').toLowerCase().includes(normalizedQuery)
        );
      })
    : audios;

  const filteredVideos = normalizedQuery
    ? videos.filter(
        (v) =>
          v.title.toLowerCase().includes(normalizedQuery) ||
          (v.description || '').toLowerCase().includes(normalizedQuery)
      )
    : videos;

  return (
    <div className="flex-1 overflow-auto bg-brand-background pb-[180px] md:pb-28 relative h-full flex flex-col">
      {/* Compact Scrollable Header (scrolls naturally with content, never blocks reading space) */}
      <div className="bg-brand-background border-b border-stone-200/70 px-5 sm:px-6 pt-3 pb-1">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-3 pb-1.5">
            <h1 className="font-playfair text-lg sm:text-xl font-bold text-stone-900 truncate min-w-0">
              Media &amp; Recitations
            </h1>

            {/* Viewport-Safe Warm-Alabaster Language Menu */}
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
                    {MEDIA_LANGUAGES.map((l) => {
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
                { id: 'recitations', label: "Qur'an Reciters", icon: Mic2 },
                { id: 'audios', label: 'Audio Lectures', icon: Headphones },
                { id: 'videos', label: 'Videos', icon: Video },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id as MediaTab);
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
                placeholder={
                  selectedRecitation
                    ? 'Search Surah track...'
                    : activeTab === 'recitations'
                    ? 'Search reciters...'
                    : activeTab === 'audios'
                    ? 'Filter lectures...'
                    : 'Filter videos...'
                }
                className="w-full pl-5 pr-2 py-0.5 bg-transparent text-xs text-stone-900 placeholder:text-stone-400 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Open Content */}
      <div className="p-6 max-w-5xl mx-auto w-full flex-1">
        {activeTab === 'recitations' && !selectedRecitation && (
          <div className="flex flex-wrap gap-6 pb-4 mb-4 border-b border-stone-200/70">
            {[
              { id: 364764, label: "Whole Qur'an Recitations" },
              { id: 364777, label: "Teaching Qur'an (Children)" },
              { id: 364774, label: "Selected Qur'an Recitations" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setRecitationCategoryId(cat.id)}
                className={`text-xs font-medium pb-1 border-b-2 transition-colors ${
                  recitationCategoryId === cat.id
                    ? 'border-brand-accent text-stone-900 font-semibold'
                    : 'border-transparent text-stone-400 hover:text-stone-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
            <p className="text-sm text-stone-500">Loading authentic media...</p>
          </div>
        ) : activeTab === 'videos' ? (
          filteredVideos.length === 0 ? (
            <p className="text-center text-stone-500 py-16 text-sm">
              No videos found for this language or search.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
              {filteredVideos.map((vid, idx) => {
                const thumb = vid.image || SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length];
                const size = vid.attachments?.[0]?.size;
                const saved = isItemSaved(`media-videos-${vid.id}`);
                return (
                  <div key={vid.id} className="text-left group flex flex-col">
                    <button
                      type="button"
                      onClick={() => handleOpenVideo(vid)}
                      className="text-left block w-full"
                    >
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-stone-100 mb-3.5">
                        <img
                          src={thumb}
                          alt={vid.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <div className="w-11 h-11 rounded-full bg-white/90 text-stone-900 flex items-center justify-center shadow-lg">
                            {loadingItemId === vid.id ? (
                              <Loader2 size={18} className="animate-spin" />
                            ) : (
                              <Play size={18} fill="currentColor" className="ml-0.5" />
                            )}
                          </div>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-mono text-brand-accent">
                        Video {size ? `· ${size}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleSaveMediaItem(vid, 'videos')}
                        aria-label={saved ? 'Remove saved video' : 'Save video'}
                        className={`p-1 transition-colors ${
                          saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                        }`}
                      >
                        <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenVideo(vid)}
                      className="text-left"
                    >
                      <h3 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors line-clamp-2 mb-1.5">
                        {vid.title}
                      </h3>
                      {vid.description && (
                        <p className="text-xs text-stone-500 line-clamp-2">{vid.description}</p>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'audios' ? (
          filteredAudios.length === 0 ? (
            <p className="text-center text-stone-500 py-16 text-sm">
              No audio lectures found for this language or search.
            </p>
          ) : (
            <div className="divide-y divide-stone-200/70">
              {filteredAudios.map((aud, idx) => {
                const speaker = aud.prepared_by?.find((p) => p.title)?.title || 'IslamHouse Audio';
                const saved = isItemSaved(`media-audios-${aud.id}`);
                return (
                  <div key={aud.id} className="py-5 flex items-center gap-4 group">
                    {aud.image ? (
                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-stone-100">
                        <img
                          src={aud.image}
                          alt={aud.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center shrink-0">
                        <Headphones size={18} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-mono text-stone-400 truncate mb-0.5">
                        {aud.num_attachments || 1} Track{(aud.num_attachments || 1) > 1 ? 's' : ''} ·{' '}
                        {speaker}
                      </p>
                      <h3 className="font-playfair text-base md:text-lg font-bold text-stone-900 truncate">
                        {aud.title}
                      </h3>
                      {aud.description && (
                        <p className="text-xs text-stone-500 line-clamp-1 mt-0.5">
                          {aud.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSaveMediaItem(aud, 'audios')}
                      aria-label={saved ? 'Remove saved lecture' : 'Save lecture'}
                      className={`p-2 transition-colors shrink-0 ${
                        saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                      }`}
                    >
                      <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePlayAudioItem(aud, idx)}
                      aria-label={`Play ${aud.title}`}
                      className="w-10 h-10 rounded-full bg-brand-accent text-white flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity"
                    >
                      {loadingItemId === aud.id ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Play size={17} fill="currentColor" className="ml-0.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )
        ) : selectedRecitation ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200/70">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRecitation(null);
                    setSearchQuery('');
                    dismissBackOverlay('media-reciter');
                  }}
                  className="text-xs font-medium text-brand-accent hover:underline mb-2 block"
                >
                  ← All Reciters
                </button>
                <h2 className="font-playfair text-2xl font-bold text-stone-900">
                  {selectedRecitation.title}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  {selectedRecitation.attachments.length} Surah Recordings
                </p>
              </div>
              <button
                type="button"
                onClick={() => handlePlayRecitationSurah(selectedRecitation, 0)}
                className="px-5 py-2.5 rounded-full bg-brand-accent text-white text-xs font-semibold flex items-center gap-2 shrink-0 hover:opacity-95 transition-opacity"
              >
                <Play size={15} fill="currentColor" />
                <span>Play All</span>
              </button>
            </div>

            {filteredRecitationSurahs.length === 0 ? (
              <p className="text-center text-stone-500 py-12 text-sm">
                No Surah tracks match "{searchQuery}".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8">
                {filteredRecitationSurahs.map(({ att, originalIdx }) => (
                  <div
                    key={att.id || originalIdx}
                    className="py-3.5 border-b border-stone-200/60 flex items-center justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      onClick={() => handlePlayRecitationSurah(selectedRecitation, originalIdx)}
                      className="text-left min-w-0 flex-1 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-mono text-stone-400 tabular-nums">
                          #{originalIdx + 1} · {att.size}
                        </span>
                        <p className="font-medium text-stone-900 group-hover:text-brand-accent truncate mt-0.5 transition-colors">
                          {att.title || att.description}
                        </p>
                      </div>
                      <Play
                        size={15}
                        fill="currentColor"
                        className="text-stone-400 group-hover:text-brand-accent shrink-0 transition-colors"
                      />
                    </button>
                    {att.url && (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Download ${att.title || att.description}`}
                        className="p-1.5 text-stone-400 hover:text-brand-accent transition-colors shrink-0"
                      >
                        <Download size={14} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : filteredRecitations.length === 0 ? (
          <p className="text-center text-stone-500 py-16 text-sm">
            No reciters found matching "{searchQuery}".
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
            {filteredRecitations.map((rec) => {
              const reciterName =
                rec.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title ||
                'Master Reciter';
              const saved = isItemSaved(`media-recitation-${rec.id}`);
              return (
                <div
                  key={rec.id}
                  className="py-5 border-b border-stone-200/60 flex items-center justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenReciter(rec)}
                    className="text-left min-w-0 flex-1 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1">
                        <User size={13} className="text-brand-accent" />
                        <span className="truncate">{reciterName}</span>
                      </div>
                      <h3 className="font-playfair text-base font-bold text-stone-900 group-hover:text-brand-accent line-clamp-2 transition-colors">
                        {rec.title}
                      </h3>
                    </div>
                    <span className="text-stone-400 group-hover:text-brand-accent shrink-0 transition-colors">
                      {loadingItemId === rec.id ? (
                        <Loader2 size={16} className="animate-spin text-brand-accent" />
                      ) : (
                        <ChevronRight size={18} />
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSaveRecitation(rec)}
                    aria-label={saved ? 'Remove saved reciter' : 'Save reciter'}
                    className={`p-2 transition-colors shrink-0 ${
                      saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                    }`}
                  >
                    <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab !== 'recitations' && totalPages > 1 && (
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

      {/* Video Theater Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 md:p-8"
          onClick={() => {
            setActiveVideo(null);
            dismissBackOverlay('media-video-modal');
          }}
        >
          <div
            className="bg-[#181512] text-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 className="font-playfair text-lg md:text-xl font-medium truncate pr-4">
                {activeVideo.item.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActiveVideo(null);
                  dismissBackOverlay('media-video-modal');
                }}
                aria-label="Close video"
                className="p-2 text-stone-400 hover:text-white shrink-0"
              >
                <X size={20} />
              </button>
            </div>
            {activeVideo.mp4Url ? (
              <div className="bg-black aspect-video w-full">
                <video
                  src={activeVideo.mp4Url}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full"
                />
              </div>
            ) : (
              <div className="bg-stone-900 aspect-video w-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                <p className="text-sm text-stone-300">
                  Direct inline MP4 stream is not provided for this video entry.
                </p>
                {activeVideo.fallbackUrl && (
                  <a
                    href={activeVideo.fallbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 bg-brand-accent text-white px-5 py-2.5 rounded-full text-xs font-semibold"
                  >
                    <ExternalLink size={14} />
                    <span>Open Video Source</span>
                  </a>
                )}
              </div>
            )}
            <div className="p-6 space-y-3">
              {activeVideo.item.description && (
                <p className="text-sm text-stone-300 leading-relaxed">
                  {activeVideo.item.description}
                </p>
              )}
              {activeVideo.fallbackUrl && (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-stone-400">Source: IslamHouse Media</span>
                  <a
                    href={activeVideo.fallbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-medium text-brand-accent hover:underline"
                  >
                    <Download size={14} />
                    <span>Open / Download Video</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Non-MP3 Audio Attachment Modal (clean fallback if an audio entry has PDF/ZIP/WMA files) */}
      {audioFallbackItem && (
        <div
          className="fixed inset-0 z-[90] bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            setAudioFallbackItem(null);
            dismissBackOverlay('media-audio-modal');
          }}
        >
          <div
            className="bg-brand-background rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-brand-accent">
                  Audio Attachments
                </p>
                <h3 className="font-playfair text-xl font-bold text-stone-900">
                  {audioFallbackItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAudioFallbackItem(null);
                  dismissBackOverlay('media-audio-modal');
                }}
                aria-label="Close"
                className="p-1.5 text-stone-400 hover:text-stone-900"
              >
                <X size={18} />
              </button>
            </div>
            <div className="divide-y divide-stone-200/60 max-h-72 overflow-y-auto">
              {(audioFallbackItem.attachments || []).map((att, i) => (
                <a
                  key={i}
                  href={att.url}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 flex items-center justify-between gap-3 text-xs hover:text-brand-accent transition-colors"
                >
                  <span className="font-medium text-stone-800 truncate">
                    {att.description || audioFallbackItem.title}
                  </span>
                  <span className="font-mono text-brand-accent shrink-0 inline-flex items-center gap-1">
                    {att.extension_type} · {att.size} <Download size={12} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
