# Delon News — Arabic News Reader, Classifier & Rehamna Newspaper

Delon collects Arabic news from **90 RSS feeds on 64 Moroccan news sites**, classifies every
story, follows everything about the **Rehamna province (الرحامنة)**, and prints it as a
**front-page newspaper PDF with photos**. It runs as a **Windows app**, a **standalone Android
app** (no PC or server needed) and a **web app**.

![Delon desktop](screenshots/reader-light.png)

<p align="center">
  <img src="screenshots/mobile-home.png" width="24%" alt="Home (cards)" />
  <img src="screenshots/mobile-article.png" width="24%" alt="Article" />
  <img src="screenshots/mobile-normal.png" width="24%" alt="Home (normal list)" />
  <img src="screenshots/mobile-settings.png" width="24%" alt="Profile and settings" />
</p>

---

## Download

Every push publishes a new release automatically.

| Platform | File | Get it |
|---|---|---|
| Android 6+ | `Delon.apk` | [Latest release](https://github.com/Ayyoubsghuri/Delon-News-Feed-Classifier/releases/latest) |
| Windows 10/11 | `Delon.exe` | [Latest release](https://github.com/Ayyoubsghuri/Delon-News-Feed-Classifier/releases/latest) |
| Web / server | — | `python main.py` — see [Run from source](#run-from-source) |

The APK is debug-signed: allow **"Install unknown apps"** to install it. If an older version
shows the old icon, uninstall it first.

---

## Features

### Reading
- **Two layouts — Cards (default) or Normal list.** Cards show the source logo with a verified
  tick, the time, a bold headline, a large rounded photo, the reading time and category, and
  bookmark / share buttons. Normal is a compact list grouped by today / yesterday / earlier.
  Switch with the layout button on the home header (phone) or the list header (desktop), or in
  **Profile → شكل الأخبار**.
- **Popular news deck** (cards layout): the latest photo stories stacked; swipe for the next.
- **Article view**: full-width photo, source header, large headline, *by source · category ·
  reading time*, AI summary, adjustable text size, bookmark, share, open the site, delete.
- **Default image** for stories without a photo (source logo + name).
- **Search, category filters, bookmarks (All / Unread / Read), read/unread tracking.**
- **Light / dark / system theme**, IBM Plex Sans Arabic throughout, smooth animations.

### Rehamna (الرحامنة)
- Dedicated page showing **today** by default, with Yesterday · Today+yesterday · Week · All,
  and today / yesterday / week counters.
- Detection words — the province, Ben Guerir, Sidi Bou Othmane and all communes in Arabic and
  Latin — live in [`json/rehamna.json`](json/rehamna.json) and are editable in the app. Stories
  that mention Rehamna are always kept, even without other watch-list keywords.

### Front-page newspaper PDF
<img src="screenshots/rehamna-newspaper.png" width="320" align="right" alt="Rehamna newspaper" />

- Masthead **أخبار الرحامنة** with date, issue number and a headlines strip, a lead story with a
  large photo, an editorial (written by AI from all stories when an OpenRouter key is set),
  an "in this issue" box, then three right-to-left columns of stories with photos.
- Generated **on the phone** (share sheet to save / send / print) or by the server
  (`/rehamna/newspaper.pdf`), today by default.

<br clear="right" />

### Statistics & feed health
- Articles per day (with Rehamna), categories, top sources, publishing hours — 7 / 30 / 90 days.
- **Feed health**: every feed is checked on each update or with **Check now** —
  *Working feeds X of 90* plus each problem with its reason: SSL certificate error,
  HTTP 4xx/5xx, timeout, site not found, HTML page instead of a feed, empty feed, broken XML,
  or XML errors repaired automatically.

### News engine (server and phone)
- Tolerant RSS/Atom parsing (repairs broken XML), duplicate and near-duplicate removal
  (TF-IDF), Arabic normalization.
- Classification with weighted Arabic keywords into
  شؤون جهوية · شؤون أمنية · شؤون سياسية · مجالس منتخبة · مختلفات.
- Places + keywords watch-lists, category balancing, AI summaries (OpenRouter, optional).
- Server extras: daily Excel / Word reports, feed management API, SharedCount share counts.

---

## Android app — standalone

`Delon.apk` does everything on the phone — **no computer or server needed**:
fetching all feeds (native HTTP), classifying, storing (IndexedDB, 7 / 30 / 90 days; bookmarks
kept forever), auto-updating when opened and with pull-to-refresh, and building the newspaper
PDF. Sources, Rehamna words, AI key, theme, layout and retention are set in **Profile**.

Preview the phone UI in a browser: `http://localhost:3000/?mobile=1`.

## Windows app

Double-click `Delon.exe`: the backend starts and Delon opens in its own window. Data lives in
`%APPDATA%\Delon`; put `secret.env` next to the exe for AI / SharedCount keys.

| Option | Effect |
|---|---|
| `--lan` | Also listen on your Wi-Fi so other devices can open Delon in a browser |
| `--port 5000` | Preferred port (the next free one is used if busy) |
| `--browser` | Open in your web browser instead of an app window |
| `--headless` | Run only the server |

---

## Configuration (`secret.env`)

```env
OPENROUTER_API_KEY=sk-or-...            # AI summaries + newspaper editorial (optional)
OPENROUTER_MODEL=openai/gpt-4o-mini     # any OpenRouter model id
SHARED_API_KEY=...                      # SharedCount share counts (optional)
```

Everything works without these keys. On Android the OpenRouter key is entered in Profile.

---

## Run from source

Python 3.11 is recommended.

```bash
pip install -r requirements-desktop.txt   # lean; requirements.txt adds the heavy ML extras
python main.py                            # http://localhost:5000
```

Frontend development:

```bash
cd delon-frontend
npm ci
npm start          # http://localhost:3000 (desktop UI) — add ?mobile=1 for the phone UI
npm run build      # then copy delon-frontend/build → build/
```

### Build the apps yourself

Windows (Python 3.11):

```bash
cd delon-frontend && npm ci && npm run build && cd ..
rmdir /s /q build & xcopy /e /i delon-frontend\build build
pip install -r requirements-desktop.txt
pyinstaller delon.spec        # → dist\Delon.exe
```

Android (Android SDK + Java 21):

```bash
cd delon-frontend
npm ci && npm run build
npx cap add android
python3 scripts/android-icons.py      # big DELON launcher icon
python3 scripts/android-nosplash.py   # open straight into the app
npx cap sync android
cd android && ./gradlew assembleDebug
```

To publish a new release, bump [`VERSION`](VERSION) and push.

---

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/articles?days=1&category=&source=&q=` | Stored articles |
| GET | `/fetch-rss` | Fetch all feeds, classify and store today's news |
| GET | `/rehamna/articles?days=7` | Articles about Rehamna |
| GET | `/rehamna/newspaper.pdf?days=1&limit=40&ai=1&download=1` | Front-page PDF |
| GET | `/feeds/health` · `?run=1` | Last feed check · check every feed now |
| GET | `/analytics/overview?days=30` | Dashboard data |
| GET | `/get-article-summary?article_id=` | AI summary |
| GET | `/get-share-counts?url=` | Social share counts |
| DELETE | `/delete?article_id=&article_title=` | Delete an article (skipped in future fetches) |
| POST | `/add-rss-feed` `{ "url": "…" }` | Find and add a website's RSS feed |
| GET/POST/DELETE | `/keywords/*`, `/places/*` | Manage watch-lists |

---

## Project structure

```
main.py                    Flask API: aggregation, classification, reports, feed health
newspaper_pdf.py           Rehamna newspaper PDF (ReportLab + Arabic shaping)
desktop.py · delon.spec    Windows launcher and PyInstaller recipe
json/                      Feeds, keywords, places, Rehamna words, classifier rules
fonts/                     Newspaper fonts for the server PDF (OFL)
build/                     Compiled web app served by Flask
delon-frontend/src/
  App.js, components/      Desktop / web reader
  mobile/                  Android app (UI) and mobile/engine (fetch, classify, store, PDF)
  css/murekkep.css         Shared theme (colours, IBM Plex Sans Arabic)
delon-frontend/scripts/    Data copy, Android icon and no-splash scripts
.github/workflows/         Builds Delon.exe and Delon.apk and publishes releases
VERSION                    Release version
```

## Tech stack
Flask · SQLite · React · Tailwind CSS · framer-motion · Recharts · Capacitor · jsPDF ·
PyInstaller · pywebview · ReportLab · scikit-learn · OpenRouter

## License
Private / internal use. Bundled fonts (IBM Plex Sans Arabic, Noto Naskh/Kufi Arabic, Lalezar,
Cairo, Tajawal) are under the SIL Open Font License — see `fonts/licenses/`,
`delon-frontend/src/fonts-m/` and `delon-frontend/src/mobile/fonts/`.
