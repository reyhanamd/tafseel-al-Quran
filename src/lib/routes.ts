import type { NavTab } from "@/stores/useAppStore";

export const SURAH_SLUGS: Record<number, string> = {
  1: "1-al-faatiha",
  2: "2-al-baqara",
  3: "3-aal-i-imraan",
  4: "4-an-nisaa",
  5: "5-al-maaida",
  6: "6-al-anaam",
  7: "7-al-araaf",
  8: "8-al-anfaal",
  9: "9-at-tawba",
  10: "10-yunus",
  11: "11-hud",
  12: "12-yusuf",
  13: "13-ar-rad",
  14: "14-ibrahim",
  15: "15-al-hijr",
  16: "16-an-nahl",
  17: "17-al-israa",
  18: "18-al-kahf",
  19: "19-maryam",
  20: "20-taa-haa",
  21: "21-al-anbiyaa",
  22: "22-al-hajj",
  23: "23-al-muminoon",
  24: "24-an-noor",
  25: "25-al-furqaan",
  26: "26-ash-shuaraa",
  27: "27-an-naml",
  28: "28-al-qasas",
  29: "29-al-ankaboot",
  30: "30-ar-room",
  31: "31-luqman",
  32: "32-as-sajda",
  33: "33-al-ahzaab",
  34: "34-saba",
  35: "35-faatir",
  36: "36-yaseen",
  37: "37-as-saaffaat",
  38: "38-saad",
  39: "39-az-zumar",
  40: "40-ghafir",
  41: "41-fussilat",
  42: "42-ash-shura",
  43: "43-az-zukhruf",
  44: "44-ad-dukhaan",
  45: "45-al-jaathiya",
  46: "46-al-ahqaf",
  47: "47-muhammad",
  48: "48-al-fath",
  49: "49-al-hujuraat",
  50: "50-qaaf",
  51: "51-adh-dhaariyat",
  52: "52-at-tur",
  53: "53-an-najm",
  54: "54-al-qamar",
  55: "55-ar-rahmaan",
  56: "56-al-waaqia",
  57: "57-al-hadid",
  58: "58-al-mujaadila",
  59: "59-al-hashr",
  60: "60-al-mumtahana",
  61: "61-as-saff",
  62: "62-al-jumua",
  63: "63-al-munaafiqoon",
  64: "64-at-taghaabun",
  65: "65-at-talaaq",
  66: "66-at-tahrim",
  67: "67-al-mulk",
  68: "68-al-qalam",
  69: "69-al-haaqqa",
  70: "70-al-maaarij",
  71: "71-nooh",
  72: "72-al-jinn",
  73: "73-al-muzzammil",
  74: "74-al-muddaththir",
  75: "75-al-qiyaama",
  76: "76-al-insaan",
  77: "77-al-mursalaat",
  78: "78-an-naba",
  79: "79-an-naaziaat",
  80: "80-abasa",
  81: "81-at-takwir",
  82: "82-al-infitaar",
  83: "83-al-mutaffifin",
  84: "84-al-inshiqaaq",
  85: "85-al-burooj",
  86: "86-at-taariq",
  87: "87-al-alaa",
  88: "88-al-ghaashiya",
  89: "89-al-fajr",
  90: "90-al-balad",
  91: "91-ash-shams",
  92: "92-al-lail",
  93: "93-ad-dhuhaa",
  94: "94-ash-sharh",
  95: "95-at-tin",
  96: "96-al-alaq",
  97: "97-al-qadr",
  98: "98-al-bayyina",
  99: "99-az-zalzala",
  100: "100-al-aadiyaat",
  101: "101-al-qaaria",
  102: "102-at-takaathur",
  103: "103-al-asr",
  104: "104-al-humaza",
  105: "105-al-fil",
  106: "106-quraish",
  107: "107-al-maaun",
  108: "108-al-kawthar",
  109: "109-al-kaafiroon",
  110: "110-an-nasr",
  111: "111-al-masad",
  112: "112-al-ikhlaas",
  113: "113-al-falaq",
  114: "114-an-naas",
};

export function getSurahHref(surahNumber: number): string {
  const slug = SURAH_SLUGS[surahNumber];
  return slug ? `/surah/${slug}` : `/surah/${surahNumber}`;
}

export function getHadithHref(collectionId: string): string {
  return `/hadith/${encodeURIComponent(collectionId)}`;
}

export function getSectionHref(tab: NavTab): string {
  switch (tab) {
    case "surahs":
      return "/surahs";
    case "quran-pdfs":
      return "/surahs/pdfs";
    case "hadith":
      return "/hadith";
    case "media":
      return "/media";
    case "library":
      return "/library";
    case "bookmarks":
      return "/saved";
    case "discover":
    default:
      return "/";
  }
}

export function buildRouteUrl(
  tab: NavTab,
  surahNumber: number | null,
  collectionId: string | null
): string {
  if (surahNumber && surahNumber >= 1 && surahNumber <= 114) {
    return getSurahHref(surahNumber);
  }
  if (collectionId) {
    return getHadithHref(collectionId);
  }
  return getSectionHref(tab);
}

export interface ParsedRoute {
  tab: NavTab;
  surahNumber: number | null;
  collectionId: string | null;
  searchQuery: string | null;
  hadQueryOrLegacyParams: boolean;
}

export function parseRouteFromLocation(pathname: string, search: string): ParsedRoute {
  const cleanPath = (pathname || "/").replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(search || "");
  const q = params.get("q");

  const surahPathMatch = cleanPath.match(/^\/surah\/(\d+)(?:-[a-z0-9-]+)?$/i);
  if (surahPathMatch) {
    const num = Number(surahPathMatch[1]);
    if (Number.isInteger(num) && num >= 1 && num <= 114) {
      return {
        tab: "surahs",
        surahNumber: num,
        collectionId: null,
        searchQuery: q,
        hadQueryOrLegacyParams: false,
      };
    }
  }

  const hadithPathMatch = cleanPath.match(/^\/hadith\/([^/]+)$/i);
  if (hadithPathMatch) {
    return {
      tab: "hadith",
      surahNumber: null,
      collectionId: decodeURIComponent(hadithPathMatch[1]),
      searchQuery: q,
      hadQueryOrLegacyParams: false,
    };
  }

  if (cleanPath === "/surahs/pdfs" || cleanPath === "/quran-pdfs") {
    return {
      tab: "quran-pdfs",
      surahNumber: null,
      collectionId: null,
      searchQuery: q,
      hadQueryOrLegacyParams: cleanPath === "/quran-pdfs",
    };
  }
  if (cleanPath === "/surahs") {
    return { tab: "surahs", surahNumber: null, collectionId: null, searchQuery: q, hadQueryOrLegacyParams: false };
  }
  if (cleanPath === "/hadith") {
    return { tab: "hadith", surahNumber: null, collectionId: null, searchQuery: q, hadQueryOrLegacyParams: false };
  }
  if (cleanPath === "/media") {
    return { tab: "media", surahNumber: null, collectionId: null, searchQuery: q, hadQueryOrLegacyParams: false };
  }
  if (cleanPath === "/library") {
    return { tab: "library", surahNumber: null, collectionId: null, searchQuery: q, hadQueryOrLegacyParams: false };
  }
  if (cleanPath === "/saved" || cleanPath === "/bookmarks") {
    return { tab: "bookmarks", surahNumber: null, collectionId: null, searchQuery: q, hadQueryOrLegacyParams: cleanPath === "/bookmarks" };
  }

  // Backward-compatible legacy query parameters (?surah=18, ?hadith=sahih-bukhari, ?section=media)
  const surahParam = params.get("surah");
  if (surahParam) {
    const parsed = Number(surahParam);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 114) {
      return {
        tab: "surahs",
        surahNumber: parsed,
        collectionId: null,
        searchQuery: q,
        hadQueryOrLegacyParams: true,
      };
    }
  }

  const hadithParam = params.get("hadith");
  if (hadithParam) {
    return {
      tab: "hadith",
      surahNumber: null,
      collectionId: hadithParam,
      searchQuery: q,
      hadQueryOrLegacyParams: true,
    };
  }

  const sectionParam = params.get("section");
  if (sectionParam) {
    const normalized = sectionParam === "saved" ? "bookmarks" : sectionParam;
    const validTabs: NavTab[] = ["discover", "surahs", "quran-pdfs", "hadith", "media", "library", "bookmarks"];
    if (validTabs.includes(normalized as NavTab)) {
      return {
        tab: normalized as NavTab,
        surahNumber: null,
        collectionId: null,
        searchQuery: q,
        hadQueryOrLegacyParams: true,
      };
    }
  }

  return {
    tab: "discover",
    surahNumber: null,
    collectionId: null,
    searchQuery: q,
    hadQueryOrLegacyParams: false,
  };
}
