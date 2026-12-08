"use client";

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Video,
  Headphones,
  Play,
  Loader2,
  X,
  Download,
  User,
  Mic2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Search,
  ExternalLink,
  Bookmark,
  FileText,
  Layers,
  Languages,
  Film,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  translateTextToHinglish,
  translateTextToLanguage,
  ISLAMHOUSE_SUPPORTED_LANGS,
  resolveIslamHouseLang,
} from '@/lib/hinglish';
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
import { APP_IMAGES, SURAH_BACKGROUNDS } from '@/lib/images';
import { useAudioStore } from '@/stores/useAudioStore';
import { useBookmarkStore } from '@/stores/useBookmarkStore';
import { useAppStore } from '@/stores/useAppStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { GlobalLanguagePicker } from '@/components/layout/GlobalLanguagePicker';
import { InPagePdfViewer } from '@/components/library/InPagePdfViewer';
import {
  pushBackOverlay,
  dismissBackOverlay,
  clearOverlayEntryWithoutBack,
} from '@/lib/useBackNavigation';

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
  const [hinglishOverrides, setHinglishOverrides] = useState<
    Record<string, { title?: string; subtitle?: string; description?: string }>
  >({});
  const [loadingHinglishKeys, setLoadingHinglishKeys] = useState<Record<string, boolean>>({});
  const { playTrackList } = useAudioStore();
  const { isItemSaved, saveItem, removeSavedItem } = useBookmarkStore();
  const {
    desktopTab,
    mobileTab,
    activeSurah,
    appLanguage,
    setDesktopTab,
    setMobileTab,
    setActiveSurah,
  } = useAppStore();
  const language = resolveIslamHouseLang(appLanguage);

  const handleBackHome = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab('discover');
    setMobileTab('discover');
  };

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

  // Auto-translate media lists when appLanguage isn't natively returned by IslamHouse
  useEffect(() => {
    if (ISLAMHOUSE_SUPPORTED_LANGS.has(appLanguage)) return;
    let cancelled = false;
    (async () => {
      if (activeTab === 'recitations') {
        if (selectedRecitation) {
          const rKey = `rec-${appLanguage}-${selectedRecitation.id}`;
          if (!hinglishOverrides[rKey]) {
            const tH = await translateTextToLanguage(selectedRecitation.title, appLanguage, 'en');
            if (!cancelled && tH) {
              setHinglishOverrides((prev) => ({ ...prev, [rKey]: { title: tH } }));
            }
          }
          return;
        }
        for (const rec of recitations.slice(0, 24)) {
          if (cancelled) return;
          const rKey = `rec-${appLanguage}-${rec.id}`;
          if (hinglishOverrides[rKey]) continue;
          const reciterName =
            rec.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title ||
            'Master Reciter';
          const [tH, sH] = await Promise.all([
            translateTextToLanguage(rec.title, appLanguage, 'en'),
            translateTextToLanguage(reciterName, appLanguage, 'en'),
          ]);
          if (!cancelled) {
            setHinglishOverrides((prev) => ({
              ...prev,
              [rKey]: { title: tH || undefined, subtitle: sH || undefined },
            }));
          }
        }
        return;
      }

      const list =
        activeTab === 'videos' ? videos : activeTab === 'audios' ? audios : allMedia;
      for (const item of list) {
        if (cancelled) return;
        const hKey = `media-${appLanguage}-${item.id}`;
        if (hinglishOverrides[hKey]) continue;
        const speaker = item.prepared_by?.find((p) => p.title)?.title || '';
        const [tH, dH, sH] = await Promise.all([
          translateTextToLanguage(item.title, appLanguage, 'en'),
          item.description
            ? translateTextToLanguage(item.description, appLanguage, 'en')
            : Promise.resolve(''),
          speaker ? translateTextToLanguage(speaker, appLanguage, 'en') : Promise.resolve(''),
        ]);
        if (!cancelled) {
          setHinglishOverrides((prev) => ({
            ...prev,
            [hKey]: {
              title: tH || undefined,
              description: dH || undefined,
              subtitle: sH || undefined,
            },
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, appLanguage, videos, audios, allMedia, recitations, selectedRecitation]);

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

  const handleToggleHinglish = async (
    key: string,
    buildTranslation: () => Promise<{ title?: string; subtitle?: string; description?: string }>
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

  const handlePlayAudioItem = async (item: IslamHouseItem, idx: number) => {
    const target = await resolveFullItem(item);
    const playableAudio = (target.attachments || []).filter(isAudioAttachment);

    if (playableAudio.length === 0) {
      setAudioFallbackItem(target);
      return;
    }

    const hOver = hinglishOverrides[`media-${appLanguage}-${item.id}`];
    const displayTitle = hOver?.title || target.title;
    const speaker = hOver?.subtitle || target.prepared_by?.find((p) => p.title)?.title || 'IslamHouse Audio';
    const artwork = target.image || SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length];

    const tracks: AudioTrack[] = playableAudio.map((att, attIdx) => ({
      id: `ih-audio-${target.id}-${attIdx}`,
      title:
        playableAudio.length > 1
          ? att.description || `${displayTitle} · Part ${attIdx + 1}`
          : displayTitle,
      subtitle: speaker,
      translationText: hOver?.description || target.description || target.full_description || '',
      audioUrl: att.url,
      artworkUrl: artwork,
      sourceLabel: displayTitle,
      durationHint: att.size,
    }));

    playTrackList(tracks, 0, displayTitle);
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
        <div className="mt-3 p-4 rounded-xl bg-stone-50/80 border border-stone-200/70 flex items-center gap-2 text-xs text-stone-500">
          <Loader2 size={14} className="animate-spin text-brand-accent" />
          <span>Loading all MP3, MP4 &amp; PDF files...</span>
        </div>
      );
    }

    if (atts.length === 0) {
      return (
        <div className="mt-3 p-4 rounded-xl bg-stone-50/80 border border-stone-200/70">
          <p className="text-xs text-stone-500">
            No direct downloadable or playable attachments provided for this entry.
          </p>
        </div>
      );
    }

    return (
      <div className="mt-3 p-4 sm:p-5 rounded-xl bg-stone-50/80 border border-stone-200/70 space-y-4">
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
              <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-stone-800 truncate min-w-0 flex-1">
                    {att.description || item.title}
                  </span>
                  <div className="flex items-center gap-4 shrink-0">
                    {mp4 && att.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setInlineVideoUrls((prev) => ({ ...prev, [rawItem.id]: att.url }))
                        }
                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap"
                      >
                        <Film size={13} />
                        <span>Play Above</span>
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
                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap"
                      >
                        <FileText size={13} />
                        <span>{isActivePdf ? 'Hide PDF' : 'Preview PDF'}</span>
                      </button>
                    )}
                    {att.url && (
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-stone-500 hover:text-brand-accent whitespace-nowrap"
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
    <div className="flex-1 overflow-y-auto bg-brand-background pb-60 md:pb-48 relative">
      <div className="max-w-4xl mx-auto px-6 md:px-10 pt-8 md:pt-12">
        {/* Clean Editorial Header (matching Surahs, Qur'an PDFs & Saved) */}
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
            <GlobalLanguagePicker onLanguageChange={() => setPage(1)} />
          </div>

          <p className="font-amiri text-2xl text-brand-accent mb-1">الإعلام والتلاوات</p>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tracking-tight">
                Media &amp; Recitations
              </h1>
              <p className="text-sm text-stone-500 mt-1">
                Listen to complete Qur&apos;an reciters, multilingual MP3 lectures, and educational Islamic videos.
              </p>
            </div>
            {totalItems > 0 && (
              <span className="text-xs font-mono text-stone-400 tabular-nums shrink-0">
                {totalItems.toLocaleString()} Items
                {activeTab !== 'recitations' && totalPages > 1 ? ` · Page ${page}/${totalPages}` : ''}
              </span>
            )}
          </div>

          {/* Primary Source Category Tabs */}
          <div className="mt-6 flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-stone-200/70">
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
                  className={`pb-2.5 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-brand-accent text-stone-900 font-semibold'
                      : 'border-transparent text-stone-400 hover:text-stone-800'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-brand-accent' : ''} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Row */}
          <div className="mt-5">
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
                  selectedRecitation
                    ? 'Search Surah track by name or number...'
                    : activeTab === 'recitations'
                    ? 'Search Qur\'an reciters or narration styles...'
                    : activeTab === 'audios'
                    ? 'Search MP3 audio lectures, speakers, or topics...'
                    : activeTab === 'videos'
                    ? 'Search MP4 Islamic videos or programs...'
                    : 'Filter archive across MP3, MP4 & PDFs...'
                }
                className="w-full pl-7 pr-2 py-2.5 bg-transparent border-none outline-none text-sm text-stone-900 placeholder:text-stone-400"
              />
            </div>
          </div>
        </div>

        {/* Clean Segmented Sub-Filters (Recitations Categories / All Archive Type Filter) */}
        {activeTab === 'recitations' && !selectedRecitation && (
          <div className="pt-6 pb-2">
            <div className="inline-flex flex-wrap gap-1 bg-stone-100/90 p-1 rounded-lg border border-stone-200/60">
              {[
                { id: 364764, label: "Whole Qur'an Recitations" },
                { id: 364777, label: 'Teaching (Children)' },
                { id: 364774, label: 'Selected Recitations' },
              ].map((cat) => {
                const isSelected = recitationCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setRecitationCategoryId(cat.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-white text-stone-900 shadow-xs font-semibold'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'all' && (
          <div className="pt-6 pb-2">
            <div className="inline-flex flex-wrap gap-1 bg-stone-100/90 p-1 rounded-lg border border-stone-200/60">
              {[
                { id: 'all', label: 'All Types' },
                { id: 'mp4', label: 'MP4 Videos' },
                { id: 'mp3', label: 'MP3 Audios' },
                { id: 'pdf', label: 'PDFs & Books' },
              ].map((f) => {
                const isSelected = allFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAllFilter(f.id as AllMediaFilter)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? 'bg-white text-stone-900 shadow-xs font-semibold'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Content Body */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 border-brand-accent/20 border-t-brand-accent rounded-full animate-spin mb-4" />
            <p className="text-sm text-stone-500">Loading authentic media...</p>
          </div>
        ) : activeTab === 'videos' ? (
          filteredVideos.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-playfair text-lg text-stone-800">No videos found</p>
              <p className="text-xs text-stone-500">
                Try another search term or switch language from the selector above.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10 pt-6"
            >
              {filteredVideos.map((vid, idx) => {
                const resolvedVid = itemDetailsCache[vid.id] || vid;
                const thumb = vid.image || SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length];
                const directMp4 = (resolvedVid.attachments || []).find(isMp4Attachment);
                const size = directMp4?.size || resolvedVid.attachments?.[0]?.size;
                const saved = isItemSaved(`media-videos-${vid.id}`);
                const isInlineOpen = Boolean(expandedItemIds[vid.id]);
                const activeInlineMp4 = inlineVideoUrls[vid.id] || directMp4?.url;
                const hKey = `media-${appLanguage}-${vid.id}`;
                const hOver = hinglishOverrides[hKey];
                const hTranslating = Boolean(loadingHinglishKeys[hKey]);

                return (
                  <article key={vid.id} className="text-left group flex flex-col">
                    {isInlineOpen && activeInlineMp4 ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black mb-4 shadow-sm">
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
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-stone-100 mb-4">
                          <img
                            src={thumb}
                            alt={vid.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                SURAH_BACKGROUNDS[idx % SURAH_BACKGROUNDS.length];
                            }}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-stone-950/25 group-hover:bg-stone-950/15 transition-colors flex items-center justify-center">
                            <div className="w-12 h-12 rounded-full bg-stone-900/75 backdrop-blur-xs text-white border border-white/25 group-hover:bg-brand-accent flex items-center justify-center shadow-lg transition-colors">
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

                    <p className="text-xs font-mono text-brand-accent tabular-nums mb-1">
                      MP4 Video{size ? ` · ${size}` : ''}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleToggleInlinePreview(vid)}
                      className="text-left mb-3"
                    >
                      <h3 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors line-clamp-2 leading-snug">
                        {hOver?.title || vid.title}
                      </h3>
                      {(hOver?.description || vid.description) && (
                        <p className="text-xs sm:text-sm text-stone-500 line-clamp-2 mt-1.5 leading-relaxed">
                          {hOver?.description || vid.description}
                        </p>
                      )}
                    </button>

                    <div className="mt-auto pt-3 border-t border-stone-200/60 flex items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => handleToggleInlinePreview(vid)}
                          className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap transition-colors"
                        >
                          <Play size={12} fill="currentColor" />
                          <span>{isInlineOpen ? 'Hide Player' : 'Watch Inline'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenVideo(vid)}
                          className="font-medium text-stone-600 hover:text-brand-accent whitespace-nowrap transition-colors"
                        >
                          Theater Mode
                        </button>
                        {language !== 'hinglish' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleHinglish(hKey, async () => {
                                const srcLang: 'en' | 'ur' | 'ar' =
                                  language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                                const [tH, dH] = await Promise.all([
                                  translateTextToHinglish(vid.title, srcLang),
                                  vid.description
                                    ? translateTextToHinglish(vid.description, srcLang)
                                    : Promise.resolve(''),
                                ]);
                                return { title: tH || undefined, description: dH || undefined };
                              })
                            }
                            aria-label="Translate video info to Hinglish"
                            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors ${
                              hOver ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                            }`}
                          >
                            {hTranslating ? (
                              <Loader2 size={12} className="animate-spin text-brand-accent" />
                            ) : (
                              <Languages size={12} />
                            )}
                            <span>{hOver ? 'Original' : 'Hinglish'}</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSaveMediaItem(vid, 'videos')}
                        aria-label={saved ? 'Remove saved video' : 'Save video'}
                        className={`p-1.5 transition-colors shrink-0 ${
                          saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                        }`}
                      >
                        <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    {isInlineOpen && (resolvedVid.attachments || []).length > 0 && (
                      <div className="mt-3 p-3.5 rounded-xl bg-stone-50/80 border border-stone-200/70 text-xs space-y-2">
                        {(resolvedVid.attachments || []).map((att, attIdx) => (
                          <div
                            key={attIdx}
                            className="flex items-center justify-between gap-2 py-1.5 border-b last:border-b-0 border-stone-200/60"
                          >
                            <span className="truncate text-stone-700 font-medium">
                              {att.description || vid.title}
                            </span>
                            {att.url && (
                              <a
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-brand-accent shrink-0 hover:underline whitespace-nowrap"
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
                  </article>
                );
              })}
            </motion.div>
          )
        ) : activeTab === 'audios' ? (
          filteredAudios.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-playfair text-lg text-stone-800">No audio lectures found</p>
              <p className="text-xs text-stone-500">
                Try another search filter or switch language from the selector above.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="divide-y divide-stone-200/70"
            >
              {filteredAudios.map((aud, idx) => {
                const resolvedAud = itemDetailsCache[aud.id] || aud;
                const speaker = aud.prepared_by?.find((p) => p.title)?.title || 'IslamHouse Audio';
                const saved = isItemSaved(`media-audios-${aud.id}`);
                const isExpanded = Boolean(expandedItemIds[aud.id]);
                const firstMp3 = (resolvedAud.attachments || []).find(isAudioAttachment);
                const hKey = `media-${appLanguage}-${aud.id}`;
                const hOver = hinglishOverrides[hKey];
                const hTranslating = Boolean(loadingHinglishKeys[hKey]);

                return (
                  <article key={aud.id} className="py-6 space-y-3">
                    <div className="flex items-start gap-4 group">
                      {aud.image ? (
                        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-stone-100 shadow-xs">
                          <img
                            src={aud.image}
                            alt={aud.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = APP_IMAGES.manuscript;
                            }}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-stone-100 text-brand-accent flex items-center justify-center shrink-0">
                          <Headphones size={20} />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-mono text-brand-accent truncate tabular-nums">
                          {aud.num_attachments || 1} Track{(aud.num_attachments || 1) > 1 ? 's' : ''} ·{' '}
                          {hOver?.subtitle || speaker}
                        </p>
                        <h3 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors leading-snug">
                          {hOver?.title || aud.title}
                        </h3>
                        {(hOver?.description || aud.description) && (
                          <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 leading-relaxed max-w-2xl">
                            {hOver?.description || aud.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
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
                          className="w-10 h-10 rounded-full bg-brand-accent text-white flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity shadow-xs"
                        >
                          {loadingItemId === aud.id ? (
                            <Loader2 size={17} className="animate-spin" />
                          ) : (
                            <Play size={17} fill="currentColor" className="ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs pl-0 sm:pl-16">
                      <button
                        type="button"
                        onClick={() => handleToggleInlinePreview(aud)}
                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap transition-colors"
                      >
                        <span>{isExpanded ? 'Hide Tracks & Files' : 'Preview MP3 & Files'}</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>

                      {language !== 'hinglish' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleHinglish(hKey, async () => {
                              const srcLang: 'en' | 'ur' | 'ar' =
                                language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                              const [tH, dH, sH] = await Promise.all([
                                translateTextToHinglish(aud.title, srcLang),
                                aud.description
                                  ? translateTextToHinglish(aud.description, srcLang)
                                  : Promise.resolve(''),
                                translateTextToHinglish(speaker, srcLang),
                              ]);
                              return {
                                title: tH || undefined,
                                description: dH || undefined,
                                subtitle: sH || undefined,
                              };
                            })
                          }
                          aria-label="Translate audio info to Hinglish"
                          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors ${
                            hOver ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                          }`}
                        >
                          {hTranslating ? (
                            <Loader2 size={13} className="animate-spin text-brand-accent" />
                          ) : (
                            <Languages size={13} />
                          )}
                          <span>{hOver ? 'Original' : 'Hinglish'}</span>
                        </button>
                      )}
                    </div>

                    {/* Direct MP3 player visible immediately if single attachment returned by list API */}
                    {!isExpanded && firstMp3?.url && (
                      <div className="sm:pl-16">
                        <audio
                          controls
                          preload="none"
                          src={firstMp3.url}
                          className="w-full h-9"
                        />
                      </div>
                    )}

                    {isExpanded && <div className="sm:pl-16">{renderInlineAttachments(aud)}</div>}
                  </article>
                );
              })}
            </motion.div>
          )
        ) : activeTab === 'all' ? (
          filteredAllMedia.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <p className="font-playfair text-lg text-stone-800">No matching archive items</p>
              <p className="text-xs text-stone-500">
                Try switching the media type filter or clearing your search query.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="divide-y divide-stone-200/70"
            >
              {filteredAllMedia.map((item, idx) => {
                const speaker = item.prepared_by?.find((p) => p.title)?.title || 'IslamHouse';
                const isExpanded = Boolean(expandedItemIds[item.id]);
                const saved = isItemSaved(`media-all-${item.id}`);
                const resolvedItem = itemDetailsCache[item.id] || item;
                const firstMp3 = (resolvedItem.attachments || []).find(isAudioAttachment);
                const firstMp4 = (resolvedItem.attachments || []).find(isMp4Attachment);
                const hKey = `media-${appLanguage}-${item.id}`;
                const hOver = hinglishOverrides[hKey];
                const hTranslating = Boolean(loadingHinglishKeys[hKey]);

                return (
                  <article key={item.id} className="py-6 space-y-3 group">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-xs font-mono text-brand-accent tabular-nums">
                          {item.type} · {hOver?.subtitle || speaker} · {item.num_attachments || 1} file
                          {(item.num_attachments || 1) !== 1 ? 's' : ''}
                        </p>
                        <h3 className="font-playfair text-lg md:text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors leading-snug">
                          {hOver?.title || item.title}
                        </h3>
                        {(hOver?.description || item.description) && (
                          <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 max-w-3xl leading-relaxed">
                            {hOver?.description || item.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleSaveMediaItem(item, 'all')}
                        aria-label={saved ? 'Remove saved item' : 'Save item'}
                        className={`p-1.5 transition-colors shrink-0 ${
                          saved ? 'text-red-500' : 'text-stone-400 hover:text-brand-accent'
                        }`}
                      >
                        <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs pt-0.5">
                      <button
                        type="button"
                        onClick={() => handleToggleInlinePreview(item)}
                        className="inline-flex items-center gap-1 font-semibold text-brand-accent hover:text-stone-900 whitespace-nowrap transition-colors"
                      >
                        <span>{isExpanded ? 'Hide Preview' : 'Preview All Files'}</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>

                      {firstMp3 && (
                        <button
                          type="button"
                          onClick={() => handlePlayAudioItem(item, idx)}
                          className="inline-flex items-center gap-1.5 font-medium text-stone-700 hover:text-brand-accent whitespace-nowrap transition-colors"
                        >
                          <Play size={13} fill="currentColor" className="text-brand-accent" />
                          <span>Play Audio</span>
                        </button>
                      )}

                      {firstMp4 && (
                        <button
                          type="button"
                          onClick={() => handleOpenVideo(item)}
                          className="inline-flex items-center gap-1.5 font-medium text-stone-700 hover:text-brand-accent whitespace-nowrap transition-colors"
                        >
                          <Film size={13} className="text-brand-accent" />
                          <span>Theater Mode</span>
                        </button>
                      )}

                      {language !== 'hinglish' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleHinglish(hKey, async () => {
                              const srcLang: 'en' | 'ur' | 'ar' =
                                language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                              const [tH, dH, sH] = await Promise.all([
                                translateTextToHinglish(item.title, srcLang),
                                item.description
                                  ? translateTextToHinglish(item.description, srcLang)
                                  : Promise.resolve(''),
                                translateTextToHinglish(speaker, srcLang),
                              ]);
                              return {
                                title: tH || undefined,
                                description: dH || undefined,
                                subtitle: sH || undefined,
                              };
                            })
                          }
                          aria-label="Translate archive item to Hinglish"
                          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap transition-colors ${
                            hOver ? 'text-brand-accent' : 'text-stone-500 hover:text-brand-accent'
                          }`}
                        >
                          {hTranslating ? (
                            <Loader2 size={12} className="animate-spin text-brand-accent" />
                          ) : (
                            <Languages size={12} />
                          )}
                          <span>{hOver ? 'Original' : 'Hinglish'}</span>
                        </button>
                      )}
                    </div>

                    {isExpanded && renderInlineAttachments(item)}
                  </article>
                );
              })}
            </motion.div>
          )
        ) : selectedRecitation ? (() => {
          const recKey = `rec-${appLanguage}-${selectedRecitation.id}`;
          const recOver = hinglishOverrides[recKey];
          const recTranslating = Boolean(loadingHinglishKeys[recKey]);
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6 pt-6"
            >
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
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-accent hover:text-stone-900 mb-2 transition-colors"
                  >
                    <ArrowLeft size={14} />
                    <span>All Reciters</span>
                  </button>
                  <h2 className="font-playfair text-2xl md:text-3xl font-bold text-stone-900">
                    {recOver?.title || selectedRecitation.title}
                  </h2>
                  <p className="text-xs font-mono text-stone-500 mt-1 tabular-nums">
                    {selectedRecitation.attachments.length} Surah Recordings (MP3)
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {language !== 'hinglish' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleHinglish(recKey, async () => {
                          const srcLang: 'en' | 'ur' | 'ar' =
                            language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                          const tH = await translateTextToHinglish(selectedRecitation.title, srcLang);
                          return { title: tH || undefined };
                        })
                      }
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 whitespace-nowrap transition-colors ${
                        recOver ? 'text-brand-accent' : 'text-stone-600 hover:text-brand-accent'
                      }`}
                    >
                      {recTranslating ? (
                        <Loader2 size={13} className="animate-spin text-brand-accent" />
                      ) : (
                        <Languages size={13} />
                      )}
                      <span>{recOver ? 'Original' : 'Hinglish'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handlePlayRecitationSurah(selectedRecitation, 0)}
                    className="px-5 py-2.5 rounded-full bg-brand-accent text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 whitespace-nowrap hover:opacity-95 transition-opacity shadow-xs"
                  >
                    <Play size={15} fill="currentColor" />
                    <span>Play All</span>
                  </button>
                </div>
              </div>

              {/* Inline MP3 Preview Player inside Reciter page */}
              {inlineReciterPreview && (
                <div className="p-4 sm:p-5 rounded-xl bg-stone-50/90 border border-stone-200/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-stone-900 truncate">
                      Playing Inline: {inlineReciterPreview.title}
                    </span>
                    <a
                      href={inlineReciterPreview.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-accent hover:underline font-mono shrink-0 whitespace-nowrap"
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
                  No Surah tracks match &quot;{searchQuery}&quot;.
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
                            #{String(originalIdx + 1).padStart(2, '0')} · {att.size}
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
            </motion.div>
          );
        })() : filteredRecitations.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="font-playfair text-lg text-stone-800">No reciters found</p>
            <p className="text-xs text-stone-500">
              No reciters match &quot;{searchQuery}&quot; for this language.
            </p>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-x-10"
          >
            {filteredRecitations.map((rec) => {
              const reciterName =
                rec.prepared_by?.find((p) => p.kind === 'author' && p.title)?.title ||
                'Master Reciter';
              const saved = isItemSaved(`media-recitation-${rec.id}`);
              const rHKey = `rec-${appLanguage}-${rec.id}`;
              const rOver = hinglishOverrides[rHKey];
              const rTranslating = Boolean(loadingHinglishKeys[rHKey]);
              return (
                <div
                  key={rec.id}
                  className="py-5 border-b border-stone-200/70 flex items-center justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenReciter(rec)}
                    className="text-left min-w-0 flex-1 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1">
                        <User size={13} className="text-brand-accent shrink-0" />
                        <span className="truncate">{rOver?.subtitle || reciterName}</span>
                      </div>
                      <h3 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent line-clamp-2 leading-snug transition-colors">
                        {rOver?.title || rec.title}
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
                  {language !== 'hinglish' && (
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleHinglish(rHKey, async () => {
                          const srcLang: 'en' | 'ur' | 'ar' =
                            language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                          const [tH, sH] = await Promise.all([
                            translateTextToHinglish(rec.title, srcLang),
                            translateTextToHinglish(reciterName, srcLang),
                          ]);
                          return { title: tH || undefined, subtitle: sH || undefined };
                        })
                      }
                      aria-label="Translate reciter to Hinglish"
                      className={`p-1.5 transition-colors shrink-0 ${
                        rOver ? 'text-brand-accent' : 'text-stone-400 hover:text-brand-accent'
                      }`}
                    >
                      {rTranslating ? (
                        <Loader2 size={14} className="animate-spin text-brand-accent" />
                      ) : (
                        <Languages size={14} />
                      )}
                    </button>
                  )}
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
          </motion.div>
        )}

        {/* Full Page Navigation + Jump + Append across ALL MP3 / MP4 / Archive pages */}
        {activeTab !== 'recitations' && totalPages > 1 && (
          <div className="flex flex-col items-center gap-4 pt-10 border-t border-stone-200/70 mt-6">
            {page < totalPages && (
              <button
                type="button"
                onClick={handleAppendNextPage}
                disabled={loadingMore}
                className="text-xs font-semibold uppercase tracking-wider text-brand-accent hover:text-stone-900 disabled:opacity-40 transition-colors inline-flex items-center gap-1.5"
              >
                {loadingMore && <Loader2 size={13} className="animate-spin" />}
                <span>
                  {loadingMore
                    ? 'Loading Next Page...'
                    : `Load & Append Next Page (${page + 1} of ${totalPages})`}
                </span>
              </button>
            )}

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
              >
                ← Previous
              </button>
              <span className="text-xs font-mono text-stone-500 tabular-nums">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="text-xs font-medium text-stone-700 hover:text-brand-accent disabled:opacity-35"
              >
                Next →
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseInt(jumpPageInput, 10);
                  if (!Number.isNaN(num) && num >= 1 && num <= totalPages) {
                    setPage(num);
                    setJumpPageInput('');
                  }
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  placeholder={`1–${totalPages}`}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  aria-label="Jump to media page"
                  className="w-16 px-2 py-1 text-xs font-mono border-b border-stone-300 bg-transparent outline-none focus:border-brand-accent text-center tabular-nums"
                />
                <button
                  type="submit"
                  className="text-xs font-medium text-brand-accent hover:text-stone-900"
                >
                  Go
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Video Theater Modal */}
      {activeVideo && (() => {
        const vHKey = `media-${appLanguage}-${activeVideo.item.id}`;
        const vOver = hinglishOverrides[vHKey];
        const vTranslating = Boolean(loadingHinglishKeys[vHKey]);
        return (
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
                {vOver?.title || activeVideo.item.title}
              </h3>
              <div className="flex items-center gap-3 shrink-0">
                {language !== 'hinglish' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleHinglish(vHKey, async () => {
                        const srcLang: 'en' | 'ur' | 'ar' =
                          language === 'ar' ? 'ar' : language === 'ur' ? 'ur' : 'en';
                        const [tH, dH] = await Promise.all([
                          translateTextToHinglish(activeVideo.item.title, srcLang),
                          activeVideo.item.description
                            ? translateTextToHinglish(activeVideo.item.description, srcLang)
                            : Promise.resolve(''),
                        ]);
                        return { title: tH || undefined, description: dH || undefined };
                      })
                    }
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                      vOver ? 'text-brand-accent' : 'text-stone-300 hover:text-brand-accent'
                    }`}
                  >
                    {vTranslating ? (
                      <Loader2 size={13} className="animate-spin text-brand-accent" />
                    ) : (
                      <Languages size={13} />
                    )}
                    <span>{vOver ? 'Original' : 'Hinglish'}</span>
                  </button>
                )}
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
              {(vOver?.description || activeVideo.item.description) && (
                <p className="text-sm text-stone-300 leading-relaxed">
                  {vOver?.description || activeVideo.item.description}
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
        );
      })()}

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
                  {hinglishOverrides[`media-${appLanguage}-${audioFallbackItem.id}`]?.title ||
                    audioFallbackItem.title}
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
