# The Observatory — Kanaputz Research Station

## Project Overview
A narrative web experience for the Kanaputz universe. Players explore a fictional research station desk scene, discovering clues about mysterious creatures through interactive elements. Content unlocks progressively across 5 waves released purely on time (design brief v13) — no engagement thresholds, no accounts.

**Live site:** https://aetherartstudio.github.io/observatory/
**Deployment:** GitHub Pages from `master` branch — every push to master auto-deploys.

## Project Structure

```
D:/Dropbox/Kanaputz/observatory-v2/
├── index.html          # Single-page app, all HTML structure
├── css/style.css       # All styling (zones, overlays, monitors, effects)
├── js/
│   ├── app.js          # Main application logic (hotspots, safe, map, cassette, UV lamp, pinboard)
│   ├── lang.js         # Choice of language (EN / zh-TW / zh-CN): `KanaputzLang.get()/set()`, kept in localStorage `kanaputz_lang`
│   ├── i18n.js         # The texts in the chosen language: puts `text.zh-*.js` into the data, the labels and `tr()`
│   ├── text.zh-TW.js   # Made by tools/translation-to-js.py from the translation check file — never edited by hand (also text.zh-CN.js)
│   ├── waves.js        # Wave system controller — progressive disclosure, state persistence, debug panel
│   ├── data.js         # All content data (sightings, journal, pinboard items, map dots, UV items, dossier)
│   ├── terminal.js     # CRT terminal typewriter effect
│   ├── signin.js       # "Save my progress": the sign-in card and SAVE MY PROGRESS on the strip — OPEN TO EVERY VISITOR (`ACCOUNT_OPEN` true); set it to false to show it to testers only
│   ├── strip.js        # The line on the desk strip: NEW CONTENT IN 3 H / NEW: PINBOARD 2 · MORE IN 9 H (figures from `WaveSystem.getStrip()`)
│   └── source-crystal.js # The Source on Monitor C: WebGL shader lighting `source-stone.webp` (cut-out) with `source-glow.jpg` (blurred mask); `SourceCrystal.mount(slot, reading 0..1)`
└── assets/             # Images, video, audio (JPG for large photos, PNG for transparency)
```

## Key Concepts

### Wave System (waves.js) — v13, TIME-ONLY
- 5 waves, offsets from `LAUNCH_DATE`: +0 / +12 / +20 / +27 / +32 days (Wave 1 lasts 12 days — it was 14 until Dec 2026 —, Wave 2 lasts 8, Wave 3 7, Wave 4 5)
  (W1 "They are everywhere — and they have names" · W2 "Something is wrong" ·
  W3 "Converging on Taipei" · W4 "The Source is in Shilin" · W5 "The full picture")
- THE PERSONAL CLOCK (`clock()` / `paceFor()` in waves.js): the story has fixed days and every visitor starts on story day 0 at their first visit (`firstVisit`, kept in localStorage). A visitor who follows from launch gets one story day per real day; a late one catches up in half their delay, rounded up, 7 days at most, never faster than 3.5 story days per real day (so up to 10 days), and never gets ahead of the live story. Every content gate runs on the visitor's story day (`daysSinceLaunch()`), also the arrival of the live view on Monitor C; only the Source's figures stay shared and real. `WaveSystem.getClock()` gives `{ live, first, story, caughtUp, catchUp, speed }`
- Every content item carries `{ wave, releaseDay }` — releaseDay drips it in N days
  after its wave starts, so the desk keeps changing between waves
- `LAUNCH_DATE` is a placeholder future date until go-live: organic visitors see
  Wave 1 launch-day content only; preview any wave with the debug panel (D key)
- `GALLERY_DATE` (LAUNCH_DATE + 34d default = Wave 5 day 2) flips the Source Monitor from
  the relayed detector reading to the live view — set to the real opening date of the
  Source room. THE STORY HAS NO GALLERY: the Source is a third-floor room, the W5 map dot
  gives the address only (3F, No. 72, Wenlin Rd, Shilin), never a venue name
- localStorage (`kanaputz_observatory_state`) keeps ONLY cosmetic flags:
  uvLampFound / uvLampUsed / safeOpened (+ safeKey) / liveEntryShown, and `firstVisit`, which sets the personal clock (lost = the visitor starts again from day 0). Safe to lose (in-app browsers wipe it)
- Feature waves: safe + working dial from W1, real dossier from W3 (`safeDossier`;
  opened earlier the safe holds `SAFE_TEASER`), sourceMonitor W5, Shilin zoom W3, UV lamp object appears W3 (`uvLampObject`) — W1–2 use the desk art
  without the torch (`room-bg_no-lamp.webp`), W3+ `room-bg-lamp.webp`; bump `ROOM_V` in app.js and the `?v=` in
  index.html when replacing either
- Only the dossier is behind the safe (M.'s interview is part of it — there is no T-06); the safe gates content, never
  wave progression. THE COMBINATION IS DELIBERATELY NOT WRITTEN IN THIS REPO
  (it is public) — ask the user; never add it to code, comments or docs here
- Safe-code hint ladder: the code appears ONLY in the terminal anomalies in data.js — W3
  anomaly whose timestamp is the code (hard) → W4 day-3 anomaly with the code as location +
  UV "one number keeps coming back" (medium) → W5 UV note saying where to look, "the clock
  on the first corrupted report" (easy). Never on a post-it, in the journal or on a tape
- `WaveSystem.getVisibleContent(array)` filters by wave + releaseDay
- THE GLOW (`updateGlow()` in app.js): everything the visitor has not opened glows until they open it. The record is a list of uids in localStorage `kanaputz_opened` (`WaveSystem.isOpened / markOpened / forgetOpened`; `kanaputz:opened` fires on `document`), plus `source`, `safe-teaser`, `safe-dossier`. On the desk a zone sparkles only with `.has-unopened` (Space or a tap on the empty desk still shows all); pinboard items, map dots and tapes carry `.unopened` (pinboard: paper + pin pulse, never the item itself; off under the UV lamp). Opened = pinboard item enlarged, map dot clicked, tape started (play), notebook page shown (the notebook opens at the first unread page; `#journal-next` glows while unread pages lie further on), terminal opened, Source monitor opened once, the opened safe's content opened. Never glowing: the closed safe, the hidden UV lamp, the UV texts
- Every dated entry in data.js has a permanent `uid` taken from its number in the content map: `term-<#>`, `map-<ID>`, `page-<n>`, `pin-<#>`, `uv-<#>`, `tape-<nn>`. NEVER renumber a row of a content map and never reuse a number, also for a removed row: the uid is how the site will remember what a visitor has opened, in every language. A new entry takes the next free number
- CONTENT SOURCES OF TRUTH: `pinboard-content-map.xlsx`, `notepad-content-map.docx`,
  `map-dots.xlsx` in `D:/Dropbox/Kanaputz/viral marketing/observatory design/text assets
  for observatory/` — edit those and regenerate data.js blocks, don't hand-edit texts
- DESIGN GUIDELINE: `observatory_design_brief_v83.docx` (observatory design folder; use
  the highest version there) — Section 6 (the role of each object) and Section 7 (wave
  by wave, incl. "what must not appear yet") govern all content writing; the appendix
  lists what changed from the previous version
- THE BRIEF FOLLOWS EVERY DECISION: whenever the user decides to change something (content, an object's behaviour, the schedule, a wording rule), update the brief in the same turn, saved under the next version number with a line in its appendix. The site and the content files win when they disagree with the brief

### Interactive Elements (Clickable Zones)
All zones are positioned as percentage-based overlays on the room background image (`room-bg-lamp.webp`, 3840×2160).

| Zone ID | Element | Approx Position |
|---------|---------|-----------------|
| `#zone-safe` | Safe with combination dial | left:4%, top:26% |
| `#zone-terminal` | Left monitor (map/sightings → profiles-detail) | left:16%, top:34% |
| `#zone-profiles` | Center monitor (DOS terminal → terminal-detail) | left:36%, top:31% |
| `#zone-pinboard` | Cork pinboard on wall | left:54%, top:0% |
| `#zone-notepad` | Field notebook | left:35%, top:68% |
| `#zone-cassette` | Cassette tape player | left:77%, top:75% |
| `#zone-source` | Source monitor (wave 5+) | left:55%, top:46% |
| `.uv-lamp-hidden` | Hidden UV lamp (discovery) | left:71%, top:79% |

### Safe Mechanics (app.js)
- Dial: 100 ticks (0–99), 3.6° per tick, usable from Wave 1
- No combination in the code: the dossier ships encrypted (`SAFE_DOSSIER_ENC` in data.js,
  AES-GCM, key = PBKDF2-SHA256 of "N-N-N", 2,000,000 iterations). A successful decrypt
  is the check; the derived key is kept in localStorage so return visits can re-read it
- Editing the dossier: the manuscript is `safe-dossier-draft.docx` in "text assets for observatory"
  (outside the repo). `python tools/dossier-from-docx.py <draft.docx> <safe-dossier.json>` turns it
  into `{ title, sections: [{ title, style?, blocks }] }` (the tool's header lists which Word styles
  become what), then `node tools/encrypt-dossier.mjs <safe-dossier.json> <code>` rewrites the block
- Dossier view (`#dossier-detail`, opened by clicking the open safe): typed pages on the photo of a
  pile of paper on a busy desk (`dossier-desk.webp`, 2560×1440, 16:9, so it fills a PC screen; the text box is the top sheet at 887,131,
  826×1184 — change the percentages on `.dossier-sheet`, `.dossier-sheet::before` and `--dz-ar` if the photo changes; `dossier-desk-blur.webp` is its tiny darkened copy for windows wider than 16:9). Pages are cut in app.js by counting characters
  (`DOSSIER_FORMATS`: columns and rows per sheet), each section starts a new sheet, the front page
  is the contents list with page numbers. BACK / CONTENTS / NEXT, arrow keys and swipe turn pages.
  Typed in Special Elite (TT2020 and LTR NCND were compared and dropped)
- Flow: rotate dial → pull handle to confirm each digit → after the 3rd, "CHECKING…" →
  video animation → click to open the dossier view (before Wave 3: one typed page, the teaser)
- Uses `safeDoorClickable` flag pattern (not anonymous listeners) to prevent click handler persistence across resets
- `WaveSystem.isSafeOpened()` persists in localStorage; return visits show static opened-safe image
- Room background (`updateRoomBackground()`): W1–2 always `room-bg_no-lamp` (even with the safe
  opened); from W3 one of four torch renders — safe closed: `room-bg-lamp` / `room-bg_safe-closed_monitor`
  (W5, Source monitor on the desk); safe opened: `room-bg_safe-opened_no-monitor` (W3–4) /
  `room-bg_safe-opened_monitor` (W5). Each render ships twice: `<name>.webp` (3840 px) and `<name>-1920.webp`;
  the browser picks one through `srcset` + `sizes` (`ROOM_SIZES` in app.js, same value on the `<img>` in index.html): ordinary 1x screens take the 1920 file, touch screens the 3840 one because people pinch the small desk larger

### Cassette Player
- 5 tapes (dictaphone lineup; T-06 was removed Dec 2026, the interview moved into the dossier): T-01 Field Log 01 (W1), T-02 Field Log 02 (W1+4d),
  T-03 The Call — M.'s voice first heard (W2), T-04 Vectors (W3), T-05 The Site (W4 day 3)
- Assets `tape1.webp`–`tape5.webp` with label overlays `tapeN label.png`
- Tape text is composited onto the clean `cassette.png` base (in `assets/old assets/`) in the Quentin font
  (~140px wide at font size 45; on-cassette text at (155,50), label text at (49,22)
  in a 248×96 canvas)
- Tape stack on left, player on right with play/stop/rewind buttons

### Map (Left Monitor)
- LCD monitor with two views: global map and Shilin/Taipei zoom
- Monitor frame: `left monitor levelled_noMap.webp` (empty screen); the map is a
  separate `.map-overlay` layer swapped by wave in app.js —
  `Left Monitor_screenMap.webp` (W1–2) / `Left Monitor_screenMapwithButton.webp`
  (W3+, has baked-in Taipei button); overlay hidden in the Taipei detail view.
  All three share the same 2048×2048 canvas so they align via `contain`.
- Progressive sightings across waves (v12: W1=7, W2=12, W3=17, W4=20 global, dripped; 11 Shilin dots from W3). Positions/waves mastered in `map-dots.xlsx`

### UV Lamp
- Hidden clickable in desk scene; discovered by cursor change, no visual indicator
- Once found, UV toggle appears on pinboard
- Torch effect: single pinboard-level `uv-mask` with radial gradient, raised to z-index 1001 when items are zoomed
- Reveals hidden text on post-its and UV annotations on pinboard

### Source monitor (Monitor C, W5)
- The view is drawn on the photo of the third monitor (`3rdMonitor.webp`, a 2048 px square like the two other monitors: the wide view of 31 Dec 2026, which replaced the tighter one of 29 Dec; the 4096 px original is in the backup assets folder, with `3rdMonitor_screen.webp`, the screen alone, which the site does not need; a copy of the site's file is in `backup observatory assets/assets/current assets used/`). `.source-monitor` IS the photo's screen (at 18.433% / 27.148% of the square, 62.207% × 38.916%, ratio 1.5985), 860 px wide at most; the photo is laid around it (`.source-monitor::before`) and fades at its own edges. THE WHOLE FRAME OF THE MONITOR IS ALWAYS IN THE WINDOW AND CENTRED (the user asked for it on 29 Dec 2026; the frame runs from 13.0% to 86.7% across and 21.5% to 71.7% down): `--sq` on `#source-detail` sizes the photo so that the frame fits. On an iPhone held sideways the screen is therefore only about 411 × 257 px, and the `@media (max-height: 520px)` block tightens every margin of the Source screen: test any change to Monitor C at that size. If the photo changes, change the figures on `#source-detail`, `.source-monitor` and `.source-monitor::before`, and raise the `?v=` after `3rdMonitor.webp` in style.css and in `DETAIL_BGS`. A click beside the screen closes the view
- No scrolling: `.source-stage` = THE WORLD’S MOOD gauge (−100..+100, red below zero, blue above) · the Source canvas · SHARED CALM gauge; then the reading bar, status, one feed line and the one-minute button (`.source-calm`), with a large breathing sphere in the right corner (a glowing bluish ball that shrinks and expands with the breath, CSS only: `.calm-ring` / `.calm-circle`, as tall as the feed line and the button together: `--ring` on `.source-feed.has-calm`, 76px, 64px on phones), the seconds left inside it (then +1). While a minute runs, and for the 8 seconds of the confirmation, the button is hidden and BREATHE IN / OUT (then ONE MINUTE ADDED) stand in its place in large letters (`.calm-word`, 27 px, 21 px on phones; the row keeps the button's height): small words beside the button were not seen, on a phone least of all (the user, 1 Jan 2027). Nothing here changes height, so the Source never shrinks during a minute; the user asked for this. Values in `SOURCE_MONITOR` (`world`, `calm`, `calmMax`); before the room opens `pre.days` holds one `{ wave: 5, releaseDay, world, calm }` per day: `calm` is M.'s eleven minutes (journal page 14) and `world` only the fallback when the hub cannot be reached
- The reading is calculated, never typed: `sourceReading(world, calm)` in app.js. The world's mood sets the level, `80 × P^0.7` with P = (mood + 100) / 200 (−100 → 0%, −90 → 10%, −40 → 34%, 0 → 49%, +100 → 80%; changed on 29 Dec 2026 from `10 + 70 × P^0.7`, when the mood's scale was bent below −40 so that it nears −100 and never reaches it); shared calm adds points on top of it, `4 × ∛calm` (`CALM_POINTS`; 10 minutes add 9 points, 100 add 19, 600 add 34, 2,000 add 50), and the sum stops at 100%. So a neutral mood reaches 100% at about 2,000 minutes, a better mood always reads higher at the same calm, and calm alone cannot take a dark day to the top — the user's choice of 29 Dec 2026 (before, calm closed a share of the gap to 100%, `CALM_HALF`). Nothing is added for a visitor's own minutes (the per-visitor bonus point was removed on 27 Dec 2026): every visitor sees the same reading, and a finished minute is seen by the spark, the ONE MINUTE ADDED line and the shared count going up by 1. A finished minute also sends a wave of brightness up the Source (`SourceCrystal.spark(n)`: a bright band rising through the whole stone from base to tip, then the stone lights up for a moment — not a travelling point, the user rejected that): at once for the visitor's own minute, and when the hub's count is found higher than the last one seen (`sparksFor` in app.js, one wave per minute, three at most; the hub is asked once a minute while Monitor C is open). The shared count is real from the room opening (`isGalleryLive()`): Monitor C reads `GET /state` of the Source hub (`SOURCE_HUB` in app.js, a Cloudflare Worker with a D1 database on the user's account) and sends each finished minute with `POST /calm`; before the opening the screen shows the typed `pre.days` calm. The world's mood is the hub's real figure from the first day of the monitor (Wave 5 day 0). Opening day: `SOURCE_MONITOR.live.opening` adds 50 room minutes (250 weighted) to the real count for the first 24 hours after `GALLERY_DATE` (`openingMinutes()` in app.js, `WaveSystem.hoursSinceOpening()`), then they fade by half every 24 hours — the user's choice, so that the Source is brighter on the day the last photo is pinned (the photo is labelled "The Source" only; it carries no sentence); it is added on the site only, not in the hub. The hub applies the agreed rules: one count shared by all visitors, minutes losing half their weight every 24 h, a minute in the room weighing five remote minutes (room device, `ROOM_KEY`). Its `world` field is fed by the world's-mood calculator (`POST /world`, `ADMIN_KEY`): a job outside this repo that recalculates the mood every half hour from the news (running since 27 Dec 2026; since 28 Dec 2026 the hub's own timer, a Cloudflare Cron Trigger at :14 and :44, starts that job, because GitHub ran its scheduled jobs only every four to seven hours); the typed `live.world` is only the fallback when the hub has no figure. The last hub answer is kept in localStorage (`kanaputz_source_hub`) as the fallback. The hub's code is NOT in this repo (`observatory design/source-hub/`, outside the site), and its two keys are never written here

### Terminal (Center Monitor)
- CRT scanline/grainy effects via CSS
- Background: `Mid_Monitor_v01.webp` (square 2048×2048; `.crt-green` is ratio-locked
  and `.crt-green .crt-bezel` padding maps the text onto the screen area)
- Typewriter effect via `terminal.js`

## Languages and the entry page
- Three languages: English, Traditional Chinese (`zh-TW`), Simplified Chinese (`zh-CN`). THE CHINESE VERSIONS ARE BEING BUILT (since 30 Dec 2026). English is the site as written (data.js, index.html, the programs). For a Chinese choice index.html loads `js/text.<code>.js` (one table identifier → text) and `js/i18n.js` puts those texts into the data of data.js by `uid` (`term-<#>`, `map-<ID>.city/.place/.text`, `page-<n>.date/.text/.margin`, `pin-<#>` or `pin-<#>.m` for M., `uv-<#>`, `sys.<terminal line>`, `safe.teaser.*`, `source.*`), into the page's labels (`PAGE_TEXTS`) and gives the programs `tr(identifier, english)` and `KanaputzText.table(prefix, englishTable)` (strip.js, signin.js). A change of language reloads the page. NEVER EDIT `js/text.zh-*.js` BY HAND: they are made by `python tools/translation-to-js.py <check file>` from the translation check file (`observatory design/translation/kanaputz_translation_check_vN.docx`: number, identifier, English, Chinese; the checker's remarks are bold red and left out); Simplified is converted from Traditional (OpenCC `tw2sp`, mainland quotation marks). The tool refuses a file whose placeholders (`{n}`, `{email}`…) or markers (`[u]`, `[black]`, `[later]`, `%%`) differ from the English. The English source of the translation is made by `translation_source.py` (kept with the translation folder's files; 441 texts, only what a visitor sees). A NEW VISIBLE TEXT NEEDS AN IDENTIFIER AND A ROW IN THE TRANSLATION FILE, or it stays English in the Chinese versions. Text inside pictures stays English (camera prints, tape labels, the TAIPEI button). Until the Chinese reader's check is back the site shows DeepL's draft. CHINESE HANDWRITING (user's choice of 1 Jan 2027): the researcher = Yozai in both versions; M. = ChenYuluoyan Thin in Traditional, Long Cang in Simplified (ChenYuluoyan has no Simplified characters). The site ships four cut-down files in `assets/fonts/` (`zh-hand-tw`, `zh-hand-cn`, `zh-m-tw`, `zh-m-cn`, .woff2, only the characters the texts use), declared at the top of style.css as `KanaputzHandTC/SC` and `KanaputzMTC/SC` and placed behind the English handwriting fonts (`--font-handwriting`, `--font-m-zh`), so Latin words stay in Festigan / Catlove. CHINESE SCREEN AND TYPED FONTS (user's choice of 1 Jan 2027): the screens (`--font-terminal`: terminal, map, Monitor C, safe plate) = Fusion Pixel 12 behind VT323, drawn at 84% (`size-adjust`) to match it; the typed pages (`--font-typewriter`: safe pages, dossier, Source feed line) = Zhuque Fangsong behind Special Elite; files `zh-screen-tw/cn.woff2`, `zh-typed-tw/cn.woff2`, families `KanaputzScreenTC/SC`, `KanaputzTypedTC/SC`; the typed font also holds the dossier's characters, taken from the check file (second argument of the tool); `ZH_TYPED` in app.js is the family the dossier's page cutting measures with. The strip and the sign-in card (`--font-mono`) keep the device's font. RUN `python -I -X utf8 tools/chinese-fonts.py "<backup assets>/chinese fonts" "<check file>"` AFTER EVERY CHANGE TO `js/text.zh-*.js` and bump the `?v=` of the eight files in style.css, or a new character is drawn in the device's own font; the source fonts are in `Kanaputz/backup observatory assets/assets/chinese fonts/`, their licence note in `assets/fonts/OFL-chinese-fonts.txt`. THE DOSSIER IN CHINESE (built 1 Jan 2027): `python -X utf8 tools/dossier-chinese.py <safe-dossier.json> <check file>` writes `safe-dossier.zh-TW.json` and `safe-dossier.zh-CN.json` next to the English file (outside the repo; it refuses a check file whose English is not the dossier's), and `node tools/encrypt-dossier.mjs <safe-dossier.json> <code>` then encrypts the three: the Chinese ones into the block `SAFE_DOSSIER_ZH` of data.js, with the same key as `SAFE_DOSSIER_ENC` (same combination and salt, own iv), so a safe opened once reads every language. app.js decrypts the English one as the check, then the site's language if it has a block, else English stays. An empty `SAFE_DOSSIER_ZH` = the user has not run the command yet. On typed pages the Chinese dashes, ellipses and quotation marks come from the Chinese font (`KanaputzTypedMarksTC/SC`, the same file with a `unicode-range`, placed before Special Elite). NOT DONE YET: the fitting of the remaining layouts (the notebook is done: the Chinese handwriting is drawn at 90% with `size-adjust` and the notebook's Chinese text is raised 0.13em, so the characters stand on the ruled lines). THE MAILS IN CHINESE (built 1 Jan 2027, in the account service): the sign-in mail is written in the language of the site that asked (`lang` in `POST /signin`), reminders and the stop/delete pages in the account's language, which follows the site (`lang` in `POST /sync`, and at each confirmed sign-in). The service's English texts are its table `MAIL_EN`; the Chinese ones are put into it by `python mail-texts.py <check file>` in the service's folder (rows `mail.*`, `mailpage.*`), never by hand; checks: `node --no-warnings lang.mjs` in its `test/`. Postmark's own unsubscribe page stays English. Typed pages (`wrapTyped` in app.js) count a Chinese character as two columns and never start a line with closing punctuation
- `js/lang.js` (loaded first): order of preference is `?lang=` in the address, then the stored choice (`kanaputz_lang`), then the browser's language. Any element with `data-lang-opt="<code>"` is a language button; `kanaputz:lang` fires on `document` when the choice changes
- The menu on the desk is `.desk-strip` at the foot of the desk picture (inside `.room-scene`, below the detail views): `EN · 繁 · 简`. The strip is outside the story. Left of the menu, `#strip-line` (js/strip.js) says when the next content comes, as a countdown by the visitor's own clock (minutes below an hour, hours up to 48, days beyond), and what arrived since the last visit and is not opened yet (`lastDay` in localStorage; a list of objects, or "N ENTRIES" when the list would be longer than 34 characters). No line before launch, in the wave/day preview of the debug panel, or once everything is released. The line lets clicks through (`pointer-events: none`). SAVE MY PROGRESS (`#strip-save`, js/signin.js) stands between the line and the menu and opens the sign-in card: email, one news box, a privacy note, SAVE MY PROGRESS / Not now, with a stronger sentence in the TikTok, Instagram and Facebook browsers. The card opens by itself twice at most (third desk object closed on a first visit — `kanaputz:closed` from app.js, the pinboard counts as one; first return visit), state in localStorage `kanaputz_signin`. THE CARD IS OPEN TO EVERYONE (user's decision of 29 Dec 2026: no audience before launch, nothing to hide). `ACCOUNT_OPEN = false` in signin.js would hide it again: visitors then see neither card nor button and nothing is sent for them; a tester's browser (debug mode opened once in it, or arrived through a sign-in mail's link; localStorage `kanaputz_signin_test`) gets the real thing, mails included. In debug mode and the panel's SIGN-IN CARD button opens the card (Shift: TikTok wording). While the button shows, the line shortens its list at 20 characters. THE BUTTON AND THE CARD SAY `SIGN IN` (user's decision of 30 Dec 2026; "SAVE MY PROGRESS" in older notes means this button): one card for a new and a returning visitor, which never says which the address is before the link or code is used; after it, "You are signed up" or "Welcome back" with the address, and the mail's subject and first line differ the same way (the mail reaches the owner only). THE STRIP SHOWS WHO IS SIGNED IN (user's decision of 30 Dec 2026): the same button reads `SIGNED IN` on a signed-in browser and opens the account card: the address, OK, Sign out. THE ADDRESS IS NEVER ON THE DESK, only in that card (user's decision of 30 Dec 2026); it is kept in `kanaputz_signin.email`, given by the service in `/confirm` and `/sync`. SIGN OUT IS FOR SHARED DEVICES: it sends the last openings, leaves the account (`POST /signout`) and clears the browser (`WaveSystem.forgetVisitor`: opened, first visit, safe, lamp); the progress stays on the account. The Check-your-mail card tells the visitor to look in the spam folder. THE MAIL'S LINK IS USED AT ONCE ONLY IN A BROWSER THAT KNOWS THE VISITOR (31 Dec 2026): one that asked for a sign-in mail in the last 30 minutes (`mem.pending`) or that is or was signed in (`mem.device` / `mem.email`, a reminder's link). Any other browser arriving with `?signin=` gets the card "Finish signing in" with one SIGN IN button, and only that press calls `/confirm`. Never confirm on page load for an unknown browser: a company's mail filter opens every link of a mail, scripts included, and spent the key before the reader saw the mail. The user refused a button for everybody (two clicks). The key leaves the address bar and waits in sessionStorage (`kanaputz_signin_key`)
- THE ACCOUNT SERVICE (online since 29 Dec 2026 at `https://kanaputz-accounts.kanaputz.workers.dev`, open to every visitor): a Cloudflare Worker with its own D1 database, separate from the Source hub. Its code is NOT in this repo (`observatory design/account-service/`: `accounts-worker.js`, `schema.sql`, `test/`, and the deployment guide) and its keys are never written here; the user creates them and deploys. signin.js speaks to it: `POST /signin` (address, first visit, opened uids, news box → a mail with a link and a six-digit code, 30 minutes, once), `POST /confirm` (`{ token }` from `?signin=` in the address, or `{ request, code }`; the code of any of the three newest open requests of the same address is accepted, so a newer mail's code works in a card that holds an older request; `code used` when the mail's link was already opened → a device key kept in `kanaputz_signin.device`), `POST /sync` with the device key (new openings when a view is closed → the account's progress), `POST /signout`. `WaveSystem.adoptProgress(firstVisit, opened)` takes the answer: the earliest first visit wins, the lists are merged. An account exists only once the link or code is used. The safe and the UV lamp stay per device. REMINDER MAILS (built 31 Dec 2026, off until the service's setting `REMINDERS` is `on`): the service's hourly timer mails a signed-in visitor who has been away 2 days while 10 new entries reached them, again 4 and 7 days later, then one last mail when the whole story has reached them; the count comes from `release-schedule.json` at the site's root (entries per story day and per place, numbers only; the mail names the places that really received something), which the service fetches. RUN `node tools/release-schedule.mjs` AFTER EVERY CHANGE TO data.js OR TO THE WAVE DAYS and commit the file, or the mails count wrongly. The service repeats the personal clock of waves.js (`MAX_CATCHUP`, `MAX_SPEED`): change both together. THE MAILS' VOICE (user's decision of 31 Dec 2026): written and signed by The Kanaputz Observatory, never the researcher; a mail says "observations" and "the Observatory", never "entries", "the desk" or "the card". THE DAILY CEILING ON REMINDERS (built 30 Dec 2026): 2,000 reminders a day at first (setting `REMINDER_CEILING` changes it), then 1.5 times the busiest of the last 14 UTC days; a day's reminders are spread over at least 8 hourly runs, 1,500 a run at most; what does not fit waits, longest away first; sign-in mails and the panel's SEND NOW are never held back; the panel's CHECK shows DAILY CEILING. It replaced a fixed 100 an hour. The service's database writes for a run are batched (D1 allows 1,000 queries per run; a batch counts as one). Checks: `node --no-warnings reminders.mjs` in the service's `test/`. THE ROBOT CHECK (built 31 Dec 2026): every `POST /signin` carries a Cloudflare Turnstile token (`turnstile` in the body; `TURNSTILE_KEY` in signin.js is the widget's public key, '' switches the check off on the site), which the service verifies once its secret `TURNSTILE_SECRET` is set; refused = `robot check` (403). The widget sits in `.signin-robot` on the card, invisible unless Cloudflare wants a tick. In an automated browser (the preview pane) the check never passes: test the card's send step with `NO_ROBOT_CHECK=1 node test/serve.mjs` and `TURNSTILE_KEY = ''`, for the test only. THE FAN RECORDS (built 31 Dec 2026): the service keeps one record per account in the Airtable base "Kanaputz fans" (table Fans, which it creates and completes itself; settings `AIRTABLE_TOKEN`, `AIRTABLE_BASE`): identity, origin, news, game progress, Finished = safe and dossier opened. A new fan is sent at sign-up, a visited fan's record once a day at most, a deleted account's record is removed; Category, VIP and Notes are the user's and never written. The service's database stays the reference; Airtable is never read back. The test panel's CHECK also sends the signed-in account's record and says how Airtable answered. Checks: `node --no-warnings crm.mjs` in the service's `test/`. THE NEWS LIST (built 31 Dec 2026, off until the service's settings `BREVO_KEY` and `BREVO_LIST` are set): a visitor who ticked the news box is a contact of one list of the Kanaputz account in Brevo, where the user writes the news; a visitor who did not tick is never in Brevo. The service adds the contact at sign-up (or when a known fan ticks at a later sign-in), marks it FINISHED, deletes it with the account, and creates the contact attributes and Brevo's webhook itself. Unsubscribing is Brevo's: Brevo calls `POST /brevo?k=…`, the account's `news` goes to 0 and Airtable shows News stopped; ticking the box again at a new sign-in subscribes again. The test panel's CHECK says where the account stands (NEWS LIST). Checks: `node --no-warnings news.mjs` in the service's `test/`. POSTMARK'S NOTICES (built 31 Dec 2026): the reminders' stop link is Postmark's own unsubscribe page; Postmark tells the service of every stop and every re-subscription on the reminders' stream (`POST /postmark?k=…`, a webhook the service creates itself while `REMINDERS` is on), and the account's `stopped` and its Airtable record follow. The test panel's CHECK says POSTMARK NOTICES: in place, or Postmark's refusal. Checks: `node --no-warnings postmark.mjs`. To try the card locally: `node test/serve.mjs` in that folder, and `ACCOUNT_API = 'http://localhost:8787'` for the test only
- THE MOVE TO kanaputz.com IS MADE TWO TO FOUR WEEKS BEFORE THE SITE'S LAUNCH, NOT EARLIER (user's decision of 30 Dec 2026: the campaign starts months before the site, and the name is easy to guess). `landing/index.html` is the entry page of kanaputz.com (the three languages and ENTER THE OBSERVATORY; the Discord line stays hidden until `DISCORD` is set in that file; its Chinese texts are not written in it: it fetches `js/text.<code>.js` of the Observatory and reads `landing.enter`, `landing.discord.1/.2`, with `TEXT_V` = that file's `?v=`). It is built in this repository to be judged; it moves to the site served at kanaputz.com itself, where `OBSERVATORY` becomes `/observatory/`. The Adopt path is added to it when the shop opens
- THE SENDER: mails and the privacy note name the company by its registered Chinese name, 以太藝術有限公司, with its registered address in Zhongshan District (full details in the design brief). NEVER its English name and never a Shilin address in anything a visitor can read, in this repo's texts included: the English name leads to where the Source is, which the story reveals in Wave 5 only. Contact address for privacy requests: hello@kanaputz.com (exists since 29 Dec 2026: an alias in the user's Zoho Mail, display name Kanaputz; SPF, DKIM and DMARC pass. The domain's DMARC is set to reject, so Postmark's two DNS records must be in place before the account service sends a mail); every mail will carry an unsubscribe link and a "delete my progress and my address" link. The note does not call Kanaputz an art project
- Design documents (outside the repo, in "observatory design"): `kanaputz_remaining_work_v5.docx` (what is left to build, in order; also the gallery's move and the costs) and, in `account-service/`, `account_service_deployment_v7.docx`. The design-phase documents (`kanaputz_building_sequence_v4`, `observatory_late_joiners_proposal_v11`, `technical_setup_observatory_and_gallery_v10`) are in `archive/` since 30 Dec 2026: built or replaced, no longer updated

## Phones (landscape only; portrait shows the rotate prompt)
- An iPhone in Safari gives about 734 × 340 CSS px at 3x. Test every layout change at that size with touch emulation
- Nothing drawn on a picture may have a fixed pixel size: size it on its picture (`cqw` of a container, or the same `min(vw, vh)` expression as the picture) with the desktop value as the cap — safe plate and digits, pins, terminal text are done this way
- Never enlarge anything with `transform: scale()` above 1: every iPhone/iPad browser (Safari and Chrome share Apple's engine) stretches the small drawing and it comes out blurred. Lay it out at its real size instead — an opened pinboard item multiplies its sizes by `--z` (4 for post-its; pictures become 48cqw wide)
- Notebook: touch devices and windows up to 768 px get ONE-PAGE MODE (`.single-page` on `.notebook-outer`, `.one-page` on `#notepad-detail`): the right-hand page of the picture across the full width, scrolled vertically, with the two-page layout's own proportions (so a page that fits there fits here)
- `@media (max-height: 520px)` holds the phone-only adjustments (safe nearly full height, tapes in two columns)
- THE DESK IS TRIMMED ON A PHONE HELD SIDEWAYS (user's decision of 31 Dec 2026; `@media (max-height: 520px) and (orientation: landscape)` after `.desk-strip` in style.css): `.room-scene` is drawn up to 1/0.86 larger, never wider than the screen, cutting at most 9% of the picture at the top and 5% at the bottom (`--h`, `--over`), and the strip is raised by the part cut at the bottom, plus 14px or the phone's bottom safe area if larger (`env(safe-area-inset-bottom)`): the iPhone draws its home bar, a white line, over the page's last pixels, and it hid the strip's text (31 Dec 2026). Nothing clickable may sit in the top 9% or the bottom 5% of the desk picture (the tape player ends at 92%)
- SCREEN HEIGHT IS `dvh`, NEVER `vh` ALONE: on a phone `100vh` includes the part hidden behind the browser's tab bar or address bar (Safari, Chrome), which cut off the foot of the desk with the strip (found 31 Dec 2026). Every declaration that uses `vh` is followed by the same line in `dvh` (the `vh` line stays as the fallback for old browsers); a custom property goes in `@supports (height: 100dvh)` instead
- `touch-action: manipulation` on body: quick taps never zoom the page, pinching still does

## Debug Mode
- **Toggle:** Press `D` key; on a phone or tablet, tap three times quickly on an empty part of the desk picture (not on an object)
- **Adds `.debug` class** to `#room` and `#detail-overlay`
- **Shows:** Red dashed outlines on all zones, purple outline on UV lamp, wave control panel
- **Cursor position indicator:** Fixed green bar at top center showing `X% / Y%` relative to nearest positioned container — useful for positioning zones after asset changes
- **The panel has three parts** (rebuilt 29 Dec 2026 at the user's request: the old one, with JOIN DAY, REHEARSE, CLOCK, RESET and UNOPEN, was too hard to follow). OPEN SAFE / CLOSE SAFE in part 3 toggles the safe (first open asks for the combination — there is no bypass)
- **1 · TEST AS A VISITOR (real):** JOINED ON DAY ◀ ▶ = the story day of the first visit (Shift: 5); TIME SINCE ◀ ▶ = the clock moved 6 hours forward or back (Shift: 1 day); REAL DATE ends the test. This is THE TEST CLOCK (`setTestClock` / `getTestClock` in waves.js): the launch date (localStorage `kanaputz_rehearsal`, ms; `LAUNCH_DATE` is a `let`) and `firstVisit` are moved into the past, so the real clock, the strip's countdown, the glow and the account service all run — nothing is simulated. A signed-in browser tells its account (`setClock` in `POST /sync`, marked by `kanaputz_rehearsal_dirty` until told) and every other browser of the account takes the account's clock at sign-in and at each sync (`adoptTestClock`). `?rehearse=<ms>` / `?rehearse=off` in the address set and end it without an account. The line below the buttons says the story day reached, the catch-up and when the next content comes. REMINDER MAIL below it: CHECK writes what the account service sees for the signed-in account (`POST /reminder`: reminders on or off, days since the last visit, new observations, what is due and why not), SEND NOW has the due mail sent at once (test clock only). Neither is a visit; LOADING THE SITE SIGNED IN AND CLOSING AN OBJECT ARE VISITS (`/sync`), and moving TIME SINCE forward moves the account's last visit back by the same time
- **2 · LOOK AT ONE DAY (content check):** wave 1–5 buttons, then ◀ / ▶ (or the [ and ] keys) for one day of that wave; ALL shows the whole wave; END LOOK returns to the visit of part 1. Works with a detail view open (the view repaints), except the terminal, which needs reopening. What is opened while looking goes to a temporary list (`lookOpened`) that is dropped when the look ends: never saved, never sent to the account. The panel lists what lands on that day and the next drop day
- **SOURCE slider:** forces the Source reading on Monitor C (0–100, instant); AUTO releases it; SPARK sends one wave of brightness up the Source. Light colour follows the reading: 0–20 ember red, 20–40 amber, 40–60 blue, 60–80 violet, 80+ white
- **START OVER** (part 3): after a confirmation, this browser forgets everything (every `kanaputz_*` key except the language) and the account it is signed in with is deleted on the server (`POST /erase`). A browser that is not signed in deletes nothing on the server
- **Spacebar:** Hold to reveal all hotspot sparkles

## Asset Conventions
- **Large background images:** WebP quality 84 (`method=6`), about half the weight of a JPG at quality 90 with no visible difference. Source TIF/PNG/JPG files are kept outside the repo (`Kanaputz/backup observatory assets/assets/`).
- **Loading order (app.js, `setupStagedLoading`):** the desk picture loads first and alone; only then are the view backgrounds and the pictures on them fetched, one view at a time (`VIEW_ORDER`). Pictures created while the desk is loading park their address in `data-src` (`setHeldSrc` / `heldSrc`), so always use those helpers for new `<img>` in a detail view. Each view stays hidden until its background is loaded and decoded (`DETAIL_BGS` + `.bg-ready`): add new view backgrounds to `DETAIL_BGS`. No `<link rel="preload">` for view backgrounds — they would compete with the desk picture.
- **Pinboard items and other pictures:** WebP `method=6`, quality 78 for post-it papers (pure texture) and 80 for sketches, photos, prints and the map screens — post-its ~1000px wide (they are drawn at most ~1000 device px when enlarged), sketches/polaroids max 1600px. The rotary dial is 768px (drawn at most ~525px). Re-encode from the original PNG when it exists (backup assets folder), never from an already lossy file twice. Small UI elements (tape labels, buttons) may stay PNG.
- **Never ship multi-MB PNGs:** anything over ~1MB should be resized/converted before commit (this caused the 2025-09 slow-pinboard bug).
- **Pinboard background:** `pinboard-bg.webp`, a real `<img class="pinboard-bg-img" decoding="sync">` in index.html whose address is set from `DETAIL_BGS` in app.js (not a CSS background: a browser may draw text before a big CSS background it has already downloaded). Each pinboard item is hidden until its own picture has arrived (`holdUntilPictured`, class `.paper-wait`), so the order on screen is board, paper, text
- **Handwriting fonts (design brief 5.3/5.4):** researcher = Festigan everywhere
  (journal, post-its); M. = Catlove, pinboard post-its ONLY
  (never the journal), on her own letter paper: three small pale sheets folded once, `m-note-1/2/3.webp` (about 720 px wide, cut out of the user's pictures `magnific_single-small-sheet…png` in the backup assets folder; her notes come by mail, so they are not post-its), shared among her five notes so that neighbours differ; her notes are a little narrower than his post-its (`--pw: 8.6cqw` on `.postit-m`);
  tape labels = Quentin (baked into the tape images; not shipped). Only Festigan
  and Catlove live in `assets/fonts/` — Quentin and the other trial fonts are kept
  in `Kanaputz/backup observatory assets/assets/fonts not used on site/`
- **Video:** MP4 (safe-opening.mp4)
- **Cache busting:** Increment `?v=N` on CSS link in index.html when making style changes

## Common Tasks

### Updating room background
1. Place new TIF/PNG in `assets/`
2. Convert to both sizes: `python -c "from PIL import Image; im = Image.open('assets/NewFile.tif').convert('RGB'); im.save('assets/room-bg-lamp.webp', 'WEBP', quality=84, method=6); im.resize((1920,1080), Image.LANCZOS).save('assets/room-bg-lamp-1920.webp', 'WEBP', quality=84, method=6)"`, then bump `ROOM_V` in app.js and the `?v=` in index.html
3. Use debug mode cursor overlay to get new zone coordinates
4. Update zone positions in `css/style.css` (search for `#zone-`)

### Adjusting zone positions
Zones use `left`, `top`, `width`, `height` as percentages of the room background. User provides top-left and bottom-right corners; convert:
- `left` = top-left X
- `top` = top-left Y
- `width` = bottom-right X − top-left X
- `height` = bottom-right Y − top-left Y

### Git workflow
```bash
cd "D:/Dropbox/Kanaputz/observatory-v2"
git add <files>
git commit -m "message"
git push   # auto-deploys to GitHub Pages
```

## Open Items (as of 2026-12-24)
- Waves 4–5 were redesigned (Dec 2026): W4 = the four recover in Shilin, M. brings the
  detector, the Source room is found on day 3, the crystal itself is fading; W5 = Monitor C
  relays the detector, with a drawing whose brightness follows the reading
- WORDING: never "the crystal" in any story text or screen label — always "the Source". One intended exception: journal page 12 describes it once ("a single clear crystal, taller than I am")
- Map dots fade by age in days (`WaveSystem.getItemAgeDays`): 2+ days fading, 4+ old, 7+ older
- "Lightworkers" and the full explanation (the crystal absorbs every energy on Earth) belong
  in the dossier only — the desk says it lightly
- Still to produce: sketches of the detector and of the Source room (W4), final photo of people
  sitting with the crystal (W5 day 2), colour polaroids (Venice Beach, Chicago, Istanbul,
  Fukuoka, Taipei), red string overlay (W2+), tape audio recordings

## Important Notes
- Claude Code launches from `D:/Dropbox/Baldone website (new design)/` but this project is at `D:/Dropbox/Kanaputz/observatory-v2/` — always use absolute paths.
- The `{ once: true }` pattern on event listeners causes bugs when elements are reused across resets. Use flag variables (e.g., `safeDoorClickable`) with a single persistent listener instead.
- Handle clicks inside the safe door bubble up — always use `e.stopPropagation()` on the handle click handler.
