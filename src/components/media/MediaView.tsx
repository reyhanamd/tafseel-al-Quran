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
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  ExternalLink,
  Bookmark,
  FileText,
  Layers,
} from 'lucide-react';
import {
  fetchIslamHouseItems,
  fetchIslamHouseItemDetails,
  fetchIslamHouseWholeQuranRecitations,
  fetchIslamHouseRecitationDetail,
} from '@/lib/api';
import {
  IslamHouseAttachment,
  IslamHouseItem,
  IslamHouseRecitationItem,
  IslamHouseRecitationDetail,
  AudioTrack,
} from '@/lib/types';
import { SURAH_BACKGROUNDS } from '@/lib/images';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
import { InPagePdfViewer } from '@/components/library/InPagePdfViewer';
import {
  pushBackOverlay,
  dismissBackOverlay,
  clearOverlayEntryWithoutBack,
} from '@/lib/useBackNavigation';

const MEDIA_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية (Arabic)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ru', label: 'Русский' },
  { code: 'fa', label: 'فارسی' },
  { code: 'pt', label: 'Português' },
  { code: 'bs', label: 'Bosanski' },
];

type MediaTab = 'recitations' | 'audios' | 'videos' | 'all';
type AllMediaFilter = 'all' | 'mp4' | 'mp3' | 'pdf';

function isMp4Attachment(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('mp4') || url.includes('.mp4');
}

function isAudioAttachment(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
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
}

function isPdfAttachment(att: IslamHouseAttachment): boolean {
  const ext = att.extension_type?.toLowerCase() || '';
  const url = att.url?.toLowerCase() || '';
  return ext.includes('pdf') || url.includes('.pdf');
}

export const MediaView = () => {
  const [activeTab, setActiveTab] = useState<MediaTab>('recitations');
  const [language, setLanguage] = useState('en');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);

  const [videos, setVideos] = useState<IslamHouseItem[]>([]);
  const [audios, setAudios] = useState<IslamHouseItem[]>([]);
  const [allMedia, setAllMedia] = useState<IslamHouseItem[]>([]);
  const [allFilter, setAllFilter] = useState<AllMediaFilter>('all');

  const [recitations, setRecitations] = useState<IslamHouseRecitationItem[]>([]);
  const [recitationCategoryId, setRecitationCategoryId] = useState<number>(364764);
  const [selectedRecitation, setSelectedRecitation] = useState<IslamHouseRecitationDetail | null>(null);
  const [inlineReciterPreview, setInlineReciterPreview] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  // Inline item preview expansion (MP4 / MP3 / PDF right inside page without leaving or opening modals)
  const [expandedItemIds, setExpandedItemIds] = useState<Record<number, boolean>>({});
  const [itemDetailsCache, setItemDetailsCache] = useState<Record<number, IslamHouseItem>>({});
  const [inlineVideoUrls, setInlineVideoUrls] = useState<Record<number, string>>({});
  const [inlinePdfUrls, setInlinePdfUrls] = useState<Record<number, string | null>>({});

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
        setInlineReciterPreview(null);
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
    setInlineReciterPreview(null);
    setExpandedItemIds({});
    setInlineVideoUrls({});
    setInlinePdfUrls({});

    if (activeTab === 'videos') {
      fetchIslamHouseItems('videos', language, page, 24)
        .then((res) => {
          if (!cancelled) {
            setVideos(res.data);
            setTotalPages(res.totalPages);
            setTotalItems(res.totalItems);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else if (activeTab === 'audios') {
      fetchIslamHouseItems('audios', language, page, 25)
        .then((res) => {
          if (!cancelled) {
            setAudios(res.data);
            setTotalPages(res.totalPages);
            setTotalItems(res.totalItems);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else if (activeTab === 'all') {
      fetchIslamHouseItems('showall', language, page, 25)
        .then((res) => {
          if (!cancelled) {
            setAllMedia(res.data);
            setTotalPages(res.totalPages);
            setTotalItems(res.totalItems);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    } else {
      fetchIslamHouseWholeQuranRecitations(language, recitationCategoryId)
        .then((list) => {
          if (!cancelled) {
            setRecitations(list);
            setTotalPages(1);
            setTotalItems(list.length);
          }
        })
        .finally(() => !cancelled && setLoading(false));
    }

    return () => {
      cancelled = true;
    };
  }, [activeTab, language, page, recitationCategoryId]);

  const handleAppendNextPage = async () => {
    if (activeTab === 'recitations' || page >= totalPages || loadingMore) return;
    const nextPage = page + 1;
    const type = activeTab === 'all' ? 'showall' : activeTab;
    const limit = activeTab === 'videos' ? 24 : 25;
    setLoadingMore(true);
    try {
      const res = await fetchIslamHouseItems(type, language, nextPage, limit);
      const mergeUnique = (prev: IslamHouseItem[], next: IslamHouseItem[]) =>
        Array.from(new Map([...prev, ...next].map((x) => [x.id, x])).values());

      if (activeTab === 'videos') setVideos((p) => mergeUnique(p, res.data));
      if (activeTab === 'audios') setAudios((p) => mergeUnique(p, res.data));
      if (activeTab === 'all') setAllMedia((p) => mergeUnique(p, res.data));
      setPage(nextPage);
      setTotalPages(res.totalPages);
      setTotalItems(res.totalItems);
    } finally {
      setLoadingMore(false);
    }
  };

  const resolveFullItem = async (item: IslamHouseItem): Promise<IslamHouseItem> => {
    if (itemDetailsCache[item.id]) return itemDetailsCache[item.id];
    if (
      item.attachments &&
      item.attachments.length > 0 &&
      item.num_attachments <= item.attachments.length
    ) {
      return item;
    }
    setLoadingItemId(item.id);
    const full = await fetchIslamHouseItemDetails(item.id, language);
    setLoadingItemId(null);
    const resolved = full || item;
    setItemDetailsCache((prev) => ({ ...prev, [item.id]: resolved }));
    return resolved;
  };

  const handleToggleInlinePreview = async (item: IslamHouseItem) => {
    const currentlyOpen = Boolean(expandedItemIds[item.id]);
    if (currentlyOpen) {
      setExpandedItemIds((prev) => ({ ...prev, [item.id]: false }));
      return;
    }

    const resolved = await resolveFullItem(item);
    setExpandedItemIds((prev) => ({ ...prev, [item.id]: true }));

    const mp4Att = (resolved.attachments || []).find(isMp4Attachment);
    if (mp4Att?.url) {
      setInlineVideoUrls((prev) => ({ ...prev, [item.id]: mp4Att.url }));
    }
  };

  const handleOpenVideo = async (item: IslamHouseItem) => {
    const resolved = await resolveFullItem(item);
    const attachments = resolved.attachments || [];
    const mp4Att = attachments.find(isMp4Attachment);
    const anyUrl = mp4Att?.url || attachments[0]?.url || null;

    setActiveVideo({
      item: resolved,
      mp4Url: mp4Att?.url || null,
      fallbackUrl: anyUrl,
    });
  };

  const handlePlayAudioItem = async (item: IslamHouseItem, idx: number) => {
    const target = await resolveFullItem(item);
    const playableAudio = (target.attachments || []).filter(isAudioAttachment);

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
      setInlineReciterPreview(null);
      setSearchQuery('');
    }
  };

  const handlePlayRecitationSurah = (detail: IslamHouseRecitationDetail, startIndex: number) => {
    const reciter =
      detail.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title || detail.title;

    const validAtts = detail.attachments.filter((a) => Boolean(a.url));
    const clicked = validAtts[startIndex];
    if (clicked?.url) {
      setInlineReciterPreview({
        title: clicked.title || clicked.description || `Surah ${startIndex + 1}`,
        url: clicked.url,
      });
    }

    const tracks: AudioTrack[] = validAtts.map((att, i) => ({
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
    mediaType: 'videos' | 'audios' | 'all'
  ) => {
    const saveId = `media-${mediaType}-${item.id}`;
    if (isItemSaved(saveId)) {
      removeSavedItem(saveId);
      return;
    }
    const full = await resolveFullItem(item);
    const speaker = full.prepared_by?.find((p) => p.title)?.title;
    const mp4Att = (full.attachments || []).find(isMp4Attachment);
    const mp3Att = (full.attachments || []).find(isAudioAttachment);

    saveItem({
      id: saveId,
      kind: 'media',
      sourceLabel:
        mediaType === 'videos'
          ? `Media · Islamic Videos (${language.toUpperCase()})`
          : mediaType === 'audios'
          ? `Media · Audio Lectures (${language.toUpperCase()})`
          : `Media · All Archive (${language.toUpperCase()})`,
      title: full.title,
      subtitle: speaker,
      bodyText: full.full_description || full.description,
      navPayload: {
        tab: 'media',
        mediaTab: mediaType === 'all' ? (mp4Att ? 'videos' : 'audios') : mediaType,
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

  const renderInlineAttachments = (rawItem: IslamHouseItem) => {
    const item = itemDetailsCache[rawItem.id] || rawItem;
    const atts = item.attachments || [];
    const activePdfUrl = inlinePdfUrls[rawItem.id] || null;
    const isFetching = loadingItemId === rawItem.id && atts.length === 0;

    if (isFetching) {
      return (
        <div className="flex items-center gap-2 text-xs text-stone-500 py-3">
          <Loader2 size={14} className="animate-spin text-brand-accent" />
          <span>Loading all MP3, MP4 &amp; PDF files...</span>
        </div>
      );
    }

    if (atts.length === 0) {
      return (
        <p className="text-xs text-stone-500 py-2">
          No direct downloadable or playable attachments provided for this entry.
        </p>
      );
    }

    return (
      <div className="space-y-3 pt-3 border-t border-stone-200/70">
        {inlineVideoUrls[rawItem.id] && (
          <div className="rounded-xl overflow-hidden bg-black aspect-video w-full max-w-2xl shadow-sm">
            <video
              key={inlineVideoUrls[rawItem.id]}
              src={inlineVideoUrls[rawItem.id]}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full"
            />
          </div>
        )}

        <div className="divide-y divide-stone-200/60">
          {atts.map((att, idx) => {
            const mp4 = isMp4Attachment(att);
            const audio = isAudioAttachment(att);
            const pdf = isPdfAttachment(att);
            const isActivePdf = activePdfUrl === att.url;

            return (
              <div key={idx} className="py-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-stone-800 truncate min-w-0 flex-1">
                    {att.description || item.title}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {mp4 && att.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setInlineVideoUrls((prev) => ({ ...prev, [rawItem.id]: att.url }))
                        }
                        className="font-semibold text-brand-accent hover:text-stone-900"
                      >
                        Load MP4 Above
                      </button>
                    )}
                    {pdf && att.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setInlinePdfUrls((prev) => ({
                            ...prev,
                            [rawItem.id]: isActivePdf ? null : att.url,
                          }))
                        }
                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900"
                      >
                        <FileText size={12} />
                        <span>{isActivePdf ? 'Hide PDF' : 'Preview PDF'}</span>
                      </button>
                    )}
                    {att.url && (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-stone-600 hover:text-brand-accent"
                      >
                        <span>
                          {att.extension_type} · {att.size}
                        </span>
                        <Download size={12} />
                      </a>
                    )}
                  </div>
                </div>

                {audio && att.url && (
                  <audio controls preload="none" src={att.url} className="w-full h-9" />
                )}

                {pdf && isActivePdf && att.url && (
                  <InPagePdfViewer
                    url={att.url}
                    title={att.description || item.title}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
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

  const filteredAllMedia = allMedia.filter((item) => {
    if (allFilter !== 'all') {
      const t = (item.type || '').toLowerCase();
      const atts = item.attachments || [];
      if (allFilter === 'mp4') {
        if (t !== 'videos' && !atts.some(isMp4Attachment)) return false;
      } else if (allFilter === 'mp3') {
        if (t !== 'audios' && !atts.some(isAudioAttachment)) return false;
      } else if (allFilter === 'pdf') {
        if (t !== 'books' && t !== 'articles' && t !== 'khotab' && !atts.some(isPdfAttachment)) {
          return false;
        }
      }
    }
    if (!normalizedQuery) return true;
    const speaker = item.prepared_by?.find((p) => p.title)?.title || '';
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      speaker.toLowerCase().includes(normalizedQuery) ||
      (item.description || '').toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="flex-1 overflow-y-auto bg-brand-background relative">
      {/* Compact Scrollable Header (scrolls naturally with content, never blocks reading space) */}
      <div className="bg-brand-background border-b border-stone-200/70 px-5 sm:px-6 pt-3 pb-1">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between gap-3 pb-1.5">
            <div className="flex items-baseline gap-3 min-w-0">
              <h1 className="font-playfair text-lg sm:text-xl font-bold text-stone-900 truncate min-w-0">
                Media &amp; Recitations
              </h1>
              {totalItems > 0 && (
                <span className="text-[11px] font-mono text-stone-400 tabular-nums shrink-0 hidden sm:inline">
                  {totalItems.toLocaleString()} items
                </span>
              )}
            </div>

            {/* Viewport-Safe Warm-Alabaster Language Menu */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-brand-accent border-b border-stone-200 pb-0.5 transition-colors max-w-[150px]"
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
                { id: 'audios', label: 'Audio Lectures (MP3)', icon: Headphones },
                { id: 'videos', label: 'Videos (MP4)', icon: Video },
                { id: 'all', label: 'All Archive', icon: Layers },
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
                    ? 'Filter MP3 lectures...'
                    : activeTab === 'videos'
                    ? 'Filter MP4 videos...'
                    : 'Filter all media...'
                }
                className="w-full pl-5 pr-2 py-0.5 bg-transparent text-xs text-stone-900 placeholder:text-stone-400 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Open Content */}
      <div className="px-6 pt-6 pb-60 md:pb-48 max-w-5xl mx-auto w-full">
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

        {activeTab === 'all' && (
          <div className="flex flex-wrap gap-5 pb-4 mb-4 border-b border-stone-200/70">
            {[
              { id: 'all', label: 'All Types' },
              { id: 'mp4', label: 'MP4 Videos' },
              { id: 'mp3', label: 'MP3 Audios' },
              { id: 'pdf', label: 'PDFs & Books' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAllFilter(f.id as AllMediaFilter)}
                className={`text-xs font-medium pb-1 border-b-2 transition-colors ${
                  allFilter === f.id
                    ? 'border-brand-accent text-stone-900 font-semibold'
                    : 'border-transparent text-stone-400 hover:text-stone-900'
                }`}
              >
                {f.label}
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
                const resolvedVid = itemDetailsCache[vid.id] || vid;
                const thumb = vid.image || SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length];
                const directMp4 = (resolvedVid.attachments || []).find(isMp4Attachment);
                const size = directMp4?.size || resolvedVid.attachments?.[0]?.size;
                const saved = isItemSaved(`media-videos-${vid.id}`);
                const isInlineOpen = Boolean(expandedItemIds[vid.id]);
                const activeInlineMp4 = inlineVideoUrls[vid.id] || directMp4?.url;

                return (
                  <div key={vid.id} className="text-left group flex flex-col">
                    {isInlineOpen && activeInlineMp4 ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black mb-3.5 shadow-sm">
                        <video
                          src={activeInlineMp4}
                          controls
                          playsInline
                          autoPlay
                          className="w-full h-full"
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleInlinePreview(vid)}
                        className="text-left block w-full"
                      >
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-stone-100 mb-3.5">
                          <img
                            src={thumb}
                            alt={vid.title}
                            loading="lazy"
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
                    )}

                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-mono text-brand-accent">
                        MP4 Video {size ? `· ${size}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleInlinePreview(vid)}
                          className="text-[11px] font-medium text-stone-500 hover:text-brand-accent"
                        >
                          {isInlineOpen ? 'Hide Preview' : 'Preview Here'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenVideo(vid)}
                          className="text-[11px] font-medium text-stone-500 hover:text-brand-accent"
                        >
                          Theater
                        </button>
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
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleInlinePreview(vid)}
                      className="text-left"
                    >
                      <h3 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors line-clamp-2 mb-1.5">
                        {vid.title}
                      </h3>
                      {vid.description && (
                        <p className="text-xs text-stone-500 line-clamp-2">{vid.description}</p>
                      )}
                    </button>

                    {isInlineOpen && (
                      <div className="mt-3 text-xs space-y-2">
                        {(resolvedVid.attachments || []).map((att, attIdx) => (
                          <div
                            key={attIdx}
                            className="flex items-center justify-between gap-2 py-1.5 border-t border-stone-200/60"
                          >
                            <span className="truncate text-stone-700">
                              {att.description || vid.title}
                            </span>
                            {att.url && (
                              <a
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-brand-accent shrink-0 hover:underline"
                              >
                                <span>
                                  {att.extension_type} · {att.size}
                                </span>
                                <Download size={12} />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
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
                const resolvedAud = itemDetailsCache[aud.id] || aud;
                const speaker = aud.prepared_by?.find((p) => p.title)?.title || 'IslamHouse Audio';
                const saved = isItemSaved(`media-audios-${aud.id}`);
                const isExpanded = Boolean(expandedItemIds[aud.id]);
                const firstMp3 = (resolvedAud.attachments || []).find(isAudioAttachment);

                return (
                  <div key={aud.id} className="py-5 space-y-3">
                    <div className="flex items-center gap-4 group">
                      {aud.image ? (
                        <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-stone-100">
                          <img
                            src={aud.image}
                            alt={aud.title}
                            loading="lazy"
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
                        onClick={() => handleToggleInlinePreview(aud)}
                        className="text-xs font-semibold text-brand-accent hover:text-stone-900 transition-colors shrink-0 inline-flex items-center gap-1"
                      >
                        <span className="hidden sm:inline">
                          {isExpanded ? 'Hide MP3s' : 'Preview MP3'}
                        </span>
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </button>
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

                    {/* Direct MP3 player visible immediately if single attachment returned by list API */}
                    {!isExpanded && firstMp3?.url && (
                      <audio
                        controls
                        preload="none"
                        src={firstMp3.url}
                        className="w-full h-9"
                      />
                    )}

                    {isExpanded && renderInlineAttachments(aud)}
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'all' ? (
          filteredAllMedia.length === 0 ? (
            <p className="text-center text-stone-500 py-16 text-sm">
              No items found for this filter or language.
            </p>
          ) : (
            <div className="divide-y divide-stone-200/70">
              {filteredAllMedia.map((item, idx) => {
                const speaker = item.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
                const isExpanded = Boolean(expandedItemIds[item.id]);
                const saved = isItemSaved(`media-all-${item.id}`);
                const resolvedItem = itemDetailsCache[item.id] || item;
                const firstMp3 = (resolvedItem.attachments || []).find(isAudioAttachment);
                const firstMp4 = (resolvedItem.attachments || []).find(isMp4Attachment);

                return (
                  <article key={item.id} className="py-5 space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[11px] font-mono uppercase tracking-wider text-brand-accent">
                          {item.type} · {speaker} · {item.num_attachments || 1} file
                          {(item.num_attachments || 1) !== 1 ? 's' : ''}
                        </p>
                        <h3 className="font-playfair text-lg font-bold text-stone-900">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 max-w-3xl">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {firstMp3 && (
                          <button
                            type="button"
                            onClick={() => handlePlayAudioItem(item, idx)}
                            aria-label={`Play ${item.title}`}
                            className="p-2 rounded-full bg-brand-accent/10 text-brand-accent hover:bg-brand-accent hover:text-white transition-colors"
                          >
                            <Play size={14} fill="currentColor" />
                          </button>
                        )}
                        {firstMp4 && (
                          <button
                            type="button"
                            onClick={() => handleOpenVideo(item)}
                            className="text-xs font-medium text-stone-600 hover:text-brand-accent"
                          >
                            Theater
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleInlinePreview(item)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-accent hover:text-stone-900"
                        >
                          <span>{isExpanded ? 'Hide Preview' : 'Preview All'}</span>
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSaveMediaItem(item, 'all')}
                          aria-label={saved ? 'Remove saved item' : 'Save item'}
                          className={`p-1.5 transition-colors ${
                            saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                          }`}
                        >
                          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>

                    {isExpanded && renderInlineAttachments(item)}
                  </article>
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
                    setInlineReciterPreview(null);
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
                  {selectedRecitation.attachments.length} Surah Recordings (MP3)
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

            {/* Inline MP3 Preview Player inside Reciter page */}
            {inlineReciterPreview && (
              <div className="pb-5 border-b border-stone-200/70 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-900">
                    Playing Inline: {inlineReciterPreview.title}
                  </span>
                  <a
                    href={inlineReciterPreview.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-brand-accent hover:underline font-mono"
                  >
                    <Download size={12} />
                    <span>Download MP3</span>
                  </a>
                </div>
                <audio
                  key={inlineReciterPreview.url}
                  src={inlineReciterPreview.url}
                  controls
                  autoPlay
                  className="w-full h-10"
                />
              </div>
            )}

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

        {/* Full Page Navigation + Jump + Append across ALL MP3 / MP4 / Archive pages */}
        {activeTab !== 'recitations' && totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-10 border-t border-stone-200/70 mt-6">
            <div className="flex items-center gap-5 text-xs font-medium">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="text-stone-700 hover:text-brand-accent disabled:opacity-35"
              >
                ← Prev Page
              </button>
              <span className="font-mono text-stone-500 tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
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
                  if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
                    setPage(num);
                    setJumpPageInput('');
                  }
                }}
                className="flex items-center gap-2 text-xs"
              >
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  placeholder={`Go to 1-${totalPages}`}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  className="w-28 py-1 bg-transparent border-b border-stone-300 focus:border-brand-accent outline-none text-stone-800 font-mono text-xs"
                />
                <button type="submit" className="text-brand-accent font-medium hover:underline">
                  Go
                </button>
              </form>

              {page < totalPages && (
                <button
                  type="button"
                  onClick={handleAppendNextPage}
                  disabled={loadingMore}
                  className="text-brand-accent hover:text-stone-900 border-b border-brand-accent/40 pb-0.5 font-medium text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {loadingMore && <Loader2 size={13} className="animate-spin" />}
                  <span>{loadingMore ? 'Loading...' : 'Append More'}</span>
                </button>
              )}
            </div>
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

      {/* Non-MP3 Audio Attachment Modal */}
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
