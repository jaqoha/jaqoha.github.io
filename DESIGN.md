# DESIGN.md: Jaqoha portfolio

Portfolio of Jokūbas Vaitkevičius, video editor and graphic designer.
Brief: dark and cinematic, bold but fast effects, video work first, works on phone and desktop.
References: Griflan Labs (3D wall, fluid hover), AUGE (block wipe, cursor label), Tom de Koning (big serif name, dark).

Idea: the site behaves like an edit. Black like a video frame,
white like subtitles, red like REC: the accent that marks what matters.

## Color

| Token | Value | Role |
|---|---|---|
| `--black` | `#0B0A09` | Page background. Warm near-black (the reference sites never use pure black); also the label colour on red buttons (6.6:1). |
| `--raised` | `#161413` | Placeholder media, modal surfaces. |
| `--line` | `#262626` | Dividers and outlines. |
| `--white` | `#EDEAE4` | Text, primary button fill, focus ring. Warm subtitle white. |
| `--mute` | `#8C8882` | Secondary text and captions (6.0:1 on the background). |
| `--rec` | `#8A3DFF` | The accent: the cut wipe, the name's liquid hover fill, primary buttons, the cursor dot, and red italic accent words (hero line, "r" in Work, "hit", "sold out" in the bio, name letters on hover). | Surf Inn yellow since 14 Dec 2026, taken from the Surf Inn posters and logo (before: azure #2F8CFF, first red #FF3B30). The variable keeps its old name.

No gradients as decoration. The only gradient is the dark fade that keeps text readable over video.

## Typography

One family: **Inter** (free, Google Fonts), variable weights 400 to 900 plus italic 800/900.

- Display (`.disp`): Inter Black 900, letter-spacing -0.06em, line height 0.92. Squeezed tight like a title card. Used for the name, the logo, section titles and the cut wipe.
- Lead and bio: Inter 800, letter-spacing -0.04em. Clean, no grain.
- Text: Inter 400/500 at normal spacing.
- Accent words (`.red`): yellow Inter Black italic (class still called `.red`). Once per section at most.

**Grain** (the Photoshop Dissolve + Gaussian blur look) is a live SVG filter, so text stays real and sharp at any size:
- `.grain` (`#grain-lg`): the name only. Displacement 7, blur 0.7.
- `.grain-md` (`#grain-md`): section titles and the cut wipe title. Displacement 4, blur 0.5.
- Never on text under about 48px: small text stays clean.

| Token | Size / line height | Use |
|---|---|---|
| `--t-name` | clamp(72px, 14.5vw, 300px) / 0.9, 21vw on phones | The name |
| `--t-title` | clamp(64px, 12vw, 180px) / 0.92 | Section titles |
| `--t-bio` | clamp(30px, 4.4vw, 64px) / 1.08 | Bio |
| `--t-lead` | clamp(24px, 3vw, 40px) / 1.05 | Hero line, modal title |
| `--t-body` | 16px / 1.55 | Body |
| `--t-small` | 14px / 1.45 | Captions, nav |
| `--t-micro` | 12px / 1.4 | Cursor label, tiny tags |

## Spacing

8px base: 4, 8, 16, 24, 32, 48, 64, 96, 160.
Page side padding: max(4vw, 16px). Content width: 1400px. Section spacing: clamp(80px, 14vh, 160px).

## Shape and depth

- Media frames: 6px radius (a video frame, barely rounded).
- Buttons and filters: 999px (pill).
- One shadow, only on lifted media: `0 40px 70px -25px rgb(0 0 0 / .8)`.

## Components

- **Primary button**: yellow fill, near-black text. On hover the text stays black (yellow on the cream fill can't be read). Hover (Griflan liquid): white liquid starts leaking in from the edge as the cursor approaches, pours in behind the cursor, throws off streaks that keep their momentum and drip down, then fills the button. On leave it drains toward the exit. Where the liquid covers the text, the text turns red (a masked white copy of the button sits on top). No movement of the button itself.
- **Secondary button**: white outline, white text. Hover: the same white liquid, with black text inside it.
- **Filter**: secondary button; the selected one is filled white.
- **Focus**: 2px white ring, 3px offset, on every control.
- **Cursor** (mouse only): a small yellow dot. Over a video or design card a round glass bubble (iOS-style frosted glass: backdrop blur 8px, saturate 180%, soft top highlight, no outline) fades and grows in around it, trailing slightly, with "Watch" or "View" in white; the dot hides inside it. Hidden over buttons and links.
- **Work card**: media frame, title and category under it. On hover the card lifts 6px, swings left and right with the cursor (rotateY, with inertia) and the image zooms to 1.05 inside the frame. Left-right only: an up-down tilt pushes the image out of its frame. No format tags.
- **Name hover** (Griflan liquid): letters never move. Starts only when the cursor is on the letters themselves. The liquid engine reveals a copy of the name in the site red (`--rec`), solid, crisp edges, no glow. It pours in, streaks and drips, and drains out on leave.
- **Hero layout**: the name sits bottom-left and spans about 62% of the width on desktop (full width on phones). No viewfinder, no divider line.
- **Open (now: Water Zoom, `const CUT='zoom'`)**: replicates the AUGE press (studied frame by frame from the user's recording): the picture swells out from where you pressed like jelly, its edges bend in one long wave (one crest, never many small rings), it springs back once and settles in about 0.95 s. No light on the crests. The swell reaches about 300 px around the press (28% of the screen on phones) and nearby cards bend a little with it. How: the visible cards are drawn into one full-screen WebGL canvas (z 49, under the nav and the player) and the real cards are hidden until it settles; the canvas moves with any scroll so cards never double up; only one runs at a time. Card pictures are preloaded as card-sized copies after page load. At 0.24 s the player starts to open: it grows from the card with `cubic-bezier(.45,0,.15,1)` over 0.7 s while fading in (0.44 s), and the page fades to black (0.74 s). No red, no blob. Close: the player glides back into its card (0.64 s), the page fades in, and the card simply lands in its place (no ripple on close, the user's choice). Tiles on the 3D wall get a soft CSS squish instead. Never linear easing. Pictures from other sites (the YouTube thumbnail of "How is Lithuania so happy?") are loaded with CORS; one that can't be used is simply left out (that card gets a small squish) and never blocks the effect for the rest. Lesson: one picture without CORS locks the whole WebGL canvas, and the sandbox couldn't load YouTube pictures, so tests missed it; test with a stand-in picture from another origin.
- **AUGE cut (not wanted, kept as code, `CUT='auge'`)**: built by mistake from the AUGE recording; the user only wanted the water press. on click the page dims (black at 28%) and the clicked picture glides from its card to the upper centre (about 15% of the width), slow-fast-slow `cubic-bezier(.76,0,.24,1)` over 0.76 s. At 0.23 s a solid red (`--rec`) panel rises from the bottom with an arched top edge that flattens as it covers the screen (0.76 s); the picture stays on top. The title appears under the picture in capitals, letters flickering through random ones and between Inter Black and Instrument Serif italic until each settles (0.62 s); some letters stay serif. A small counter at the bottom counts to 100. The player is built behind the panel (so no sound or loading under it), then the picture squashes to a line, the title slides up out of view, and the panel lifts away upward with a curved bottom edge (0.82 s). Closing: the panel rises over the player, the player goes, and the panel lifts away the same way. The cursor's Watch label hides at the click.
- **Red Cut (backup, the user's name for it)**: a red block wipes up over the screen with the project title, then reveals the player. Closing mirrors it: the red block drops in from the top (no title), the player goes away behind it, and it falls off the bottom. If the user says "Red Cut", switch back with `const CUT='red-cut'`; the code is kept.
- **Work wall**: tilted 3D floor of work tiles that follows the mouse. Decorative, hidden from screen readers and the keyboard (the grid below holds the same work).

## Hover engine

- The name on desktop is drawn by the fluid canvas itself ("solid" mode): white letters, red where the liquid is, both from one text shape, with the grain done in the same shader. The HTML letters stay in place but transparent (layout, hit-testing, screen readers). Never draw the red as a separate layer over HTML letters: the two can drift apart by a few pixels on real GPUs.
- Desktop (mouse) with WebGL2: `fluid.js`, a small stable-fluids simulation (velocity, curl, pressure) per element. Ink poured at the cursor is advected by the fluid; a canvas over the element shows the element's fill copy (red name, or white button with its label) wherever the ink is, with a crisp threshold edge. It runs only while hovering and stops about 2.5s after the cursor leaves.
- Desktop without WebGL2: the lighter CSS-mask liquid in `index.html` (`Liquid`).
- Phones and touch screens: neither is loaded. `fluid.js` is only requested when the device has a fine pointer and reduced motion is off.

## Bio reveal

A light sweeps through the bio at one steady pace. Each word's place is set by the letters before it, the sweep has a soft edge a few words wide, and it moves at a constant speed toward the scroll position (never faster), so it looks the same however you scroll. It starts when the paragraph's top passes 62% of the screen and is complete at 24%.

## Checklist rules (Vercel Web Interface Guidelines)

- Labels for links and buttons go on the `<a>`/`<button>` itself, never on an inner span.
- The hero loop has a Pause/Play control (`#vbtn`): a tiny icon only, bottom-right corner of the hero, 60% opacity, no border or background.
- While the player is open: page behind is `inert`, body scroll is locked, the URL is `#watch-<project>` and Back closes it.
- Skip link first in the page; content sits in `<main id="main">`.
- Safe-area insets on nav, sides, footer and player; `theme-color` the page background. Share preview: `media/og.jpg` (1200×630) with Open Graph and Twitter tags. Tap targets at least 44px (filters, logo).
- Curly apostrophes in copy; `text-wrap: balance` on headings; brand names `translate="no"`.
- The 3D wall only animates while on screen.

## Work items

- Each project: title, groups (Surf Inn, Freelance, Personal, Meta ads, Graphic design; a piece can be in several, written `Main|Other`, main group first and shown under the card), shape, one-line description, and a description. For videos the description is only what the user did, e.g. "Edited by me. Partly filmed by me." (list each role separately, so "partly" never seems to cover the editing). Graphic design pieces keep a short description of the piece.
- Sources: own video file (`{file, poster}`: plays in the page's own minimal player with sound: a pause/play button in the bottom-left corner and one long thin line (played part in `--rec` red, the rest faint). Click the video or press Space to pause, click or drag the line to seek, arrow keys on the line jump 5 s; the controls fade out while playing and the pointer rests. Nothing else (no volume, no fullscreen, no time). The poster is the card thumbnail; preferred: clean player, real thumbnail), YouTube id (YouTube's player) or Instagram post id (Instagram's own embed, which adds its header and footer). Carousels (`{slides:[...], poster}`) open as an Instagram-style carousel: slides edge to edge so designs that cross slides stay seamless; swipe, mouse drag, arrows, dots and keyboard arrows; a small stacked-squares icon marks the card. Image slides are kept as the user's original files. Files live in `media/`, H.264 mp4 with `faststart`. Files the user supplies as H.264 mp4 are only re-wrapped (`-c copy`), never re-encoded (the desktop hero is the user's original video stream, audio removed because it is muted); ProRes masters are re-encoded at CRF 16.

**Keep rule (the user's standing rule): never remove anything that is in the portfolio.** New work is only added. A piece is removed, renamed or replaced only when the user asks for that piece by name; swapping an embed for the user's own file of the same piece keeps the piece. Check the visible list before and after every change.

**Quality rule (the user's standing rule): every upload keeps the highest quality possible.**
- Videos: the user's own H.264 mp4 goes in untouched (`-c copy`, `faststart`, data tracks dropped). Only when a file is over GitHub's 100 MB limit (or not H.264) is it re-encoded, once, from the original, at full resolution and frame rate, two-pass x264 `slow` sized to land just under the limit (about 94 MB), audio copied. Never downscale, never re-encode a re-encode.
- Images and design slides: the user's original file, byte for byte or pixel-identical (an unused all-opaque alpha channel may be dropped losslessly). PNG stays PNG; never convert to JPG.
- Thumbnails (posters): always a real frame taken from the original video, never the user's screenshot. When the user sends a screenshot to pick a thumbnail, find that frame in the original (it is usually a cropped view of it) and use the full frame. The exact frame, at the video's full resolution, JPEG quality 95 with no colour subsampling (4:4:4). A carousel's card thumbnail is its first slide saved the same way (full resolution, JPEG 95, 4:4:4), so the grid stays fast while the carousel itself shows the original files. Exception: when that full-size card image would be huge (the Palanga poster came to 50 MB), the card image is capped at 2400 px on its long side, still JPEG 95 4:4:4; the slides stay full size.
- When a file came through chat and may have been compressed on the way, ask for the original.
- A project without a thumbnail shows a typographic card: group in small grey, title in Inter 800.
- Every entry in `ALL` is a real piece with its own media. No hidden placeholder entries, in the code or on the site (the user's choice). A filter appears only when it has projects.
- Grid: 1 to 3 columns (2 on phones) that start on the same line, cards in their real shapes. The first cards open the columns in list order; the rest are arranged so every column ends at nearly the same height (no long column beside a short one), keeping list order inside each column. Filters and resizing re-balance.

## Motion

One page-load moment: the name rises letter by letter.
Everything else answers the visitor: hover, press, scroll reveal of the bio, the cut.
Ambient motion is limited to the hero footage and the slow drift of the work wall.
Everything stops under `prefers-reduced-motion`.

## Imagery

- Hero: the surf edit, muted and looping, filling the screen. `media/hero.mp4` (1920x1080) on computers, `media/hero-phone.mp4` (720x1280, centre crop) on phones in portrait, each with a `.jpg` poster. It plays only while on screen; with reduced motion only the poster shows.
- Work: real stills and short muted previews only. No stock photos, no icons, no emoji.


## Groups (set by the user)
- Surf Inn (never call it Surfing): all Surf Inn work (Surf Social videos and graphics, Board Kids, Surf Inn logo and merch, Surf Inn merch drop video). Not the Portugal edit (Bruised by the Atlantic).
- Freelance: basedspace, 48h vibe hacking, Hanzo TV3 ad, Hanzo steak UGC ad, both KNOCK videos.
- Meta ads: Surf Social recap, Surf Social June 20, Board Kids camp ad, both KNOCK videos.
- Graphic design: the image pieces (logo, posters, merch photos).
- Personal: Lithuania, Vilnius – Klaipėda, Bruised by the Atlantic.

## Contact
- Email: jokubas.business@gmail.com, the main (red) button in the Contact section, written out in full; Instagram and YouTube beside it. "Let’s talk" in the nav jumps there.

- Never nest 3D layers on the wall (preserve-3d with translateZ on hover): Safari and some GPUs slice them into torn pieces. One flat 3D surface; tiles lift with scale.

## Player layout (set with the user)
- Header on the nav's line: same top and side margins as the nav; Close sits where "Let's talk" is.
- Header text, top to bottom: groups in micro grey (12px, "Graphic design · Surf Inn"), title in Inter 700 (18 to 24px), description in 13px grey (max 62ch), credit in white.
- The picture or video starts one gap (`--mgap`, 16 to 28px) under the header and is as big as fits, centred.
- Bottom rule: nothing in the player comes lower than `--mbot` (40 to 80px, 7% of the screen height) above the bottom edge, on desktop and phones.
- Phones (up to 700px): only group (11px) and title (16px) on top; description and credit go under the picture (12px); the picture fills the room between them. On phones the gap above the picture is about double (gap plus 14 to 22px), the gap under it stays one gap. The picture and description sit in the middle of the room under the title (equal space above and below), never pushed to the top.

## Site text (set with the user)
- About text: two paragraphs, video and design work first, then Surf Inn. Red highlights only on "Surf Inn" and "sold out"; no other highlights (client names stay plain).
- The about text and the facts list together must fit one desktop screen (checked from 1280×720 to 1920×1080): the text size follows the screen height too, `clamp(28px,min(4.4vw,4.9vh),64px)`, 30ch wide.
- Tone: smooth, professional, not boastful (avoid "me, mine, by me"), no sales words, no prices. Rewritten with the humanizer skill.

## Quick preview
- Preview link (Claude artifact, updates in seconds, before pushing): https://claude.ai/artifact/PEF1nxbs7FSyP3Y9VPcwH9 (slug b4025b12-cf34-43f0-b089-a9b2f90b3718). Publish only index.html (with a claude:search meta) and fluid.js after each change; media is already there.
- Limits: one artifact holds 256 MiB and a file 32 MiB, so the big videos (over 32 MiB) and the Palanga PNG are not in it; YouTube pictures and embeds are blocked there. Thumbnails, slides, the small videos and all animations work. The live site stays the real check.

## Wall corner badge

The 3D wall is a taste of the work, not the whole portfolio. Its tiles carry no names. A spinning badge ("SEE ALL WORK •", yellow arrow in the middle) sits in the top-left corner, on the same left edge as About and Work, and jumps to #work. 112px, 84px on phones; text 11.5 at weight 650, arrow stroke 2.2; the ring turns every 14s and stops for reduced motion; the arrow nudges down on hover.

## Logo

The hero name is Jokubas's own name logo (SVG path from 0_main_name_black.svg, viewBox trimmed to 18 17 915 333), 3.95em wide, white, with the same grain-lg filter. On desktop the fluid canvas draws the same path (Path2D) and the liquid hover pours in where the cursor is on the real shape (isPointInFill). The nav mark is his symbol (0_main_symbol_black.svg, viewBox 33 64 291 305), 36px tall, tilts a little on hover. Tab icon: still to come, he is choosing the colour.

## Accent: Ultraviolet (16 Dec 2026)

`--rec` is Ultraviolet #7B4DFF (before: Surf Inn yellow #FAC72C, azure, red). Text on a violet fill is white (`--on-rec`), on the primary button and the cut wipe; on hover the cream liquid fill keeps black text. Tab icon: his symbol in violet on a dark rounded square (favicon.svg, favicon-32.png, apple-touch-icon.png 180, icon-512.png).

Changed the same evening to Hyper violet #8A3DFF (he picked it from a range of 15 purples). Tab icon now: violet symbol on a white rounded square.

## Hover on phones

Every :hover that moves or scales something sits inside @media(hover:hover), so a tap on a phone never leaves it stuck (logo tilt, badge arrow, letter roll, wall tiles, cards). Phones get a short :active tilt on the logo instead.
