# Poise: Design Spec

Visual design for the Poise companion app. Screens 1–5 are fully designed. Screens 6–10 are wireframes only (see `PRODUCT.md`). The pixel references are in `reference/screens/`: an HTML file and a 2× PNG for each screen. When this spec and the references disagree, **match the references**.

Machine-readable values are in `design-tokens.json`.

---

## 1. Brand

**Name:** Poise (the wordmark is set in capitals: **POISE**, letter-spacing about 0.16–0.18em)
**Tagline:** "Stand in your strength."
**Personality:** calm, empowering, quietly confident, precise.

### Logo mark
A "P" made of separate pieces: a top arc, a bowl that flows into the stem, and the stem. They are joined by three round "nodes" (the sensors), with a small gap around each node. Files are in `assets/`:

| File | Use |
|---|---|
| `poise-mark-navy.svg` | Default, on light backgrounds |
| `poise-mark-sage.svg` | Reversed, on Deep Tide (navy) |
| `poise-mark-white.svg` | On photos or dark imagery |
| `poise-app-icon.svg` / `.png` (1024²) | App icon: navy mark on Sage. The OS applies its own corner mask |

The gaps are transparent (an SVG mask), so the mark works on any background. Keep the aspect ratio at **495 × 680**. In the app, render it from the SVG (e.g. `react-native-svg`). Don't rebuild it as an icon-font glyph.

---

## 2. Color

| Token | Hex | Role |
|---|---|---|
| `sage` | `#A9BFA4` | Brand color: hero panels, status banners, illustration fills, app icon. Never text |
| `sageMist` | `#E4EBDF` | Soft fills: tiles, info notes, back button, "Good" pills |
| `deepTide` | `#1D3550` | All main text, primary buttons, sensor nodes, strong emphasis, "Needs a fix" |
| `deepSage` | `#4E6B52` | "Active": progress bars, check badges, toggles, step numbers, text links |
| `brushedSteel` | `#B9C1C9` | Hardware references, hairlines (sparingly) |
| `beige` | `#F4EEE3` | Screen background |
| `linen` | `#FBF8F2` | Cards and sheets on top of beige |
| `slate` | `#4F6680` | Secondary text |
| `sand` | `#E3D9C6` | Card borders, progress track |
| `sandSoft` | `#D9CDB6` | Borders on sensor cards |
| `sageInk` | `#3D5A41` | Text on the "Good" pill (on `sageMist`) |

Rough share of a screen: beige ~55%, sage ~25%, deep tide ~15%, deep sage as a small accent. The palette has no red or amber on purpose: slouching is a nudge, not an error.

**Contrast rules:**
- Never put white text on Sage. It fails contrast. Use Deep Tide on Sage (6.4:1).
- White text only goes on Deep Tide (12.5:1) or Deep Sage (5.9:1).
- Status must never rely on color alone. Always pair it with an icon or text (✓, "Needs a fix", a dashed outline for "waiting").

---

## 3. Typography

| Role | Font | Weight | Size / line height |
|---|---|---|---|
| Screen title (H1) | Manrope | 800 | 28 / 1.15 |
| Banner number ("4 of 6 found") | Manrope | 800 | 22 |
| Wordmark | Manrope | 700 | 18 (in app), tracking 0.18em |
| Body | Inter | 400 | 15 / 1.45 |
| Labels, row titles, buttons | Inter | 600 | 14–16 |
| Secondary / meta | Inter | 400–600 | 12–13 |
| Overlines (FRONT / BACK) | Inter | 700 | 12, tracking 0.12em, uppercase |

Both fonts are free on Google Fonts (`@expo-google-fonts/manrope`, `@expo-google-fonts/inter`). The PNG references were rendered without Manrope available, so headings in the PNGs show Inter. **Use Manrope for headings as specified here.**

---

## 4. Layout and spacing

- Design frame is **390 × 844** (iPhone 14/15). Use safe areas; there's no fake status bar.
- Screen padding is **24 px** horizontal, with about 52 px top (below the safe area) and 28 px bottom.
- The vertical gap between sections is **16–18 px**.
- The primary action is pinned to the bottom (`margin-top: auto` in the references).
- Corner radii: buttons **14**, cards and rows **16**, big panels **20–24**, pills **999**, the Welcome hero panel **36 (bottom corners only)**.
- Shadows are minimal: cards use `0 1px 4px rgba(29,53,80,0.06)`.

---

## 5. Components

**Setup header:** used on every step screen except Welcome.
- A 40 px round back button (`sageMist` background, navy chevron, `aria-label="Back"`) on the left, and "Step N of 10" (13 / 600 / slate) on the right.
- Below it, a 6 px progress bar: `sand` track with a `deepSage` fill (N × 10%), radius 3.

**Primary button:** full width, `deepTide` background, white Inter 600 16, padding 16, radius 14.
**Secondary button:** 2 px `deepTide` border, `beige` fill, navy text.
**Text button / link:** `deepSage`, Inter 600 14, no underline.

**Status banner:** `sage` background, radius 20, a progress ring on the left (navy arc on a `sageMist` track), a Manrope 800 number and a short subline.

**Sensor card (pairing):** `linen`, 1.5 px `sandSoft` border, radius 16. Shows "Sensor N", a check badge (22 px `deepSage` circle with a white check) and a battery bar (40 × 8).
- *Searching* state: dashed border, `beige` fill, slate text, empty bar, "Searching…".
- *Low battery* state: bar fill turns `deepTide` and the label reads "15% · low".

**Sensor node:** a navy circle with a white Manrope 800 number. Detected nodes have a soft halo (`beige` at 60% opacity, larger radius). A *waiting* node has a `linen` fill, navy outline and a dashed outer ring.

**Placement row:** `linen`, radius 16, `sand` border. Shows a 30 px number node, the location name and a status pill.
- "Good" pill: `sageMist` background with `sageInk` text.
- "Needs a fix" pill: `deepTide` background with white text. The row gets a 2 px `deepTide` border and expands to show a `sageMist` help box with a flip diagram and one sentence of instruction.

**Info note:** `sageMist` background, radius 14, a `deepSage` info icon and 13 px copy.

**Toggle:** 52 × 30, `deepSage` when on, with a white 24 px knob. Use a real switch control (`accessibilityRole="switch"`).

**Icons:** simple 2 px line icons, `deepSage` on `sageMist` tiles. Lucide (`lucide-react-native`) is a close match. Never use emoji.

---

## 6. Screens (designed)

Each has `reference/screens/NN-*.html` and a `.png` next to it.

1. **Welcome** (`01-welcome`). A Sage hero panel with the mark and wordmark, plus a drawing of the shirt's back showing 5 sensors along the shoulders and spine. Title "Let's set up your Poise", the subline "About 5 minutes. Here's what you'll need:", and a 2×2 grid of tiles: 6 charged sensors, Your Poise shirt, A clear wall, Your desk chair. Primary "Get started"; text link "Already set up? Recalibrate" (jumps to step 5).
2. **Pair sensors** (`02-pair-sensors`). The banner shows found/total with a ring. A 2×3 grid of sensor cards (the example shows 4 found, 1 of them low, and 2 searching). An info note about low battery. "Continue" is enabled when all 6 are found (design decision: let the user continue with low battery, but warn). Text link "A sensor isn't showing up?" opens troubleshooting (not yet designed).
3. **Put on shirt** (`03-put-on-shirt`). A `sageMist` card with FRONT and BACK body silhouettes in Sage and the sensors plotted on them: sensor 6 on the chest; 1 upper back; 2 left and 3 right shoulder; 4 mid back; 5 lower back. A legend (Detected / Waiting) and a status pill such as "5 of 6 · waiting for lower back". "Continue" is enabled when all 6 are detected on the body.
4. **Placement check** (`04-placement-check`). Six rows, one per sensor. Tapping a row makes that sensor vibrate so the user can find it. A row with a problem expands with a fix (the example: sensor 4 upside down). Buttons: "Check again" (secondary) and "Continue" (primary, enabled when all are Good).
5. **Get ready** (`05-get-ready`). A drawing of the phone propped about 6 ft away from a person against a wall. Three numbered steps, the voice guidance toggle (default ON) and the primary "I'm ready".

The illustrations are inline SVG in the reference HTML and can be reused as-is with `react-native-svg`.

---

## 7. Voice and copy

A supportive coach, never a scold. Short sentences, second person, and say why when it helps.
- ✅ "Time for a reset. Roll your shoulders back."
- ❌ "Bad posture detected!"

Error copy names the sensor and gives one action ("This one's upside down. Flip it so the arrow points up.").
