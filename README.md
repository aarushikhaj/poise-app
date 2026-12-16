# Poise

Companion app prototype for **Poise**, a posture-correcting shirt with six sensor pods. Built with Expo (React Native) + TypeScript + expo-router, against a simulated sensor kit, so the whole setup flow can be demoed with no hardware.

The design handoff (brand, tokens, reference screens, product spec) lives in [`docs/`](docs/).

## What's in it

**The full setup and calibration flow (steps 1–10)**

| # | Screen | Notes |
|---|---|---|
| 1 | Welcome | "Recalibrate" jumps to the 30-second quick path |
| 2 | Pair sensors | Sensors appear over a few seconds; low-battery note; troubleshooting sheet if one never shows |
| 3 | Put on shirt | Front/back body map; help if a pod isn't detected on the body |
| 4 | Placement check | Tap a row to buzz that pod; upside-down / not-on-body fixes |
| 5 | Get ready | Voice guidance toggle (on by default) |
| 6 | Standing capture | Hands-free: checklist read aloud, countdown restarts if you move |
| 7 | Sitting capture | Checked against the standing baseline |
| 8 | Slouch capture | **Required.** Doubles as a check that the sitting baseline wasn't already slouched |
| 9 | Test the alert | Slouch → sensor 1 buzzes → "Did you feel it?" |
| 10 | Alert preferences | Type, delay (30 s – 5 min), sensitivity, quiet hours |
| – | Home | "How's your back today?" first, then a "Check in" (a 5-second breath, then the sensor reading and today's data), nudges you can answer, sensors, quick recalibrate |
| – | Your week | Each day as two sides: "You felt" and "The shirt read" (the time you slouched most, time read, nudges, gaps). A ≠ marks days where they disagree. No graphs |
| – | Settings → Detailed data | The day-by-day 15-minute graphs, and export as CSV |

Steps 6–9 are designed to be used from ~6 ft away: large type, a big countdown ring, and every instruction spoken (`expo-speech`) and captioned.

**Calibration checks** (`src/calibration/checks.ts`), from `docs/PRODUCT.md`:

1. Wall: upper, mid and lower back pods must line up and the shoulders must be level.
2. Sitting: upper-back rounding must match standing (hips may bend).
3. Slouch: if slouched ≈ sitting, the sitting baseline is suspect → prompt a redo.
4. Normal ranges: leaning back, stiff overcorrection and folding all the way over are rejected.

Each failure speaks one specific fix, then retries.

Alerts fire on **sustained** slouching past the alert point (sensitivity sets where, delay sets how long), not on any movement.

## What Home shows, and why

Home follows two DRS2026 papers: *Questioning one's body* (people over-trust body sensors, force their bodies to match the data, and start doubting themselves) and *Tangible conversations for uncertain futures* (uncertainty can be named and talked about, and people need things they can come back to). In practice:

- **How you feel comes first.** Home opens with "How's your back today?", above any data.
- **The data is a check-in, not a mirror.** Home shows no graphs by default. "Check in" starts with a 5-second breath in and out while you notice your shoulders. Then it shows the current sensor reading together with today's data, and folds both away after 45 seconds. Nudges stay the main live channel.
- **It's labelled as the shirt's reading, and it says when it isn't sure.** "Current sensor reading" shows Reading clearly, Settling (you're moving) or Not sure (a pod is off the body or disconnected, or the shirt has ridden up). An unsure reading greys out the bar, hides the live marker and never triggers a nudge (`src/calibration/quality.ts`).
- **Nudges ask about your body first.** For example: "Notice your shoulders. How do they feel?" Tapping one shows the reading.
- **You can disagree.** Each nudge offers "Felt fine" (no nudges for 20 minutes) and "That's not me" (the shirt misread you). Two misreads since the last calibration suggest a quick recalibration. Two "felt fine" replies in a day suggest Gentle sensitivity.
- **No score, and less data by default.** Today and the week are described in words ("Slouched most 2–4 PM"). There are no percentages, streaks or grades. The only graphs in the app are the detailed 15-minute ones in Settings → Detailed data, which can also export a CSV.
- **Gaps stay gaps.** Time the shirt couldn't read is counted as gaps (and appears as dashed, empty columns in Detailed data), never filled in. The app says how much of the day it actually read.
- **How you felt sits beside the data.** "How's your back today?" (Easy / Okay / Stiff / Sore, each with a small figure) is shown next to the shirt's reading for that day, on Home and in Your week, in the same "You felt / The shirt read" layout (`src/components/DayPair.tsx`). When the two don't line up, a ≠ and a short note point that out without deciding which one is right.

History is sample data (`src/history/week.ts`). The live demo adds your own nudges and check-ins, which are stored on the device.

## Run it

```bash
npm install
npm run web        # in a browser
npx expo start     # then scan the QR code with Expo Go on your phone
```

Typecheck: `npm run typecheck`.

## Demo controls

The sensors and the wearer are simulated (`src/sensors/mock/`). By default the demo plays the story from the designs: sensor 3 is low, sensor 5 is late onto the body, sensor 4 is upside down. The **Demo controls** panel (beside the phone on desktop, or the small tab at the top on a phone) lets you:

- jump to any screen
- make a sensor never pair, or never be detected on the body
- flip pods upside down
- make the next standing / sitting / slouch capture fail a specific check
- "Move now" to restart a countdown
- set the wearer's posture (e.g. slouch on Home to trigger a nudge)
- on Home: make the shirt ride up, or take a pod off the body, to see the unsure reading
- clear nudge replies and check-ins
- reset everything

## Architecture

```
src/
  app/                 expo-router screens (one file per step + home)
  sensors/
    SensorService.ts   the interface all hardware access goes through
    mock/              MockSensorService, MockUser (simulated wearer), DemoScenario
  calibration/         checks, alert model, reading quality, the hands-free capture state machine
  history/             the week of posture history (sample data) and its summaries
  components/          design-system components (DESIGN.md §5)
  illustrations/       SVG scenes (reused from the reference HTML + new ones for 8–9)
  state/               app state (persisted), voice, hooks
  debug/  shell/       demo controls and the desktop phone frame
```

Swapping in real hardware means writing a `react-native-ble-plx` implementation of `SensorService` and replacing the one line in `src/state/services.ts`. BLE needs an Expo development build, not Expo Go. The screens call into `mock.user` only to simulate what the wearer does; those calls go away with real hardware.

## Deploy

- **Demo link for a QR code:** `https://aarushikhaj.github.io/poise-app/?setup` always opens on the Welcome screen, even on a phone that finished setup before (`src/state/app.ts`).
- **GitHub Pages:** `.github/workflows/deploy-pages.yml` builds the web export on every push to `main` and publishes it at `https://<owner>.github.io/<repo>/`. If the first run can't enable Pages, set **Settings → Pages → Source: GitHub Actions** and re-run it.
- **claude.ai page:** `EXPO_BASE_URL=. npx expo export --platform web --output-dir dist-page && node scripts/claude-page.mjs dist-page` produces files a claude.ai page can host.
