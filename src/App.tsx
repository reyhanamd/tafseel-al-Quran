/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { SurahView } from "@/components/quran/SurahView";
import { SurahDirectoryView } from "@/components/quran/SurahDirectoryView";
import { QuranPdfsView } from "@/components/quran/QuranPdfsView";
import { BookmarksView } from "@/components/quran/BookmarksView";
import { HadithView } from "@/components/quran/HadithView";
import { MediaView } from "@/components/media/MediaView";
import { LibraryView } from "@/components/library/LibraryView";
import { PlayerBar } from "@/components/layout/PlayerBar";
import { BottomNav } from "@/components/layout/BottomNav";
import { GlobalLanguagePicker } from "@/components/layout/GlobalLanguagePicker";
import { useAppStore, NavTab } from "@/stores/useAppStore";
import { useHadithStore } from "@/stores/useHadithStore";
import { fetchSurahsList, fetchSurahAyahs, fetchQuranEncEditions } from "@/lib/api";
import { translateTextToLanguage } from "@/lib/hinglish";
import { consumePopStateForOverlay, getCurrentSnapshot, NavHistoryState } from "@/lib/useBackNavigation";
import { APP_IMAGES } from "@/lib/images";
import {
  buildRouteUrl,
  getHadithHref,
  getSectionHref,
  getSurahHref,
  parseRouteFromLocation,
} from "@/lib/routes";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  BookText,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Github,
  Headphones,
  Home,
  Library as LibraryIcon,
  List,
  Mail,
  Video,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const APP_ICON_URL = "/assets/aistudio/file_000000003b948210b0d793f33701051a_154fd145.png";

const MOTIVATIONAL_QUOTES = [
  {
    text: "Verily, in the remembrance of Allah do hearts find rest.",
    reference: "Surah Ar-Ra'd 13:28",
  },
  {
    text: "And We have certainly made the Quran easy for remembrance.",
    reference: "Surah Al-Qamar 54:17",
  },
  {
    text: "Read! In the name of your Lord who created.",
    reference: "Surah Al-Alaq 96:1",
  },
];

const FEATURED_SURAHS = [
  { number: 1, name: "Al-Fatihah", arabic: "الفاتحة", meaning: "The Opening" },
  { number: 18, name: "Al-Kahf", arabic: "الكهف", meaning: "The Cave" },
  { number: 36, name: "Ya-Sin", arabic: "يس", meaning: "Ya Sin" },
  { number: 55, name: "Ar-Rahman", arabic: "الرحمن", meaning: "The Beneficent" },
  { number: 67, name: "Al-Mulk", arabic: "الملك", meaning: "The Sovereignty" },
];

const HOME_FAQS = [
  {
    q: "How do I change the Qur'an translation or Tafsir language?",
    a: "Open any Surah and use the language selector at the top right of the Surah banner to switch between Saheeh International, Al-Mukhtasar Arabic Tafsir, Urdu, French, Turkish, Indonesian, and dozens of QuranEnc editions.",
  },
  {
    q: "What is the difference between Classical Books and Encyclopedia?",
    a: "Classical Books gives you direct access to the 7 canonical Hadith collections (Bukhari, Muslim, Tirmidhi, Abu Dawood, Ibn Majah, An-Nasa'i, and Mishkat) with chapter and search filters. Encyclopedia brings multilingual scholarly explanations, lessons, and word meanings from HadeethEnc, IslamHouse Sunnah, and Risalat Al-Haramain.",
  },
  {
    q: "How does the audio player work?",
    a: "Tap Listen on any Surah, verse, or audio lecture to start playback in the bottom mini player. Tap anywhere on that bottom bar to open the full-screen player with synced verses, Tafsir footnotes, playback speed, and queue controls.",
  },
  {
    q: "Where are my saved verses stored?",
    a: "Your bookmarked ayahs are saved automatically in your browser under the Saved tab so you can jump back to any verse anytime.",
  },
];

const API_SOURCES = [
  {
    name: "Islamic Content Portal",
    host: "dev.islamiccontent.org",
    url: "https://dev.islamiccontent.org/",
    scope: "Core Islamic API Directory",
    detail: "Reference directory unifying authentic Qur'an translations, Hadith encyclopedias, and multilingual Islamic media libraries.",
  },
  {
    name: "Al-Quran Cloud API",
    host: "api.alquran.cloud/v1",
    url: "https://alquran.cloud/api",
    scope: "114 Surahs · Arabic & Audio",
    detail: "Complete Uthmani Qur'anic text, Surah metadata, and verse-by-verse audio recitations by Mishary Rashid Alafasy.",
  },
  {
    name: "QuranEnc API",
    host: "quranenc.com/api/v1",
    url: "https://quranenc.com/en/home",
    scope: "Translations & Tafsir",
    detail: "Multilingual Qur'an translation editions, Al-Mukhtasar Tafsir, and expandable scholarly footnotes per ayah.",
  },
  {
    name: "HadithAPI (Classical Books)",
    host: "hadithapi.com/api",
    url: "https://hadithapi.com/",
    scope: "40,465+ Classical Hadiths",
    detail: "Canonical collections including Sahih Bukhari, Sahih Muslim, Jami' Al-Tirmidhi, Abu Dawood, Ibn Majah, An-Nasa'i, and Mishkat with chapters and Urdu/Arabic/English.",
  },
  {
    name: "HadeethEnc API",
    host: "hadeethenc.com/api/v1",
    url: "https://hadeethenc.com/",
    scope: "Multilingual Hadith Encyclopedia",
    detail: "Categorized narrations in 30+ languages complete with scholarly explanations, lessons/benefits, and Arabic vocabulary meanings.",
  },
  {
    name: "IslamHouse API v3",
    host: "api3.islamhouse.com/v3",
    url: "https://islamhouse.com/",
    scope: "Videos, Audio, Books & Fatwas",
    detail: "Verified multimedia archive powering Video Programs, MP3 Audio Lectures, Whole Qur'an Reciters, Books, Articles, Fatwas, Khutbahs, and Sunnah items.",
  },
  {
    name: "Risalat Al-Haramain API",
    host: "risala.prh.gov.sa",
    url: "https://risala.prh.gov.sa/",
    scope: "Two Holy Mosques Portal",
    detail: "Presidency of Religious Affairs of the Two Holy Mosques database for Qur'an Tafseer, Prophetic Hadiths, and searchable publications.",
  },
];

export default function App() {
  const {
    activeSurah,
    mobileTab,
    desktopTab,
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
  const { activeCollectionId, fetchCollectionData } = useHadithStore();
  const [quoteIndex, setQuoteIndex] = React.useState(0);
  const [openFaqIndex, setOpenFaqIndex] = React.useState<number | null>(0);
  const [showAllHomePdfs, setShowAllHomePdfs] = React.useState(false);
  const [homeTranslations, setHomeTranslations] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  React.useEffect(() => {
    if (quranEditions.length === 0) {
      fetchQuranEncEditions()
        .then((list) => {
          if (list.length > 0) setQuranEditions(list);
        })
        .catch(() => {});
    }
  }, [quranEditions.length, setQuranEditions]);

  const historyInitializedRef = React.useRef(false);
  const replaceNextRoutePushRef = React.useRef(false);
  const isRestoringPopStateRef = React.useRef(false);
  const lastRouteKeyRef = React.useRef("");
  const homeScrollRef = React.useRef<HTMLDivElement | null>(null);
  const aboutSectionRef = React.useRef<HTMLElement | null>(null);

  const effectiveTab: NavTab =
    typeof window !== "undefined" && window.innerWidth < 768 ? mobileTab : desktopTab;
  const routeKey = `${effectiveTab}|${activeSurah?.number ?? ""}|${activeCollectionId ?? ""}`;

  // Bootstrap route from descriptive directory paths (/surahs, /surah/18-al-kahf, /hadith/sahih-bukhari, /media, /library, /saved) or legacy query parameters (?surah=, ?hadith=, ?section=)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const parsed = parseRouteFromLocation(window.location.pathname, window.location.search);

    if (parsed.surahNumber) {
      replaceNextRoutePushRef.current = true;
      setIsLoading(true);
      fetchSurahsList()
        .then((list) => {
          setSurahsList(list);
          const target = list.find((s) => s.number === parsed.surahNumber);
          if (target) {
            useHadithStore.getState().setActiveCollectionId(null);
            setDesktopTab("surahs");
            setMobileTab("surahs");
            setActiveSurah(target);
            return fetchSurahAyahs(target.number, quranTranslationKey).then(setActiveAyahs);
          }
        })
        .catch(() => {})
        .finally(() => setIsLoading(false));
      return;
    }

    if (parsed.collectionId) {
      replaceNextRoutePushRef.current = true;
      setActiveSurah(null);
      setDesktopTab("hadith");
      setMobileTab("hadith");
      useHadithStore.getState().fetchCollectionData(parsed.collectionId);
      return;
    }

    if (parsed.tab !== "discover" || parsed.hadQueryOrLegacyParams) {
      replaceNextRoutePushRef.current = true;
      setActiveSurah(null);
      setDesktopTab(parsed.tab);
      setMobileTab(parsed.tab);
      if (parsed.tab !== "hadith") {
        useHadithStore.getState().setActiveCollectionId(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dynamic SEO title, meta description, OpenGraph/Twitter tags, canonical URL & BreadcrumbList JSON-LD
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const origin = "https://tafseel-al-quran.vercel.app";
    let pageTitle = "Tafseel-al-Qur'an – Qur'an, Tafsir & Hadith Archive";
    let pageDescription =
      "Read 114 Qur'an Surahs with Tafsir & audio, 40,465+ Hadiths (Bukhari, Muslim, HadeethEnc), reciters, lectures & Islamic PDFs free on Tafseel-al-Qur'an.";
    const breadcrumbs: Array<{ name: string; item: string }> = [
      { name: "Home", item: `${origin}/` },
    ];

    if (activeSurah) {
      pageTitle = `Surah ${activeSurah.englishName} (${activeSurah.number}) – Tafseel-al-Qur'an`;
      pageDescription = `Read Surah ${activeSurah.englishName} (${activeSurah.englishNameTranslation}, ${activeSurah.numberOfAyahs} verses) in Arabic with Tafsir footnotes and audio recitation.`;
      breadcrumbs.push({ name: "All 114 Surahs", item: `${origin}/surahs` });
      breadcrumbs.push({
        name: `Surah ${activeSurah.englishName}`,
        item: `${origin}${getSurahHref(activeSurah.number)}`,
      });
    } else if (activeCollectionId) {
      const coll = useHadithStore
        .getState()
        .collections.find((c) => c.id === activeCollectionId);
      const collName = coll?.name || "Hadith Collection";
      pageTitle = `${collName} – Tafseel-al-Qur'an`;
      pageDescription = `Explore ${collName}${coll?.hadithsCount ? ` (${coll.hadithsCount.toLocaleString()} Hadiths)` : ""} with Arabic text, chapter filters, scholarly explanations & search.`;
      breadcrumbs.push({ name: "Hadith & Sunnah", item: `${origin}/hadith` });
      breadcrumbs.push({
        name: collName,
        item: `${origin}${getHadithHref(activeCollectionId)}`,
      });
    } else if (effectiveTab === "surahs") {
      pageTitle = "All 114 Qur'an Surahs – Tafseel-al-Qur'an";
      pageDescription =
        "Browse all 114 Surahs (6,236 verses) of the Noble Qur'an with Uthmani script, Al-Mukhtasar Tafsir, audio recitations, and complete Qur'an PDFs.";
      breadcrumbs.push({ name: "All 114 Surahs", item: `${origin}/surahs` });
    } else if (effectiveTab === "quran-pdfs") {
      pageTitle = "Complete Qur'an & Surah PDFs – Tafseel-al-Qur'an";
      pageDescription =
        "Preview inside page or download complete 114-Surah Mushafs, translations, Tafsir, and Qur'an Sciences in PDF across 38+ languages.";
      breadcrumbs.push({ name: "All 114 Surahs", item: `${origin}/surahs` });
      breadcrumbs.push({ name: "Complete Qur'an PDFs", item: `${origin}/surahs/pdfs` });
    } else if (effectiveTab === "hadith") {
      pageTitle = "Hadith & Sunnah Collections – Tafseel-al-Qur'an";
      pageDescription =
        "Search 40,465+ canonical Hadiths from Bukhari, Muslim, Tirmidhi, Abu Dawood, Ibn Majah, Nasa'i, Mishkat, plus HadeethEnc Encyclopedia & Sunnah PDFs.";
      breadcrumbs.push({ name: "Hadith & Sunnah", item: `${origin}/hadith` });
    } else if (effectiveTab === "media") {
      pageTitle = "Qur'an Reciters, Audio & Video Media – Tafseel-al-Qur'an";
      pageDescription =
        "Listen to whole Qur'an reciters, children's teaching recitations, multilingual MP3 audio lectures, and educational Islamic video programs.";
      breadcrumbs.push({ name: "Audio & Video Media", item: `${origin}/media` });
    } else if (effectiveTab === "library") {
      pageTitle = "Islamic Library, Books, Fatwas & Tafseer – Tafseel-al-Qur'an";
      pageDescription =
        "Read authentic Islamic books, Risalat Al-Haramain Qur'an Tafseer, articles, fatwas, and Friday Khutbahs inside an in-page PDF reader.";
      breadcrumbs.push({ name: "Islamic Library & PDFs", item: `${origin}/library` });
    } else if (effectiveTab === "bookmarks") {
      pageTitle = "Saved Archive – Tafseel-al-Qur'an";
      pageDescription =
        "Access your saved Qur'an verses with Tafsir footnotes, Hadiths, Islamic PDF books, audio lectures, and videos anytime on Tafseel-al-Qur'an.";
      breadcrumbs.push({ name: "Saved Archive", item: `${origin}/saved` });
    }

    document.title = pageTitle;

    const currentUrl =
      origin + buildRouteUrl(effectiveTab, activeSurah?.number ?? null, activeCollectionId);
    const setMetaContent = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };

    setMetaContent('meta[name="description"]', pageDescription);
    setMetaContent('meta[property="og:site_name"]', "Tafseel-al-Qur'an");
    setMetaContent('meta[property="og:title"]', pageTitle);
    setMetaContent('meta[property="og:description"]', pageDescription);
    setMetaContent('meta[property="og:url"]', currentUrl);
    setMetaContent('meta[name="twitter:title"]', pageTitle);
    setMetaContent('meta[name="twitter:description"]', pageDescription);

    const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.href = currentUrl;
    }

    let breadcrumbScript = document.getElementById("dynamic-breadcrumb-ld") as HTMLScriptElement | null;
    if (!breadcrumbScript) {
      breadcrumbScript = document.createElement("script");
      breadcrumbScript.id = "dynamic-breadcrumb-ld";
      breadcrumbScript.type = "application/ld+json";
      document.head.appendChild(breadcrumbScript);
    }
    breadcrumbScript.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        item: b.item,
      })),
    });
  }, [effectiveTab, activeSurah, activeCollectionId]);

  // Sync route state to browser history so Android / iOS / browser Back steps back 1 screen instead of closing app
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const nextUrl = buildRouteUrl(
      effectiveTab,
      activeSurah?.number ?? null,
      activeCollectionId
    );
    const currentSearch = window.location.search;
    const preserveQuery =
      currentSearch && new URLSearchParams(currentSearch).has("q") ? currentSearch : "";

    if (!historyInitializedRef.current) {
      historyInitializedRef.current = true;
      lastRouteKeyRef.current = routeKey;
      try {
        window.history.replaceState(
          getCurrentSnapshot(effectiveTab, activeSurah?.number ?? null, activeCollectionId),
          "",
          `${nextUrl}${preserveQuery}`
        );
      } catch {
        // ignore history error
      }
      return;
    }

    if (replaceNextRoutePushRef.current) {
      replaceNextRoutePushRef.current = false;
      lastRouteKeyRef.current = routeKey;
      try {
        window.history.replaceState(
          getCurrentSnapshot(effectiveTab, activeSurah?.number ?? null, activeCollectionId),
          "",
          `${nextUrl}${preserveQuery}`
        );
      } catch {
        // ignore history error
      }
      return;
    }

    if (isRestoringPopStateRef.current) {
      isRestoringPopStateRef.current = false;
      lastRouteKeyRef.current = routeKey;
      return;
    }

    if (routeKey === lastRouteKeyRef.current) {
      return;
    }

    lastRouteKeyRef.current = routeKey;
    try {
      window.history.pushState(
        getCurrentSnapshot(effectiveTab, activeSurah?.number ?? null, activeCollectionId),
        "",
        nextUrl
      );
    } catch {
      // ignore history error
    }
  }, [routeKey, effectiveTab, activeSurah?.number, activeCollectionId]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = async (event: PopStateEvent) => {
      const action = consumePopStateForOverlay();
      if (action !== "route") {
        return;
      }

      const nextState: NavHistoryState = (event.state as NavHistoryState | null) || {
        tab: "discover",
        surahNumber: null,
        collectionId: null,
        overlayDepth: 0,
      };

      const restoredKey = `${nextState.tab}|${nextState.surahNumber ?? ""}|${nextState.collectionId ?? ""}`;
      if (restoredKey !== lastRouteKeyRef.current) {
        isRestoringPopStateRef.current = true;
      }
      lastRouteKeyRef.current = restoredKey;

      setDesktopTab(nextState.tab);
      setMobileTab(nextState.tab);

      if (nextState.collectionId) {
        setActiveSurah(null);
        const currentColl = useHadithStore.getState().activeCollectionId;
        if (currentColl !== nextState.collectionId) {
          useHadithStore.getState().fetchCollectionData(nextState.collectionId);
        }
      } else {
        useHadithStore.getState().setActiveCollectionId(null);
      }

      if (nextState.surahNumber) {
        const stateSnap = useAppStore.getState();
        if (stateSnap.activeSurah?.number !== nextState.surahNumber) {
          let list = stateSnap.surahsList;
          if (list.length === 0) {
            setIsLoading(true);
            try {
              list = await fetchSurahsList();
              setSurahsList(list);
            } catch {
              list = [];
            } finally {
              setIsLoading(false);
            }
          }
          const target = list.find((s) => s.number === nextState.surahNumber);
          if (target) {
            isRestoringPopStateRef.current = true;
            setActiveSurah(target);
            setIsLoading(true);
            try {
              const ayahs = await fetchSurahAyahs(target.number, stateSnap.quranTranslationKey);
              setActiveAyahs(ayahs);
            } finally {
              setIsLoading(false);
            }
          } else {
            setActiveSurah(null);
          }
        }
      } else {
        setActiveSurah(null);
      }

      // Safety reset in case React batched or skipped routeKey effect
      window.setTimeout(() => {
        isRestoringPopStateRef.current = false;
      }, 60);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [
    setActiveAyahs,
    setActiveSurah,
    setDesktopTab,
    setIsLoading,
    setMobileTab,
    setSurahsList,
  ]);

  const openSurahByNumber = async (surahNumber: number) => {
    setIsLoading(true);
    try {
      let list = surahsList;
      if (list.length === 0) {
        list = await fetchSurahsList();
        setSurahsList(list);
      }
      const target = list.find((s) => s.number === surahNumber) || list[0];
      useHadithStore.getState().setActiveCollectionId(null);
      setDesktopTab("surahs");
      setMobileTab("surahs");
      if (target) {
        setActiveSurah(target);
        const ayahs = await fetchSurahAyahs(target.number, quranTranslationKey);
        setActiveAyahs(ayahs);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const openSurahsPage = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("surahs");
    setMobileTab("surahs");
  };

  const openHadithCollection = (collectionId: string) => {
    setActiveSurah(null);
    setDesktopTab("hadith");
    setMobileTab("hadith");
    fetchCollectionData(collectionId);
  };

  const openMediaTab = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("media");
    setMobileTab("media");
  };

  const openLibraryTab = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("library");
    setMobileTab("library");
  };

  const openSavedTab = () => {
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
    setDesktopTab("bookmarks");
    setMobileTab("bookmarks");
  };

  const scrollHomeToTop = () => {
    homeScrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollHomeToAbout = () => {
    aboutSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleDesktopNav = (tab: NavTab) => {
    setActiveSurah(null);
    setDesktopTab(tab);
    setMobileTab(tab);
    if (tab === "hadith") {
      if (!activeCollectionId) {
        fetchCollectionData("sahih-bukhari");
      }
    } else {
      useHadithStore.getState().setActiveCollectionId(null);
    }
  };

  const targetPdfIso = appLanguage === "hinglish" ? "hi" : appLanguage;
  const homePdfEditions = quranEditions.filter((ed) => ed.pdf_url || ed.pdf_pure_url);
  const featuredPdfEdition =
    homePdfEditions.find((ed) => ed.language_iso_code.toLowerCase() === targetPdfIso) ||
    homePdfEditions.find((ed) => ed.key === "english_rwwad") ||
    homePdfEditions[0];

  const isViewingHome =
    !activeSurah &&
    !activeCollectionId &&
    desktopTab === "discover" &&
    mobileTab === "discover";

  const tHome = (text: string) =>
    appLanguage === "en" ? text : homeTranslations[`${appLanguage}|${text}`] || text;

  React.useEffect(() => {
    if (appLanguage === "en" || !isViewingHome) return;
    let cancelled = false;
    const phrases = [
      ...MOTIVATIONAL_QUOTES.map((q) => q.text),
      ...FEATURED_SURAHS.map((s) => s.meaning),
      "Start Reading Qur'an",
      "7 Hadith Collections",
      "40,465+ narrations from Bukhari, Muslim, Tirmidhi & more",
      "HadeethEnc & Sunnah",
      "Scholarly explanations, lessons & word meanings",
      "Audio & Video",
      "Full Qur'an reciters, audio lectures & video programs",
      "Islamic Library",
      "Qur'an Tafseer, scholarly books, articles & fatwas",
      "A serene space for reading revelation, Prophetic wisdom, and authentic scholarship.",
      "Tafseel-al-Qur'an brings together the complete Holy Qur'an with verse-by-verse recitation and multilingual Tafsir footnotes, alongside separated access to both classical Hadith collections and modern encyclopedia explanations.",
      "Designed without visual clutter or distractions, every Surah, Hadith narration, audio lecture, scholarly book, and fatwa rests on an open reading canvas tailored for daily reflection and deeper study.",
      "Synced Recitation & Tafsir",
      "Listen continuously or ayah-by-ayah, expand scholarly footnotes inline, bookmark verses, and open the full-screen player anytime.",
      "Books & Encyclopedia",
      "Search classical books by chapter, Arabic text, or Hadith number, or browse HadeethEnc explanations, benefits, and vocabulary.",
      "Lectures, Books & Fatwas",
      "Watch educational Islamic videos, listen to renowned Qur'an reciters, and read verified books, khutbahs, and Risalat Al-Haramain Tafseer.",
      "Download All 114 Surahs in PDF",
      "Save complete Mushaf editions with translation and footnotes from QuranEnc for offline reading across desktop and mobile.",
      ...HOME_FAQS.flatMap((f) => [f.q, f.a]),
    ];

    (async () => {
      for (const phrase of phrases) {
        if (cancelled) return;
        const cacheKey = `${appLanguage}|${phrase}`;
        if (homeTranslations[cacheKey]) continue;
        const translated = await translateTextToLanguage(phrase, appLanguage, "en");
        if (!cancelled && translated) {
          setHomeTranslations((prev) =>
            prev[cacheKey] ? prev : { ...prev, [cacheKey]: translated }
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [appLanguage, isViewingHome]);

  const showMedia = !activeSurah && !activeCollectionId && (desktopTab === "media" || mobileTab === "media");
  const showLibrary = !activeSurah && !activeCollectionId && (desktopTab === "library" || mobileTab === "library");
  const showQuranPdfs =
    !activeSurah &&
    !activeCollectionId &&
    !showMedia &&
    !showLibrary &&
    (desktopTab === "quran-pdfs" || mobileTab === "quran-pdfs");
  const showSurahDirectory =
    !activeSurah &&
    !activeCollectionId &&
    !showMedia &&
    !showLibrary &&
    !showQuranPdfs &&
    (desktopTab === "surahs" || mobileTab === "surahs");
  const showBookmarks =
    !activeSurah &&
    !activeCollectionId &&
    !showMedia &&
    !showLibrary &&
    !showQuranPdfs &&
    !showSurahDirectory &&
    (desktopTab === "bookmarks" || mobileTab === "bookmarks");
  const showDesktopHadithSidebar = !activeSurah && desktopTab === "hadith";
  const showMobileDrawer =
    !activeSurah &&
    !activeCollectionId &&
    !showMedia &&
    !showLibrary &&
    !showSurahDirectory &&
    !showBookmarks &&
    mobileTab === "hadith";

  const desktopNavItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
    { id: "discover", label: "Home", icon: Home },
    { id: "surahs", label: "Surahs", icon: List },
    { id: "hadith", label: "Hadith", icon: BookOpen },
    { id: "media", label: "Media", icon: Video },
    { id: "library", label: "Library", icon: LibraryIcon },
    { id: "bookmarks", label: "Saved", icon: Bookmark },
  ];

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-brand-background">
      {/* Clean Balanced 3-Zone Desktop Upper Dashboard */}
      {!activeSurah && (
        <header className="hidden md:block w-full border-b border-stone-200/80 bg-brand-background/95 backdrop-blur-md shrink-0 z-30">
          <div className="max-w-7xl mx-auto w-full px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
            <a
              href="/"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleDesktopNav("discover");
                }
              }}
              className="flex items-center gap-3 hover:opacity-85 transition-opacity focus:outline-none shrink-0"
            >
              <div className="w-9 h-9 rounded-xl overflow-hidden shadow-sm ring-1 ring-stone-200/80 shrink-0">
                <img
                  src={APP_ICON_URL}
                  alt="Tafseel-al-Qur'an icon"
                  className="w-full h-full object-cover scale-[1.04]"
                />
              </div>
              <span className="font-playfair text-lg font-bold text-stone-900 tracking-tight whitespace-nowrap">
                Tafseel-al-Qur&apos;an
              </span>
            </a>

            <nav
              aria-label="Main Navigation"
              className="flex items-center justify-center gap-4 lg:gap-7"
            >
              {desktopNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  desktopTab === item.id ||
                  (item.id === "surahs" && desktopTab === "quran-pdfs");
                return (
                  <a
                    key={item.id}
                    href={getSectionHref(item.id)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        handleDesktopNav(item.id);
                      }
                    }}
                    aria-current={isActive ? "page" : undefined}
                    className={`h-16 px-1 flex items-center gap-1.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? "border-brand-accent text-stone-900"
                        : "border-transparent text-stone-500 hover:text-stone-900"
                    }`}
                  >
                    <Icon size={15} className={isActive ? "text-brand-accent" : ""} />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center justify-end shrink-0">
              <GlobalLanguagePicker />
            </div>
          </div>
        </header>
      )}

      <div className="flex flex-1 min-h-0 w-full overflow-hidden">
        {/* Hadith Collection Sidebar - Desktop Only when browsing Hadith */}
        {showDesktopHadithSidebar && (
          <div className="hidden md:block border-r border-stone-200/70 h-full">
            <Sidebar />
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 relative flex flex-col min-w-0 h-full overflow-hidden bg-brand-background">
        <AnimatePresence mode="wait">
          {activeSurah ? (
            <motion.div
              key="surah"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col min-h-0 h-full"
            >
              <SurahView />
            </motion.div>
          ) : activeCollectionId ? (
            <motion.div
              key="hadith-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col min-h-0 h-full w-full"
            >
              <HadithView />
            </motion.div>
          ) : showMedia ? (
            <motion.div
              key="media-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col min-h-0 h-full w-full"
            >
              <MediaView />
            </motion.div>
          ) : showLibrary ? (
            <motion.div
              key="library-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col min-h-0 h-full w-full"
            >
              <LibraryView />
            </motion.div>
          ) : showQuranPdfs ? (
            <motion.div
              key="quran-pdfs"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col min-h-0 h-full w-full"
            >
              <QuranPdfsView />
            </motion.div>
          ) : showSurahDirectory ? (
            <motion.div
              key="surah-directory"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col min-h-0 h-full w-full"
            >
              <SurahDirectoryView />
            </motion.div>
          ) : showBookmarks ? (
            <motion.div
              key="bookmarks-view"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-1 flex-col min-h-0 h-full w-full"
            >
              <BookmarksView />
            </motion.div>
          ) : showMobileDrawer ? (
            <motion.div
              key="mobile-drawer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="md:hidden flex-1 h-full w-full bg-brand-background"
            >
              <Sidebar />
            </motion.div>
          ) : (
            <motion.div
              ref={homeScrollRef}
              key="hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 overflow-y-auto bg-brand-background pb-40 md:pb-48"
            >
              {/* Luminous Sanctuary Hero dissolving naturally into #FDFBF7 alabaster */}
              <div className="relative h-[46vh] min-h-[320px] md:h-[52vh] w-full overflow-hidden">
                <motion.img
                  src={APP_IMAGES.kaaba}
                  alt="Masjid al-Haram and the Holy Kaaba in Makkah — Tafseel-al-Qur'an Sanctuary"
                  referrerPolicy="no-referrer"
                  fetchPriority="high"
                  className="w-full h-full object-cover object-center"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
                />
                {/* Soft edge fade into the warm alabaster canvas (#FDFBF7) */}
                <div className="absolute inset-0 bg-gradient-to-t from-brand-background via-brand-background/20 to-black/15" />
              </div>

              {/* Open Editorial Home Content on #FDFBF7 Alabaster Canvas */}
              <div className="relative z-10 max-w-4xl mx-auto px-6 md:px-10 -mt-20 md:-mt-24">
                <div className="text-center pb-10 border-b border-stone-200/80">
                  <p className="font-amiri text-2xl md:text-3xl text-brand-accent mb-2 drop-shadow-[0_1px_6px_rgba(253,251,247,0.9)]">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </p>
                  <h1 className="text-4xl md:text-6xl font-playfair font-bold text-stone-900 tracking-tight mb-5">
                    Tafseel-al-Qur'an
                  </h1>

                  {/* Rotating Verse Quote */}
                  <div className="min-h-[76px] flex flex-col items-center justify-center mb-7">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={quoteIndex}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.7 }}
                        className="text-center"
                      >
                        <p className="text-base md:text-xl text-stone-700 font-playfair italic max-w-2xl leading-relaxed mb-2">
                          "{tHome(MOTIVATIONAL_QUOTES[quoteIndex].text)}"
                        </p>
                        <p className="text-[11px] font-mono text-brand-accent uppercase tracking-[0.25em]">
                          {MOTIVATIONAL_QUOTES[quoteIndex].reference}
                        </p>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Single Primary Gold Action + Mobile Translation Switcher */}
                  <div className="flex flex-col items-center justify-center gap-4">
                    <a
                      href="/surahs"
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                          e.preventDefault();
                          openSurahsPage();
                        }
                      }}
                      className="inline-flex items-center gap-2.5 bg-brand-accent text-white px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-widest hover:opacity-95 transition-opacity shadow-sm"
                    >
                      <span>{tHome("Start Reading Qur'an")}</span>
                      <ArrowRight size={15} />
                    </a>
                    <div className="md:hidden">
                      <GlobalLanguagePicker align="left" />
                    </div>
                  </div>
                </div>

                {/* Unboxed 4-Column Quick Pathways (Hairline Dividers Only) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-x-8 py-8 border-b border-stone-200/80">
                  <a
                    href={getHadithHref("sahih-bukhari")}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        openHadithCollection("sahih-bukhari");
                      }
                    }}
                    className="block text-left py-4 sm:py-2 group"
                  >
                    <div className="flex items-center gap-2 text-brand-accent text-xs font-mono uppercase tracking-wider mb-1.5">
                      <BookOpen size={14} />
                      <span>Classical Books</span>
                    </div>
                    <h2 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                      {tHome("7 Hadith Collections")}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                      {tHome("40,465+ narrations from Bukhari, Muslim, Tirmidhi & more")}
                    </p>
                  </a>

                  <a
                    href={getHadithHref("hadeethenc")}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        openHadithCollection("hadeethenc");
                      }
                    }}
                    className="block text-left py-4 sm:py-2 group"
                  >
                    <div className="flex items-center gap-2 text-brand-accent text-xs font-mono uppercase tracking-wider mb-1.5">
                      <BookText size={14} />
                      <span>Encyclopedia</span>
                    </div>
                    <h2 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                      {tHome("HadeethEnc & Sunnah")}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                      {tHome("Scholarly explanations, lessons & word meanings")}
                    </p>
                  </a>

                  <a
                    href="/media"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        openMediaTab();
                      }
                    }}
                    className="block text-left py-4 sm:py-2 group"
                  >
                    <div className="flex items-center gap-2 text-brand-accent text-xs font-mono uppercase tracking-wider mb-1.5">
                      <Headphones size={14} />
                      <span>Recitations &amp; Media</span>
                    </div>
                    <h2 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                      {tHome("Audio & Video")}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                      {tHome("Full Qur'an reciters, audio lectures & video programs")}
                    </p>
                  </a>

                  <a
                    href="/library"
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        openLibraryTab();
                      }
                    }}
                    className="block text-left py-4 sm:py-2 group"
                  >
                    <div className="flex items-center gap-2 text-brand-accent text-xs font-mono uppercase tracking-wider mb-1.5">
                      <LibraryIcon size={14} />
                      <span>Tafsir &amp; Books</span>
                    </div>
                    <h2 className="font-playfair text-lg font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                      {tHome("Islamic Library")}
                    </h2>
                    <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                      {tHome("Qur'an Tafseer, scholarly books, articles & fatwas")}
                    </p>
                  </a>
                </div>

                {/* Featured Surahs Quick-Jump Row (Open Hairline Strip) */}
                <div className="py-8 border-b border-stone-200/80">
                  <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-stone-400 mb-4">
                    Recommended Surahs
                  </p>
                  <div className="divide-y divide-stone-200/70">
                    {FEATURED_SURAHS.map((surah) => (
                      <a
                        key={surah.number}
                        href={getSurahHref(surah.number)}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            openSurahByNumber(surah.number);
                          }
                        }}
                        className="w-full py-3.5 flex items-center justify-between gap-4 text-left group hover:bg-stone-900/[0.02] transition-colors"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono text-xs text-stone-400 tabular-nums w-6">
                            {String(surah.number).padStart(2, "0")}
                          </span>
                          <span className="font-playfair text-base md:text-lg font-semibold text-stone-900 group-hover:text-brand-accent transition-colors">
                            Surah {surah.name}
                          </span>
                          <span className="text-xs text-stone-500 hidden sm:inline">
                            {tHome(surah.meaning)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                          <span className="font-amiri text-xl text-brand-accent">
                            {surah.arabic}
                          </span>
                          <ArrowRight
                            size={15}
                            className="text-stone-400 group-hover:text-brand-accent group-hover:translate-x-0.5 transition-all"
                          />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>

                {/* About Section (2-Column Editorial Story + Sanctuary Imagery) */}
                <section
                  ref={aboutSectionRef}
                  className="py-12 border-b border-stone-200/80 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center scroll-mt-6"
                >
                  <div className="lg:col-span-7 space-y-4">
                    <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-brand-accent">
                      About Tafseel-al-Qur'an
                    </p>
                    <h2 className="font-playfair text-2xl md:text-3xl font-bold text-stone-900 leading-snug">
                      {tHome("A serene space for reading revelation, Prophetic wisdom, and authentic scholarship.")}
                    </h2>
                    <p className="text-sm md:text-base text-stone-600 leading-relaxed">
                      {tHome("Tafseel-al-Qur'an brings together the complete Holy Qur'an with verse-by-verse recitation and multilingual Tafsir footnotes, alongside separated access to both classical Hadith collections and modern encyclopedia explanations.")}
                    </p>
                    <p className="text-sm md:text-base text-stone-600 leading-relaxed">
                      {tHome("Designed without visual clutter or distractions, every Surah, Hadith narration, audio lecture, scholarly book, and fatwa rests on an open reading canvas tailored for daily reflection and deeper study.")}
                    </p>
                    <div className="pt-3 border-t border-stone-200/70 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                      <span className="text-stone-600">
                        Curated &amp; Built by{" "}
                        <span className="font-semibold text-stone-900">Rehan Ahmad</span>
                      </span>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <span className="text-stone-600">
                        Designed by{" "}
                        <span className="font-semibold text-stone-900">Tahreem 🌻</span>
                      </span>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <a
                        href="mailto:rehan515ahmad@gmail.com"
                        className="inline-flex items-center gap-1.5 font-mono text-brand-accent hover:text-stone-900 transition-colors"
                      >
                        <Mail size={13} />
                        <span>rehan515ahmad@gmail.com</span>
                      </a>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <a
                        href="https://github.com/reyhanamd"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-brand-accent hover:text-stone-900 transition-colors"
                      >
                        <Github size={13} />
                        <span>@reyhanamd</span>
                        <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>
                  <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-xl aspect-[4/3] bg-stone-100">
                      <img
                        src={APP_IMAGES.manuscript}
                        alt="Illuminated Qur'anic manuscript calligraphy"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-xs font-playfair italic text-stone-500 mt-2.5">
                      Preserving the classical sciences of Qur'an, Tafsir, and Hadith in one quiet archive.
                    </p>
                  </div>
                </section>

                {/* Collection Overview Figures (Unboxed Tabular Strip) */}
                <section className="py-10 border-b border-stone-200/80 grid grid-cols-2 lg:grid-cols-4 gap-8">
                  <div>
                    <p className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tabular-nums">
                      114
                    </p>
                    <p className="text-xs font-mono uppercase tracking-wider text-brand-accent mt-1">
                      Surahs
                    </p>
                    <p className="text-xs text-stone-500 mt-1">
                      6,236 verses with audio & Tafsir
                    </p>
                  </div>
                  <div>
                    <p className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tabular-nums">
                      40,465+
                    </p>
                    <p className="text-xs font-mono uppercase tracking-wider text-brand-accent mt-1">
                      Classical Hadiths
                    </p>
                    <p className="text-xs text-stone-500 mt-1">
                      7 major canonical collections
                    </p>
                  </div>
                  <div>
                    <p className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tabular-nums">
                      30+
                    </p>
                    <p className="text-xs font-mono uppercase tracking-wider text-brand-accent mt-1">
                      Languages
                    </p>
                    <p className="text-xs text-stone-500 mt-1">
                      QuranEnc, HadeethEnc & IslamHouse
                    </p>
                  </div>
                  <div>
                    <p className="font-playfair text-3xl md:text-4xl font-bold text-stone-900 tabular-nums">
                      100%
                    </p>
                    <p className="text-xs font-mono uppercase tracking-wider text-brand-accent mt-1">
                      Ad-Free Study
                    </p>
                    <p className="text-xs text-stone-500 mt-1">
                      Open access across all devices
                    </p>
                  </div>
                </section>

                {/* Core Capabilities (3-Column Open Prose) */}
                <section className="py-12 border-b border-stone-200/80">
                  <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-stone-400 mb-6">
                    What You Can Explore
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="space-y-2">
                      <p className="font-mono text-xs text-brand-accent">01. Qur'an & Audio</p>
                      <h3 className="font-playfair text-lg font-bold text-stone-900">
                        {tHome("Synced Recitation & Tafsir")}
                      </h3>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {tHome("Listen continuously or ayah-by-ayah, expand scholarly footnotes inline, bookmark verses, and open the full-screen player anytime.")}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="font-mono text-xs text-brand-accent">02. Dual Hadith Archive</p>
                      <h3 className="font-playfair text-lg font-bold text-stone-900">
                        {tHome("Books & Encyclopedia")}
                      </h3>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {tHome("Search classical books by chapter, Arabic text, or Hadith number, or browse HadeethEnc explanations, benefits, and vocabulary.")}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="font-mono text-xs text-brand-accent">03. Multimedia & Library</p>
                      <h3 className="font-playfair text-lg font-bold text-stone-900">
                        {tHome("Lectures, Books & Fatwas")}
                      </h3>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {tHome("Watch educational Islamic videos, listen to renowned Qur'an reciters, and read verified books, khutbahs, and Risalat Al-Haramain Tafseer.")}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Complete Qur'an PDF Editions Showcase with Book Cover */}
                <section className="py-12 border-b border-stone-200/80 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                    <div className="md:col-span-4 flex justify-center md:justify-start">
                      <a
                        href={
                          featuredPdfEdition?.pdf_url ||
                          "https://quranenc.com/downloads/pdf/english_rwwad.pdf"
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="group block w-48 sm:w-52 overflow-hidden rounded-xl shadow-md bg-stone-100"
                      >
                        <img
                          src={
                            featuredPdfEdition?.pdf_cover ||
                            "https://quranenc.com/downloads/pdf_covers/english_rwwad.png"
                          }
                          alt={
                            featuredPdfEdition?.title ||
                            "English Translation - Rowwad Translation Center Qur'an PDF Cover"
                          }
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = APP_IMAGES.manuscript;
                          }}
                          className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </a>
                    </div>

                    <div className="md:col-span-8 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-brand-accent">
                          Complete Qur&apos;an PDF Editions
                        </p>
                        {homePdfEditions.length > 0 && (
                          <div className="flex flex-wrap items-center gap-4">
                            <button
                              type="button"
                              onClick={() => setShowAllHomePdfs((prev) => !prev)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-stone-900 transition-colors"
                            >
                              <FileText size={14} />
                              <span>
                                {showAllHomePdfs
                                  ? "Hide Inline List"
                                  : `Quick List (${homePdfEditions.length})`}
                              </span>
                            </button>
                            <a
                              href="/surahs/pdfs"
                              onClick={(e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                                  e.preventDefault();
                                  setActiveSurah(null);
                                  useHadithStore.getState().setActiveCollectionId(null);
                                  setDesktopTab("quran-pdfs");
                                  setMobileTab("quran-pdfs");
                                }
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900 transition-colors"
                            >
                              <span>Open Qur&apos;an PDFs Page →</span>
                            </a>
                          </div>
                        )}
                      </div>

                      <h2 className="font-playfair text-2xl md:text-3xl font-bold text-stone-900">
                        {tHome("Download All 114 Surahs in PDF")}
                      </h2>
                      <p className="text-sm md:text-base text-stone-600 leading-relaxed max-w-2xl">
                        {tHome("Save complete Mushaf editions with translation and footnotes from QuranEnc for offline reading across desktop and mobile.")}
                      </p>

                      <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <a
                          href={
                            featuredPdfEdition?.pdf_url ||
                            "https://quranenc.com/downloads/pdf/english_rwwad.pdf"
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 bg-brand-accent text-white px-5 py-2.5 rounded-full text-xs font-semibold tracking-wider uppercase hover:opacity-95 transition-opacity shadow-sm"
                        >
                          <Download size={14} />
                          <span>
                            {featuredPdfEdition?.title ||
                              "English Translation - Rowwad Translation Center"}{" "}
                            (Full PDF
                            {featuredPdfEdition?.pdf_size
                              ? ` · ${(featuredPdfEdition.pdf_size / (1024 * 1024)).toFixed(1)} MB`
                              : " · 15.1 MB"}
                            )
                          </span>
                        </a>

                        <a
                          href={
                            featuredPdfEdition?.pdf_mobile_url ||
                            "https://quranenc.com/downloads/pdf/english_rwwad.mobile.pdf"
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-brand-accent border-b border-stone-300 hover:border-brand-accent pb-0.5 transition-colors"
                        >
                          <FileText size={14} className="text-brand-accent" />
                          <span>Mobile PDF</span>
                        </a>

                        {featuredPdfEdition?.pdf_pure_url && (
                          <a
                            href={featuredPdfEdition.pdf_pure_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-brand-accent border-b border-stone-300 hover:border-brand-accent pb-0.5 transition-colors"
                          >
                            <FileText size={14} className="text-brand-accent" />
                            <span>Clean Text PDF</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {showAllHomePdfs && homePdfEditions.length > 0 && (
                    <div className="pt-6 border-t border-stone-200/70 divide-y divide-stone-200/60 max-h-96 overflow-y-auto">
                      {homePdfEditions.map((ed) => (
                        <div
                          key={ed.key}
                          className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {ed.pdf_cover && (
                              <img
                                src={ed.pdf_cover}
                                alt={ed.title}
                                referrerPolicy="no-referrer"
                                className="w-8 h-11 object-cover rounded shrink-0 bg-stone-100"
                              />
                            )}
                            <span className="font-mono text-xs font-semibold text-brand-accent uppercase w-7 shrink-0">
                              {ed.language_iso_code}
                            </span>
                            <span className="font-medium text-stone-900 truncate">
                              {ed.title}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 shrink-0 pl-10 sm:pl-0">
                            {ed.pdf_url && (
                              <a
                                href={ed.pdf_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent hover:text-stone-900 transition-colors"
                              >
                                <Download size={13} />
                                <span>
                                  Full PDF
                                  {ed.pdf_size
                                    ? ` · ${(ed.pdf_size / (1024 * 1024)).toFixed(1)} MB`
                                    : ""}
                                </span>
                              </a>
                            )}
                            {ed.pdf_mobile_url && (
                              <a
                                href={ed.pdf_mobile_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-stone-500 hover:text-brand-accent transition-colors"
                              >
                                Mobile PDF
                              </a>
                            )}
                            {ed.pdf_pure_url && (
                              <a
                                href={ed.pdf_pure_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-stone-500 hover:text-brand-accent transition-colors"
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

                {/* API & Authentic Data Sources Info */}
                <section className="py-12 border-b border-stone-200/80">
                  <div className="mb-6">
                    <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-brand-accent mb-1.5">
                      Live Integrations & Endpoints
                    </p>
                    <h2 className="font-playfair text-2xl font-bold text-stone-900">
                      API & Authentic Data Sources
                    </h2>
                    <p className="text-sm text-stone-600 mt-1.5 max-w-2xl">
                      All Qur'anic texts, Tafsir footnotes, Hadith collections, audio streams, and scholarly publications are fetched directly from verified Islamic APIs.
                    </p>
                  </div>

                  <div className="divide-y divide-stone-200/70">
                    {API_SOURCES.map((api) => (
                      <div
                        key={api.name}
                        className="py-4 flex flex-col md:flex-row md:items-start justify-between gap-3"
                      >
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h3 className="font-playfair text-base font-bold text-stone-900">
                              {api.name}
                            </h3>
                            <span className="text-xs font-mono text-brand-accent">
                              {api.scope}
                            </span>
                          </div>
                          <p className="text-xs md:text-sm text-stone-600 leading-relaxed">
                            {api.detail}
                          </p>
                        </div>
                        <a
                          href={api.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-mono text-stone-500 hover:text-brand-accent transition-colors shrink-0 pt-0.5"
                        >
                          <span>{api.host}</span>
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Sacred Places Gallery Strip */}
                <section className="py-12 border-b border-stone-200/80">
                  <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-stone-400 mb-6">
                    Sacred Islamic Heritage
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                      <div className="aspect-[16/10] overflow-hidden rounded-xl bg-stone-100">
                        <img
                          src={APP_IMAGES.kaaba}
                          alt="Al-Masjid al-Haram in Makkah — Sanctuary of the Holy Kaaba"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-playfair text-sm font-semibold text-stone-900 mt-2.5">
                        Al-Masjid al-Haram, Makkah
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Sanctuary of the Holy Kaaba
                      </p>
                    </div>
                    <div>
                      <div className="aspect-[16/10] overflow-hidden rounded-xl bg-stone-100">
                        <img
                          src={APP_IMAGES.madinah}
                          alt="Al-Masjid an-Nabawi in Madinah — Mosque of the Prophet"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-playfair text-sm font-semibold text-stone-900 mt-2.5">
                        Al-Masjid an-Nabawi, Madinah
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Mosque of the Prophet ﷺ &amp; Green Dome
                      </p>
                    </div>
                    <div>
                      <div className="aspect-[16/10] overflow-hidden rounded-xl bg-stone-100">
                        <img
                          src={APP_IMAGES.arches}
                          alt="Classical Islamic mosque architecture and illuminated arches"
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="font-playfair text-sm font-semibold text-stone-900 mt-2.5">
                        Classical Mosque Architecture
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Timeless sanctuaries of learning & reflection
                      </p>
                    </div>
                  </div>
                </section>

                {/* Helpful Guide / FAQ (Open Hairline Accordion) */}
                <section className="py-12 border-b border-stone-200/80">
                  <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-stone-400 mb-4">
                    Quick Guide & Questions
                  </p>
                  <div className="divide-y divide-stone-200/70">
                    {HOME_FAQS.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div key={faq.q} className="py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            className="w-full flex items-center justify-between gap-4 text-left group"
                          >
                            <span className="font-playfair text-base md:text-lg font-semibold text-stone-900 group-hover:text-brand-accent transition-colors">
                              {tHome(faq.q)}
                            </span>
                            <ChevronDown
                              size={17}
                              className={`text-stone-400 shrink-0 transition-transform duration-200 ${
                                isOpen ? "rotate-180 text-brand-accent" : ""
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="text-sm text-stone-600 leading-relaxed mt-3 max-w-3xl">
                              {tHome(faq.a)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Clean Editorial Footer with About & Credits */}
                <footer className="pt-12 pb-8 space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                    {/* Brand & About Column */}
                    <div className="md:col-span-5 space-y-4">
                      <button
                        type="button"
                        onClick={scrollHomeToTop}
                        className="flex items-center gap-3 text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent rounded-lg"
                      >
                        <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm ring-1 ring-stone-200/80 shrink-0">
                          <img
                            src={APP_ICON_URL}
                            alt="Tafseel-al-Qur'an icon"
                            className="w-full h-full object-cover scale-[1.04]"
                          />
                        </div>
                        <div>
                          <p className="font-playfair text-xl font-bold text-stone-900 group-hover:text-brand-accent transition-colors">
                            Tafseel-al-Qur'an
                          </p>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Read · Understand · Reflect
                          </p>
                        </div>
                      </button>

                      <div className="space-y-2 pt-1">
                        <h3 className="font-playfair text-base font-bold text-stone-900">
                          About This Archive
                        </h3>
                        <p className="text-sm text-stone-600 leading-relaxed">
                          Tafseel-al-Qur&apos;an is a quiet, ad-free sanctuary uniting all 114 Surahs of the Holy Qur&apos;an with verse-by-verse audio and Tafsir footnotes, 40,465+ classical and encyclopedia Hadiths, audio lectures, scholarly books, and authentic fatwas in 30+ languages.
                        </p>
                        <button
                          type="button"
                          onClick={scrollHomeToAbout}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-accent hover:text-stone-900 transition-colors pt-1"
                        >
                          <span>Read Full About Story</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Explore Links Column */}
                    <div className="md:col-span-3 space-y-3">
                      <h3 className="font-playfair text-base font-bold text-stone-900">
                        Explore
                      </h3>
                      <nav aria-label="Footer Sections" className="flex flex-col items-start gap-2 text-sm text-stone-600">
                        <a
                          href="/surahs"
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openSurahsPage();
                            }
                          }}
                          className="py-1 hover:text-brand-accent transition-colors text-left"
                        >
                          All 114 Surahs
                        </a>
                        <a
                          href="/hadith/sahih-bukhari"
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openHadithCollection("sahih-bukhari");
                            }
                          }}
                          className="py-1 hover:text-brand-accent transition-colors text-left"
                        >
                          Classical Hadith Books
                        </a>
                        <a
                          href="/hadith/hadeethenc"
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openHadithCollection("hadeethenc");
                            }
                          }}
                          className="py-1 hover:text-brand-accent transition-colors text-left"
                        >
                          Hadith Encyclopedia
                        </a>
                        <a
                          href="/media"
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openMediaTab();
                            }
                          }}
                          className="py-1 hover:text-brand-accent transition-colors text-left"
                        >
                          Audio &amp; Video Media
                        </a>
                        <a
                          href="/library"
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openLibraryTab();
                            }
                          }}
                          className="py-1 hover:text-brand-accent transition-colors text-left"
                        >
                          Islamic Library &amp; PDFs
                        </a>
                        <a
                          href="/saved"
                          onClick={(e) => {
                            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                              e.preventDefault();
                              openSavedTab();
                            }
                          }}
                          className="py-1 hover:text-brand-accent transition-colors text-left"
                        >
                          Saved Archive
                        </a>
                      </nav>
                    </div>

                    {/* Craft, Credits, Contact & Sources Column */}
                    <div className="md:col-span-4 space-y-4">
                      <h3 className="font-playfair text-base font-bold text-stone-900">
                        Credits &amp; Contact
                      </h3>
                      <div className="space-y-2.5 text-sm text-stone-600">
                        <p>
                          Built &amp; Engineered by{" "}
                          <strong className="font-semibold text-stone-900">Rehan Ahmad (@reyhanamd)</strong>
                        </p>
                        <p>
                          Designed by{" "}
                          <strong className="font-semibold text-stone-900">Tahreem 🌻</strong>
                        </p>
                        <div className="pt-0.5 flex flex-col items-start gap-1.5">
                          <a
                            href="https://tafseel-al-quran.vercel.app/"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-brand-accent hover:text-stone-900 transition-colors"
                          >
                            <span>tafseel-al-quran.vercel.app</span>
                            <ExternalLink size={11} />
                          </a>
                          <a
                            href="mailto:rehan515ahmad@gmail.com"
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-brand-accent hover:text-stone-900 transition-colors"
                          >
                            <Mail size={13} />
                            <span>rehan515ahmad@gmail.com</span>
                          </a>
                          <a
                            href="https://github.com/reyhanamd/Tafseel-al-Quran"
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-mono text-brand-accent hover:text-stone-900 transition-colors"
                          >
                            <Github size={13} />
                            <span>github.com/reyhanamd/Tafseel-al-Quran</span>
                            <ExternalLink size={11} />
                          </a>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-stone-200/70">
                        <p className="text-xs font-semibold text-stone-800 mb-1">
                          Content &amp; Inquiries
                        </p>
                        <p className="text-xs text-stone-500 leading-relaxed">
                          For content feedback, corrections, or collaboration, contact{" "}
                          <a
                            href="mailto:rehan515ahmad@gmail.com"
                            className="text-brand-accent hover:text-stone-900 underline underline-offset-2"
                          >
                            rehan515ahmad@gmail.com
                          </a>
                          .
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-500">
                    <p>
                      © 2026{" "}
                      <a
                        href="https://tafseel-al-quran.vercel.app/"
                        className="hover:text-brand-accent transition-colors underline-offset-2 hover:underline"
                      >
                        Tafseel-al-Qur&apos;an
                      </a>{" "}
                      · Apache-2.0 License · Open &amp; Ad-Free Islamic Knowledge
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        Built by <strong className="font-semibold text-stone-800">Rehan Ahmad (@reyhanamd)</strong>
                      </span>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <span>
                        Designed by <strong className="font-semibold text-stone-800">Tahreem 🌻</strong>
                      </span>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <a
                        href="mailto:rehan515ahmad@gmail.com"
                        className="inline-flex items-center gap-1 font-mono text-brand-accent hover:text-stone-900 transition-colors"
                      >
                        <Mail size={12} />
                        <span>rehan515ahmad@gmail.com</span>
                      </a>
                      <span className="text-stone-300" aria-hidden="true">·</span>
                      <a
                        href="https://github.com/reyhanamd"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-brand-accent hover:text-stone-900 transition-colors"
                      >
                        <Github size={12} />
                        <span>@reyhanamd</span>
                      </a>
                    </div>
                  </div>
                </footer>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Audio Player Bar */}
        <PlayerBar />

        {/* Mobile Navigation */}
        <BottomNav />
      </main>
      </div>
    </div>
  );
}
