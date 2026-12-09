# DESIGN.md: Jaqoha portfolio

Portfolio of Jokūbas Vaitkevičius, video editor and graphic designer.
Brief: dark and cinematic, bold but fast effects, video work first, works on phone and desktop.
References: Griflan Labs (3D wall, fluid hover), AUGE (block wipe, cursor label), Tom de Koning (big serif name, dark).

Idea: the site behaves like a camera viewfinder and an edit. Black like a video frame,
white like subtitles, red like REC: the accent that marks what matters.

## Color

| Token | Value | Role |
|---|---|---|
| `--black` | `#000000` | Page background. True video black, so footage blends into the page. |
| `--raised` | `#141414` | Placeholder media, modal surfaces. |
| `--line` | `#262626` | Dividers and outlines. |
| `--white` | `#EDEAE4` | Text, primary button fill, focus ring. Warm subtitle white. |
| `--mute` | `#8C8882` | Secondary text and captions (6.0:1 on black). |
| `--rec` | `#FF3B30` | The accent: REC dot and timecode, the cut wipe, primary buttons, the cursor dot, and red italic accent words (hero line, "r" in Work, "hit", "sold out" in the bio, name letters on hover). |

No gradients as decoration. The only gradient is the dark fade that keeps text readable over video.

## Typography

- Display: **Instrument Serif** 400, roman and italic. Used for the name, section titles and the bio.
- Text: **Inter Tight** 400/500. Used for everything else. Numbers in timecode use `tabular-nums`.
- Accent words are set in red italic Instrument Serif. Use them once per section at most.

| Token | Size / line height | Use |
|---|---|---|
| `--t-name` | clamp(96px, 22vw, 380px) / 1 | The name |
| `--t-title` | clamp(64px, 12vw, 180px) / 1 | Section titles |
| `--t-bio` | clamp(30px, 4.4vw, 64px) / 1.1 | Bio |
| `--t-lead` | clamp(24px, 3vw, 40px) / 1.1 | Hero line, modal title |
| `--t-body` | 16px / 1.55 | Body |
| `--t-small` | 14px / 1.45 | Captions, nav |
| `--t-micro` | 12px / 1.4 | Viewfinder readouts, format tags |

## Spacing

8px base: 4, 8, 16, 24, 32, 48, 64, 96, 160.
Page side padding: max(4vw, 16px). Content width: 1400px. Section spacing: clamp(80px, 14vh, 160px).

## Shape and depth

- Media frames: 6px radius (a video frame, barely rounded).
- Buttons and filters: 999px (pill).
- One shadow, only on lifted media: `0 40px 70px -25px rgb(0 0 0 / .8)`.

## Components

- **Primary button**: red fill, black text. Hover: white fill grows from where the cursor enters and the letters roll up. Pressed: scales to .92.
- **Secondary button**: white outline. Hover: white fill grows from the cursor's entry point.
- **Filter**: secondary button; the selected one is filled white.
- **Focus**: 2px white ring, 3px offset, on every control.
- **Cursor** (mouse only): small red dot plus a ring that follows with lag and grows into a "Watch" bubble over videos.
- **Viewfinder** (hero): corner brackets, REC dot with running timecode, format readout.
- **Work card**: media frame, title and category under it. On hover the card lifts 6px, swings left and right with the cursor (rotateY, with inertia) and the image zooms to 1.05 inside the frame. Left-right only: an up-down tilt pushes the image out of its frame. No format tags.
- **Cut**: a red block wipes up over the screen with the project title, then reveals the player.
- **Work wall**: tilted 3D floor of work tiles that follows the mouse. Decorative, hidden from screen readers and the keyboard (the grid below holds the same work).

## Motion

One page-load moment: the name rises letter by letter.
Everything else answers the visitor: hover, press, scroll reveal of the bio, the cut.
Ambient motion is limited to the hero footage and the slow drift of the work wall.
Everything stops under `prefers-reduced-motion`.

## Imagery

- Hero: one black-and-white surf edit, muted, looping, filling the screen (vertical crop on phones).
- Work: real stills and short muted previews only. No stock photos, no icons, no emoji.
