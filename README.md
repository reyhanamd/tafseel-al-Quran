<div align="center">
  <img src="public/assets/aistudio/file_000000003b948210b0d793f33701051a_154fd145.png" alt="Tafseel-al-Qur'an Logo" width="120" style="border-radius: 24px;" />
  <h1>Tafseel-al-Qur'an</h1>
  <p><strong>Read · Understand · Reflect</strong></p>
  <p>
    A serene, ad-free Islamic knowledge web application uniting the complete <strong>Holy Qur'an</strong>, multilingual <strong>Tafsir &amp; footnotes</strong>, <strong>40,465+ Prophetic Hadiths</strong> across classical &amp; encyclopedia sources, <strong>Qur'an reciters</strong>, <strong>lectures &amp; video programs</strong>, <strong>in-page PDF reading</strong>, and a universal <strong>Saved Archive</strong>.
  </p>
  <p>
    <strong>Live App:</strong> <a href="https://tafseel-al-quran.vercel.app">https://tafseel-al-quran.vercel.app</a><br />
    Built &amp; Engineered by <strong>Rehan Ahmad</strong> · Designed by <strong>Tahreem 🌻</strong><br />
    Contact &amp; Content: <a href="mailto:rehan515ahmad@gmail.com">rehan515ahmad@gmail.com</a> · GitHub: <a href="https://github.com/reyhanamd">@reyhanamd</a>
  </p>
</div>

---

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Core Features](#core-features)
- [Authentic API Integrations](#authentic-api-integrations)
- [Design System & Typography](#design-system--typography)
- [Architecture & Project Structure](#architecture--project-structure)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Author, Design & Contact](#author-design--contact)
- [License](#license)

---

## Overview

**Tafseel-al-Qur'an** is built as an open, distraction-free reading sanctuary for daily study and deeper Islamic scholarship. Instead of fragmenting Qur'an recitation, Tafsir, Hadith books, scholarly explanations, audio/video lectures, and downloadable PDFs across dozens of disconnected websites, Tafseel-al-Qur'an brings them together in a unified, responsive web application on a warm alabaster reading canvas (`#FDFBF7`).

Every resource is fetched live from verified, authentic Islamic content APIs without advertisements, clutter, or paywalls. The app works seamlessly across desktop and mobile viewports—including step-by-step phone navigation-bar back button support, persistent audio playback, and inline multi-page PDF rendering directly inside the webpage.

---

## Screenshots

### Home & Sanctuary Hero (Desktop)
![Home Hero Screenshot](docs/screenshots/home-hero.png)

### Home Footer, About Archive & Credits
![Home Footer Screenshot](docs/screenshots/home-footer.png)

### 114 Surahs Directory & Reader with Tafsir Footnotes
| Surah Directory | Surah Reader & Recitation |
| :---: | :---: |
| ![Surah Directory](docs/screenshots/surah-directory.png) | ![Surah Reader](docs/screenshots/surah-reader.png) |

### Dual Hadith Archive, Media Hub, Library & Saved Archive
| Classical Hadith Books | Media & Qur'an Reciters |
| :---: | :---: |
| ![Hadith View](docs/screenshots/hadith-view.png) | ![Media View](docs/screenshots/media-view.png) |

| Islamic Library & In-Page PDF Reader | Saved Archive Hub |
| :---: | :---: |
| ![Library View](docs/screenshots/library-view.png) | ![Saved View](docs/screenshots/saved-view.png) |

### Mobile Sanctuary View
<div align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Mobile Home View" width="320" />
</div>

---

## Core Features

### 1. Noble Qur'an (`SurahDirectoryView` & `SurahView`)
- **Complete 114 Surahs (6,236 Ayahs):** Browse all Surahs with Makkah/Madinah revelation classification, verse counts, Arabic script, English meanings, and instant search by name, meaning, Arabic title, or Surah number.
- **Uthmani Script & Multilingual Translations:** High-legibility `Amiri` Arabic typography paired with 30+ multilingual translation and Tafsir editions via **QuranEnc** (including *Saheeh International*, *Rowwad Translation Center*, *Al-Mukhtasar Tafsir*, Urdu, French, Turkish, Indonesian, and more).
- **Expandable Tafsir Footnotes:** Inline scholarly notes and explanations toggle directly beneath each verse.
- **Verse-by-Verse & Full-Surah Audio:** Listen to individual ayahs or play an entire Surah continuously with Mishary Rashid Alafasy recitation audio via **Al-Quran Cloud**.
- **Complete Qur'an PDF Editions on Home:** Direct access on the Home page to browse and download all 38+ full-Mushaf PDF editions with book cover previews (Full PDF, Mobile PDF, and Clean Text PDF).

### 2. Separated Dual Hadith Archive (`HadithView` & `Sidebar`)
- **7 Canonical Classical Collections (40,465+ Hadiths via HadithAPI):**
  - *Sahih al-Bukhari* (7,276 hadiths · 99 chapters)
  - *Sahih Muslim* (7,564 hadiths · 56 chapters)
  - *Jami' Al-Tirmidhi* (3,956 hadiths · 50 chapters)
  - *Sunan Abu Dawood* (5,274 hadiths · 43 chapters)
  - *Sunan Ibn-e-Majah* (4,341 hadiths · 39 chapters)
  - *Sunan An-Nasa'i* (5,761 hadiths · 52 chapters)
  - *Mishkat Al-Masabih* (6,293 hadiths · 29 chapters)
  - Includes chapter filtering, authenticity status filter (`Sahih`, `Hasan`, `Da'eef`), search by Arabic/English text or Hadith number, plus Urdu translation alongside Arabic and English.
- **Encyclopedia & Authentic Explanations:**
  - **HadeethEnc Encyclopedia:** 30+ languages, category explorer, narration grade, scholarly explanations, lessons/benefits (*hints*), and Arabic word meanings.
  - **IslamHouse Sunnah Archive:** 1,271+ curated Sunnah materials with inline detail modals and downloadable attachments.
  - **Risalat Al-Haramain Hadiths:** Prophetic narrations from the Presidency of Religious Affairs of the Two Holy Mosques.
  - **All Hadith PDF Books:** Direct access to complete Bukhari, Muslim, Tirmidhi, and 160+ Hadith PDF books.

### 3. Multimedia Hub (`MediaView`)
- **Qur'an Reciters:** Dedicated tabs for *Whole Qur'an Recitations*, *Teaching Qur'an (Children)*, and *Selected Qur'an Recitations* with track drawers and queue playback.
- **Audio Lectures:** Multilingual MP3 lectures streamable directly in the persistent player bar.
- **Video Programs:** Embedded HTML5 video player modal for Islamic lectures and educational programs.
- **Viewport-Safe Language Selector:** Clean dropdown supporting dozens of world languages without horizontal screen overflow.

### 4. Islamic Library & In-Page PDF Reader (`LibraryView` & `InPagePdfViewer`)
- **5 Curated Sections:** *Books & PDFs*, *Qur'an Tafseer* (Risalat Al-Haramain), *Articles*, *Fatwas*, and *Khutbahs*.
- **In-Page PDF Rendering (`pdfjs-dist`):** Clicking **Read Inside Page** on any Khutbah, book, or PDF attachment renders **every page directly inside the webpage modal** (canvas-rendered via `pdfjs-dist` with zoom/page scrolling) instead of forcing users to leave the site, alongside optional direct PDF download.

### 5. Universal Persistent Saved Archive (`BookmarksView` & `useBookmarkStore`)
- **Save Anything Across the Entire App:** Bookmark button available on:
  - Individual **Qur'an Verses** (from both `SurahView` and the `PlayerBar`, preserving Tafsir footnotes)
  - **Hadiths** (Classical Books, HadeethEnc full explanations/benefits, IslamHouse Sunnah, Risalat Al-Haramain)
  - **Library Materials** (Books/PDFs, Tafseer, Articles, Fatwas, Khutbahs)
  - **Media** (Qur'an Reciters, Audio Lectures, Video Programs)
- **Origin Transparency:** Every saved entry clearly displays its exact source badge (`sourceLabel`, e.g., `Qur'an · Surah Al-Faatiha (1:1)` or `Hadith · Sahih Bukhari #1`), timestamp, and category filter (`All`, `Qur'an`, `Hadith`, `Library`, `Media`) with search.
- **Tap to View Full Saved Data:** Opening any saved item opens a complete reader modal showing full Arabic text, translation, Tafsir/explanation notes, inline all-page PDF reader for PDF attachments, inline audio playback, or inline video player—plus a **one-tap "Open Original Source"** button that navigates straight back (and scrolls/highlights the exact saved Ayah in `SurahView`).

### 6. Persistent Audio Engine (`PlayerBar` & `useAudioStore`)
- Persistent HTML5 audio bar anchored above mobile navigation and clean across desktop views.
- Expandable full-screen Sanctuary Player with synced Arabic/translation verse tracking, footnotes drawer, queue manager, playback speed (`0.75x`, `1x`, `1.25x`, `1.5x`), repeat modes (`Off`, `Repeat All`, `Repeat One`), continuous vs. ayah-by-ayah playback, and volume slider.

### 7. Native-Feel Mobile Back Navigation (`useBackNavigation.ts`)
- Synchronizes React navigation tabs, open Surahs, open Hadith collections, expanded PlayerBar, and all detail/PDF/video modals with browser `window.history` (`replaceState`, `pushState`, and `popstate`).
- Pressing the **phone navigation-bar Back button** steps backward **one screen at a time** (closing open modals/readers -> returning to Surah/Hadith list -> returning to previous tab -> Home) rather than abruptly closing the entire web app.

---

## Authentic API Integrations

| Provider | Endpoint / Scope | Data Provided |
| :--- | :--- | :--- |
| **Al-Quran Cloud** | `https://api.alquran.cloud/v1` | 114 Surahs metadata, Uthmani Arabic script, Mishary Alafasy verse audio |
| **QuranEnc** | `https://quranenc.com/api/v1` | 38+ multilingual translations, Al-Mukhtasar Tafsir, scholarly footnotes, Mushaf PDFs & covers |
| **HadithAPI** | `https://hadithapi.com/api` | 40,465+ canonical Hadiths across 7 classical collections with chapters & Urdu/English/Arabic |
| **HadeethEnc** | `https://hadeethenc.com/api/v1` | Categorized encyclopedia narrations in 30+ languages with explanations, lessons & vocabulary |
| **IslamHouse v3** | `https://api3.islamhouse.com/v3` | Videos, MP3 Audio Lectures, Whole Qur'an Reciters, Books, Articles, Fatwas, Khutbahs & Sunnah |
| **Risalat Al-Haramain** | `https://risala.prh.gov.sa` | Two Holy Mosques portal for Qur'an Tafseer, Hadiths, and searchable publications |
| **Islamic Content Portal** | `https://dev.islamiccontent.org/` | Unified Islamic API directory reference |

---

## Design System & Typography

Tafseel-al-Qur'an follows a calm, editorial manuscript aesthetic designed for long-form sacred reading:

| Token | Value | Usage |
| :--- | :--- | :--- |
| `brand-background` | `#FDFBF7` | Warm Alabaster primary reading canvas across all views |
| `brand-accent` | `#B48E4B` | Muted Sanctuary Gold for active tabs, highlights, and primary CTAs |
| `stone-900` | `#1C1917` | Primary high-contrast body & heading ink |
| `stone-500` | `#78716C` | Muted metadata, captions, and secondary labels |
| `stone-100` | `#F5F5F4` | Subtle card surfaces and image frames |

- **Typography Pairing:**
  - **Display & Headings:** `Playfair Display`
  - **Arabic & Qur'anic Script:** `Amiri`
  - **UI & Translations:** `Inter`
  - **Indices, Verse Numbers & Technical Metadata:** `JetBrains Mono` (`tabular-nums`)

---

## Architecture & Project Structure

```text
Tafseel-al-Qur'an/
├── index.html                          # Entry HTML, metadata, OpenGraph & app favicon
├── metadata.json                       # Application manifest metadata
├── package.json                        # Scripts & dependencies
├── tsconfig.json                       # TypeScript configuration
├── vite.config.ts                      # Vite + Tailwind v4 configuration
├── .env.example                        # Environment variable declarations
├── docs/
│   └── screenshots/                    # Live desktop & mobile screenshots for README
│       ├── home-hero.png
│       ├── home-footer.png
│       ├── surah-directory.png
│       ├── surah-reader.png
│       ├── hadith-view.png
│       ├── media-view.png
│       ├── library-view.png
│       ├── saved-view.png
│       └── mobile-home.png
├── public/
│   └── assets/aistudio/                # App icon / brand emblem assets
└── src/
    ├── main.tsx                        # React 19 application bootstrap
    ├── App.tsx                         # Root layout, desktop top nav, Home hero/FAQ/about/footer, History API router
    ├── index.css                       # Tailwind v4 theme variables & font imports
    ├── lib/
    │   ├── api.ts                      # Live API clients (Al-Quran Cloud, QuranEnc, HadeethEnc, IslamHouse, Risala)
    │   ├── types.ts                    # TypeScript interfaces across Qur'an, Hadith, Media, Library & Audio
    │   ├── images.ts                   # Sanctuary & manuscript imagery helpers
    │   └── useBackNavigation.ts        # Overlay & route history stack manager for phone back-button support
    ├── stores/
    │   ├── useAppStore.ts              # Global active tab, Surah list, translation key, reciter & scroll target
    │   ├── useAudioStore.ts            # Persistent audio queue, play/pause, repeat, speed & progress state
    │   ├── useBookmarkStore.ts         # Persistent universal Saved Archive (localStorage + legacy migration)
    │   └── useHadithStore.ts           # Classical & Encyclopedia Hadith collections, chapters, search & pagination
    └── components/
        ├── layout/
        │   ├── Sidebar.tsx             # Hadith collection sidebar (desktop) & mobile drawer navigation
        │   ├── BottomNav.tsx           # Mobile 6-tab bottom navigation bar
        │   └── PlayerBar.tsx           # Persistent Spotify-style mini player + full-screen Sanctuary player
        ├── quran/
        │   ├── SurahDirectoryView.tsx  # Searchable 114-Surah directory with Makki/Madani/PDF filters
        │   ├── SurahView.tsx           # Verse-by-verse Qur'an reader, Tafsir footnotes, audio & ayah scroll target
        │   ├── HadithView.tsx          # Classical Hadith Books, HadeethEnc, IslamHouse Sunnah, Risala & Hadith PDFs
        │   └── BookmarksView.tsx       # Universal Saved Archive with source badges, full-content modal & source jump
        ├── media/
        │   └── MediaView.tsx           # Qur'an Reciters, MP3 Audio Lectures & Video Programs
        └── library/
            ├── LibraryView.tsx         # Books & PDFs, Qur'an Tafseer, Articles, Fatwas & Khutbahs
            └── InPagePdfViewer.tsx     # Multi-page canvas PDF reader powered by pdfjs-dist
```

---

## Tech Stack

- **Frontend Framework:** React 19 + TypeScript 5.8
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **State Management:** Zustand 5 (with `persist` middleware for Saved items)
- **Motion & Transitions:** Motion (`motion/react`)
- **UI Primitives & Icons:** Radix UI (`@radix-ui/react-dropdown-menu`, `@radix-ui/react-scroll-area`, `@radix-ui/react-slider`) + Lucide React
- **In-Page PDF Engine:** Mozilla PDF.js (`pdfjs-dist`)

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18.x` (tested on Node 22)
- **npm** `>= 9.x`

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/reyhanamd/Tafseel-al-Quran.git
cd Tafseel-al-Quran

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional)
cp .env.example .env

# 4. Start the development server on port 3000
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build & Type Check

```bash
# Run TypeScript type checking
npm run lint

# Build production bundle into dist/
npm run build

# Preview production build
npm run preview
```

---

## Author, Design & Contact

<div align="left">

| Role | Details |
| :--- | :--- |
| **Live Website** | [`https://tafseel-al-quran.vercel.app`](https://tafseel-al-quran.vercel.app) |
| **Curated, Built & Engineered by** | **Rehan Ahmad** |
| **Designed by** | **Tahreem 🌻** |
| **GitHub** | [`https://github.com/reyhanamd`](https://github.com/reyhanamd) (`@reyhanamd`) |
| **Gmail (Content & Inquiries)** | [`rehan515ahmad@gmail.com`](mailto:rehan515ahmad@gmail.com) |

</div>

For content feedback, Islamic source verification, corrections, feature suggestions, or collaboration, feel free to reach out anytime at **[rehan515ahmad@gmail.com](mailto:rehan515ahmad@gmail.com)**.

---

## License & Community

This project is open source and licensed under the **[Apache License 2.0](LICENSE)** (`SPDX-License-Identifier: Apache-2.0`).

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

<p align="center">
  <em>© 2026 Tafseel-al-Qur'an · Built by Rehan Ahmad · Designed by Tahreem 🌻</em>
</p>
